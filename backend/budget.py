"""What the model may cost in a month. At the limit, or with the switch off, the app goes on with its written rules."""
import json
import os
import re
from datetime import datetime, timedelta
from threading import RLock
from zoneinfo import ZoneInfo

from backend.discovery import replace

# US dollars for one million tokens in and out, from the OpenAI price list of 27 December 2026.
PRICES = {"gpt-6-luna": (0.10, 0.50)}
UNKNOWN = (10, 50)  # More than any general model on that list, so the limit never comes too late.
FILE = None  # app.py names the private file when it starts. Tests count in memory only.
_lock, _count = RLock(), {}


def limit():
    """US dollars a month. AI_BUDGET_USD in Render changes it."""
    text = os.getenv("AI_BUDGET_USD", "")
    return float(text) if re.fullmatch(r"\d{1,3}(\.\d+)?", text) else 5.0


def _now():
    return datetime.now(ZoneInfo("Europe/Berlin"))


def _current():
    """The cost of this month and the switch. Only used with the lock."""
    if not _count:
        _count.update(month="", usd=0.0, off=False)
        try:
            if FILE and FILE.exists():
                saved = json.loads(FILE.read_text(encoding="utf-8"))
                _count.update(month=str(saved["month"]), usd=float(saved["usd"]), off=saved["off"] is True)
        except (OSError, ValueError, KeyError, TypeError):
            _count["off"] = True  # A damaged file could hide a used-up limit. The button switches AI on again.
    month = f"{_now():%Y-%m}"
    if _count["month"] != month:
        _count.update(month=month, usd=0.0)
    return _count


def _save():
    if FILE:
        replace(FILE, json.dumps(_count).encode())


def spend(model, tokens_in, tokens_out):
    """Add the estimated cost of one request."""
    price = next((p for name, p in PRICES.items() if re.fullmatch(re.escape(name) + r"(-\d{4}-\d\d-\d\d)?", model)), UNKNOWN)
    with _lock:
        _current()["usd"] += (tokens_in * price[0] + tokens_out * price[1]) / 1_000_000
        _save()


def switch(on):
    """The button under Your data. It never lifts the limit."""
    with _lock:
        _current()["off"] = not on
        _save()


def status():
    with _lock:
        count, now = dict(_current()), _now()
    state = "off" if count["off"] else "limit" if count["usd"] >= limit() else "on"
    following = now.replace(day=1) + timedelta(days=32)
    return dict(state=state, usd=round(count["usd"], 2), limit=limit(), month=f"{now:%B}", until=f"1 {following:%B}")


def pause():
    """Why no request goes out, in words for the screen. Empty while the AI may work."""
    now = status()
    if now["state"] == "limit":
        return (f"The AI limit of {now['limit']:g} US dollars for {now['month']} is used up. "
                f"Career Desk goes on without AI until {now['until']}.")
    return "AI is switched off. You can switch it on under Your data." if now["state"] == "off" else ""
