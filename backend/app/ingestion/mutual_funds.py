import requests

from app.db import get_cache, set_cache

MFAPI_BASE = "https://api.mfapi.in/mf"


def search_mutual_funds(query: str, limit: int = 15) -> list[dict]:
    clean_q = query.strip()
    if len(clean_q) < 2:
        return []

    cache_key = f"mf_search:{clean_q.lower()}"
    cached = get_cache(cache_key, max_age_minutes=120)
    if cached is not None:
        return cached

    resp = requests.get(f"{MFAPI_BASE}/search", params={"q": clean_q}, timeout=15)
    resp.raise_for_status()
    data = resp.json()[:limit]

    set_cache(cache_key, data)
    return data


def fetch_mutual_fund_nav(scheme_code: str | int) -> dict:
    code = str(scheme_code).strip()
    cache_key = f"mf_nav:{code}"
    cached = get_cache(cache_key, max_age_minutes=180)
    if cached:
        return cached

    resp = requests.get(f"{MFAPI_BASE}/{code}", timeout=20)
    resp.raise_for_status()
    raw = resp.json()

    meta = raw.get("meta", {})
    history = raw.get("data", [])

    # Convert NAV strings to floats and keep chronological order (oldest -> newest)
    parsed_history = []
    for item in reversed(history):
        try:
            parsed_history.append({
                "date": item["date"],
                "nav": round(float(item["nav"]), 4),
            })
        except (KeyError, ValueError):
            continue

    latest_nav = parsed_history[-1]["nav"] if parsed_history else None
    latest_date = parsed_history[-1]["date"] if parsed_history else None

    result = {
        "scheme_code": code,
        "scheme_name": meta.get("scheme_name", ""),
        "fund_house": meta.get("fund_house", ""),
        "scheme_category": meta.get("scheme_category", ""),
        "scheme_type": meta.get("scheme_type", ""),
        "latest_nav": latest_nav,
        "latest_date": latest_date,
        "history": parsed_history,
    }

    set_cache(cache_key, result)
    return result