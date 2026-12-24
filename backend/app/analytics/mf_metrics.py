import math
from datetime import datetime
from app.ingestion.mutual_funds import fetch_mutual_fund_nav


def _parse_date(d: str) -> datetime:
    return datetime.strptime(d, "%d-%m-%Y")


def _cagr(start_nav: float, end_nav: float, years: float) -> float | None:
    if start_nav <= 0 or end_nav <= 0 or years <= 0:
        return None
    return round(((end_nav / start_nav) ** (1 / years) - 1) * 100, 2)


def compute_mf_metrics(scheme_code: str, risk_free_rate: float = 6.5) -> dict:
    mf = fetch_mutual_fund_nav(scheme_code)
    history = mf.get("history", [])
    if len(history) < 30:
        return {
            "scheme_code": str(scheme_code),
            "error": "Not enough NAV history to compute metrics.",
        }

    dates = [_parse_date(row["date"]) for row in history]
    navs = [float(row["nav"]) for row in history]

    latest_date = dates[-1]
    latest_nav = navs[-1]

    # Point-to-point trailing CAGRs
    trailing = {}
    for label, years in [("1y", 1), ("3y", 3), ("5y", 5)]:
        target_days = years * 365
        best_idx = None
        for i in range(len(dates) - 1, -1, -1):
            if (latest_date - dates[i]).days >= target_days:
                best_idx = i
                break
        trailing[label] = _cagr(navs[best_idx], latest_nav, years) if best_idx is not None else None

    # Rolling return windows (sampled every 5 trading points for speed)
    rolling = {}
    for label, years in [("1y", 1), ("3y", 3), ("5y", 5)]:
        window_days = years * 365
        samples = []
        j = 0
        for i in range(0, len(dates), 5):
            while j < i and (dates[i] - dates[j]).days > window_days + 15:
                j += 1
            if (dates[i] - dates[j]).days >= window_days - 15:
                val = _cagr(navs[j], navs[i], years)
                if val is not None:
                    samples.append(val)
        if samples:
            rolling[label] = {
                "avg_cagr": round(sum(samples) / len(samples), 2),
                "min_cagr": round(min(samples), 2),
                "max_cagr": round(max(samples), 2),
                "samples": len(samples),
            }
        else:
            rolling[label] = None

    # Daily returns -> annualized volatility & Sharpe proxy
    daily_returns = [
        (navs[i] - navs[i - 1]) / navs[i - 1]
        for i in range(1, len(navs))
        if navs[i - 1] > 0
    ]
    ann_vol = None
    sharpe = None
    if len(daily_returns) > 20:
        mean_r = sum(daily_returns) / len(daily_returns)
        variance = sum((r - mean_r) ** 2 for r in daily_returns) / (len(daily_returns) - 1)
        ann_vol_pct = math.sqrt(variance) * math.sqrt(252) * 100
        ann_vol = round(ann_vol_pct, 2)
        ref_return = trailing["3y"] or trailing["1y"]
        if ref_return is not None and ann_vol_pct > 0:
            sharpe = round((ref_return - risk_free_rate) / ann_vol_pct, 2)

    # Max drawdown
    peak = navs[0]
    max_dd = 0.0
    for n in navs:
        if n > peak:
            peak = n
        dd = ((n - peak) / peak) * 100
        if dd < max_dd:
            max_dd = dd

    return {
        "scheme_code": mf["scheme_code"],
        "scheme_name": mf["scheme_name"],
        "scheme_category": mf["scheme_category"],
        "latest_nav": latest_nav,
        "latest_date": mf["latest_date"],
        "trailing_cagr_pct": trailing,
        "rolling_returns": rolling,
        "annualized_volatility_pct": ann_vol,
        "sharpe_proxy": sharpe,
        "max_drawdown_pct": round(max_dd, 2),
        "disclaimer": "Educational analytics only; not SEBI-registered investment advice.",
    }