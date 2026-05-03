"""
RAKSHAK Suspicious Login Detection Engine
==========================================
Monitors authentication attempts and flags potentially fraudulent activity
based on three criteria:
  1. Location Change Detection  — IP geolocation vs. known login locations
  2. Failed Attempt Tracking    — consecutive/cumulative failures in a time window
  3. New Device Identification  — browser fingerprint + device ID not seen before

When ≥2 conditions are met simultaneously the system raises a warning.

Configuration thresholds (tunable):
  LOCATION_LOOKBACK_DAYS   = 30   — how far back to check location history
  FAILED_ATTEMPT_WINDOW    = 300  — seconds (5 min) for the sliding window
  FAILED_ATTEMPT_THRESHOLD = 3    — failures within the window to trigger
  DEVICE_HISTORY_DAYS      = 90   — how long a device stays "known"

Edge-case handling:
  • VPN / travel  — the warning is non-blocking; user can still authenticate
  • Device sharing — each browser fingerprint is tracked independently
"""

from __future__ import annotations

import hashlib
import time
from collections import defaultdict
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional, Tuple

# ── Configuration ────────────────────────────────────────────────────────────

LOCATION_LOOKBACK_DAYS = 30
FAILED_ATTEMPT_WINDOW = 300        # 5 minutes
FAILED_ATTEMPT_THRESHOLD = 3       # 3+ failures triggers the flag
DEVICE_HISTORY_DAYS = 90
MAX_HISTORY_PER_USER = 200         # cap stored records per officer

# ── Data structures ──────────────────────────────────────────────────────────

@dataclass
class LoginAttempt:
    officer_id: str
    timestamp: float              # epoch seconds
    ip_address: str
    city: str
    country: str
    region: str
    device_fingerprint: str       # SHA-256 of UA + screen + plugins etc.
    device_label: str             # human-readable "Chrome 124 / Windows 11"
    success: bool
    flags: List[str] = field(default_factory=list)
    risk_score: int = 0


@dataclass
class SuspiciousLoginResult:
    is_suspicious: bool
    flags_triggered: List[str]    # which of the 3 criteria fired
    flag_count: int               # how many criteria (0-3)
    warning_message: Optional[str]
    risk_score: int               # 0-100
    details: Dict[str, Any]       # per-flag detail payload
    action: str                   # "allow" | "warn" | "challenge"


# ── In-memory stores (replace with DB in production) ─────────────────────────

# officer_id → list of LoginAttempt
_login_history: Dict[str, List[LoginAttempt]] = defaultdict(list)

# officer_id → set of known device fingerprints
_known_devices: Dict[str, Dict[str, float]] = defaultdict(dict)  # fp → last_seen epoch

# officer_id → list of (timestamp, ip, city, country) for location history
_location_history: Dict[str, List[Tuple[float, str, str, str]]] = defaultdict(list)


# ── Helper utilities ─────────────────────────────────────────────────────────

def _generate_device_fingerprint(
    user_agent: str,
    screen_resolution: str = "",
    platform: str = "",
    language: str = "",
    timezone: str = "",
    hardware_concurrency: str = "",
) -> str:
    """
    Build a deterministic device fingerprint from browser/device attributes.
    A 'new device' is any fingerprint not previously associated with the user.
    """
    raw = "|".join([
        user_agent,
        screen_resolution,
        platform,
        language,
        timezone,
        hardware_concurrency,
    ])
    return hashlib.sha256(raw.encode()).hexdigest()


def _device_label_from_ua(user_agent: str) -> str:
    """Extract a short human-readable label from a User-Agent string."""
    ua = user_agent.lower()
    browser = "Unknown Browser"
    if "edg/" in ua:
        browser = "Edge"
    elif "chrome/" in ua:
        browser = "Chrome"
    elif "firefox/" in ua:
        browser = "Firefox"
    elif "safari/" in ua:
        browser = "Safari"

    os_name = "Unknown OS"
    if "windows" in ua:
        os_name = "Windows"
    elif "macintosh" in ua or "mac os" in ua:
        os_name = "macOS"
    elif "linux" in ua:
        os_name = "Linux"
    elif "android" in ua:
        os_name = "Android"
    elif "iphone" in ua or "ipad" in ua:
        os_name = "iOS"

    return f"{browser} / {os_name}"


def _prune_old_records(officer_id: str) -> None:
    """Remove records older than the longest lookback to keep memory bounded."""
    cutoff = time.time() - max(LOCATION_LOOKBACK_DAYS, DEVICE_HISTORY_DAYS) * 86400
    _login_history[officer_id] = [
        a for a in _login_history[officer_id] if a.timestamp > cutoff
    ][-MAX_HISTORY_PER_USER:]

    _location_history[officer_id] = [
        loc for loc in _location_history[officer_id] if loc[0] > cutoff
    ][-MAX_HISTORY_PER_USER:]

    expired_fps = [
        fp for fp, ts in _known_devices[officer_id].items()
        if ts < time.time() - DEVICE_HISTORY_DAYS * 86400
    ]
    for fp in expired_fps:
        del _known_devices[officer_id][fp]


# ── Core detection logic ─────────────────────────────────────────────────────

def check_location_change(
    officer_id: str,
    city: str,
    country: str,
    ip_address: str,
) -> Tuple[bool, Dict[str, Any]]:
    """
    Flag 1 — Location Change Detection
    Returns True if the current city/country differs from the user's
    recent login locations within LOCATION_LOOKBACK_DAYS.
    """
    cutoff = time.time() - LOCATION_LOOKBACK_DAYS * 86400
    recent = [
        loc for loc in _location_history[officer_id] if loc[0] > cutoff
    ]

    if not recent:
        # First login ever — no history to compare, not suspicious
        return False, {
            "reason": "first_login",
            "message": "No prior location history — first login recorded",
        }

    known_cities = {loc[2] for loc in recent}
    known_countries = {loc[3] for loc in recent}

    city_changed = city and city not in known_cities
    country_changed = country and country not in known_countries

    if country_changed:
        return True, {
            "reason": "country_change",
            "current_country": country,
            "known_countries": list(known_countries),
            "current_city": city,
            "message": f"Login from new country: {country} (known: {', '.join(known_countries)})",
        }

    if city_changed:
        return True, {
            "reason": "city_change",
            "current_city": city,
            "known_cities": list(known_cities),
            "message": f"Login from new city: {city} (known: {', '.join(known_cities)})",
        }

    return False, {
        "reason": "location_known",
        "message": f"Location {city}, {country} is recognized",
    }


def check_failed_attempts(officer_id: str) -> Tuple[bool, Dict[str, Any]]:
    """
    Flag 2 — Failed Attempt Tracking
    Returns True if there are ≥ FAILED_ATTEMPT_THRESHOLD failures
    within the last FAILED_ATTEMPT_WINDOW seconds.
    """
    cutoff = time.time() - FAILED_ATTEMPT_WINDOW
    recent_failures = [
        a for a in _login_history[officer_id]
        if not a.success and a.timestamp > cutoff
    ]
    count = len(recent_failures)
    triggered = count >= FAILED_ATTEMPT_THRESHOLD

    return triggered, {
        "failed_count": count,
        "threshold": FAILED_ATTEMPT_THRESHOLD,
        "window_seconds": FAILED_ATTEMPT_WINDOW,
        "triggered": triggered,
        "message": (
            f"{count} failed attempts in last {FAILED_ATTEMPT_WINDOW // 60} min "
            f"(threshold: {FAILED_ATTEMPT_THRESHOLD})"
        ),
    }


def check_new_device(
    officer_id: str,
    device_fingerprint: str,
    device_label: str,
) -> Tuple[bool, Dict[str, Any]]:
    """
    Flag 3 — New Device Identification
    Returns True if the device fingerprint has never been associated
    with this officer (or was last seen > DEVICE_HISTORY_DAYS ago).
    """
    known = _known_devices[officer_id]
    last_seen = known.get(device_fingerprint)

    if last_seen is None:
        return True, {
            "is_new": True,
            "device_label": device_label,
            "fingerprint_short": device_fingerprint[:12] + "…",
            "known_device_count": len(known),
            "message": f"New device detected: {device_label} (never seen before)",
        }

    age_days = (time.time() - last_seen) / 86400
    if age_days > DEVICE_HISTORY_DAYS:
        return True, {
            "is_new": True,
            "device_label": device_label,
            "last_seen_days_ago": round(age_days, 1),
            "message": f"Device {device_label} last seen {round(age_days)} days ago — treated as new",
        }

    return False, {
        "is_new": False,
        "device_label": device_label,
        "last_seen_days_ago": round(age_days, 1),
        "message": f"Known device: {device_label} (last seen {round(age_days, 1)} days ago)",
    }


# ── Main evaluation entry point ─────────────────────────────────────────────

def evaluate_login(
    officer_id: str,
    ip_address: str,
    city: str = "Unknown",
    country: str = "India",
    region: str = "",
    user_agent: str = "",
    screen_resolution: str = "",
    platform: str = "",
    language: str = "",
    timezone: str = "",
    hardware_concurrency: str = "",
    login_success: bool = True,
) -> SuspiciousLoginResult:
    """
    Run all three detection checks and return a combined result.

    Call this AFTER credential verification so we know whether the
    attempt succeeded or failed.
    """
    _prune_old_records(officer_id)

    # Build device fingerprint
    device_fp = _generate_device_fingerprint(
        user_agent, screen_resolution, platform, language, timezone, hardware_concurrency,
    )
    device_label = _device_label_from_ua(user_agent)

    # ── Run the three checks ──
    loc_flag, loc_detail = check_location_change(officer_id, city, country, ip_address)
    fail_flag, fail_detail = check_failed_attempts(officer_id)
    dev_flag, dev_detail = check_new_device(officer_id, device_fp, device_label)

    flags_triggered: List[str] = []
    if loc_flag:
        flags_triggered.append("location_change")
    if fail_flag:
        flags_triggered.append("failed_attempts")
    if dev_flag:
        flags_triggered.append("new_device")

    flag_count = len(flags_triggered)

    # ── Risk scoring ──
    risk = 0
    if loc_flag:
        risk += 35
    if fail_flag:
        risk += 30 + min(fail_detail["failed_count"] * 5, 20)  # up to +20 extra
    if dev_flag:
        risk += 25
    risk = min(risk, 100)

    # ── Decision: warn when ≥2 flags ──
    is_suspicious = flag_count >= 2
    warning_message = None
    action = "allow"

    if is_suspicious:
        warning_message = "⚠ Suspicious login detected from new device"
        action = "warn"  # non-blocking — user can still authenticate
        if flag_count == 3:
            action = "challenge"  # all 3 flags → extra verification recommended

    # ── Record this attempt ──
    attempt = LoginAttempt(
        officer_id=officer_id,
        timestamp=time.time(),
        ip_address=ip_address,
        city=city,
        country=country,
        region=region,
        device_fingerprint=device_fp,
        device_label=device_label,
        success=login_success,
        flags=flags_triggered,
        risk_score=risk,
    )
    _login_history[officer_id].append(attempt)

    # Update location history (only on successful logins)
    if login_success:
        _location_history[officer_id].append(
            (time.time(), ip_address, city, country)
        )
        # Mark device as known
        _known_devices[officer_id][device_fp] = time.time()

    return SuspiciousLoginResult(
        is_suspicious=is_suspicious,
        flags_triggered=flags_triggered,
        flag_count=flag_count,
        warning_message=warning_message,
        risk_score=risk,
        details={
            "location": loc_detail,
            "failed_attempts": fail_detail,
            "device": dev_detail,
        },
        action=action,
    )


# ── Query helpers (for the dashboard / API) ──────────────────────────────────

def get_login_history(officer_id: str, limit: int = 50) -> List[Dict[str, Any]]:
    """Return recent login attempts for an officer."""
    history = _login_history.get(officer_id, [])
    return [
        {
            "timestamp": datetime.fromtimestamp(a.timestamp).isoformat(),
            "ip_address": a.ip_address,
            "city": a.city,
            "country": a.country,
            "device": a.device_label,
            "success": a.success,
            "flags": a.flags,
            "risk_score": a.risk_score,
        }
        for a in sorted(history, key=lambda x: -x.timestamp)[:limit]
    ]


def get_known_devices(officer_id: str) -> List[Dict[str, Any]]:
    """Return all known devices for an officer."""
    devices = _known_devices.get(officer_id, {})
    return [
        {
            "fingerprint_short": fp[:12] + "…",
            "last_seen": datetime.fromtimestamp(ts).isoformat(),
            "age_days": round((time.time() - ts) / 86400, 1),
        }
        for fp, ts in sorted(devices.items(), key=lambda x: -x[1])
    ]


def get_security_summary(officer_id: str) -> Dict[str, Any]:
    """Dashboard-friendly summary of an officer's login security."""
    history = _login_history.get(officer_id, [])
    now = time.time()
    last_24h = [a for a in history if a.timestamp > now - 86400]
    last_7d = [a for a in history if a.timestamp > now - 7 * 86400]

    return {
        "total_logins": len(history),
        "last_24h_attempts": len(last_24h),
        "last_24h_failures": sum(1 for a in last_24h if not a.success),
        "last_7d_suspicious": sum(1 for a in last_7d if len(a.flags) >= 2),
        "known_devices": len(_known_devices.get(officer_id, {})),
        "known_locations": len(set(
            loc[2] for loc in _location_history.get(officer_id, [])
        )),
    }
