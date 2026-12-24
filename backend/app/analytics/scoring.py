import math
from app.ingestion.stocks import fetch_stock_history


def _safe_float(val):
    if val is None:
        return None
    try:
        f = float(val)
        return None if (math.isnan(f) or math.isinf(f)) else f
    except (TypeError, ValueError):
        return None


def score_stock(symbol: str, period: str = "1y") -> dict:
    data = fetch_stock_history(symbol, period=period)
    if data.get("error") or not data.get("history"):
        return {
            "symbol": data.get("symbol", symbol.upper()),
            "error": data.get("error", "Insufficient history for scoring."),
        }

    history = data["history"]
    latest = history[-1]

    price = _safe_float(latest.get("close"))
    ema20 = _safe_float(latest.get("ema20"))
    ema50 = _safe_float(latest.get("ema50"))
    ema200 = _safe_float(latest.get("ema200"))
    rsi = _safe_float(latest.get("rsi14"))
    macd = _safe_float(latest.get("macd"))
    macd_sig = _safe_float(latest.get("macd_signal"))

    reasons = []

    # 1. Trend (0-35)
    trend_score = 0
    if price is not None and ema20 is not None and price > ema20:
        trend_score += 10
        reasons.append("Price above EMA 20")
    if price is not None and ema50 is not None and price > ema50:
        trend_score += 12
        reasons.append("Price above EMA 50")
    if price is not None and ema200 is not None and price > ema200:
        trend_score += 13
        reasons.append("Above long-term EMA 200")

    # 2. Momentum (0-25)
    momentum_score = 0
    if rsi is not None:
        if 50 <= rsi <= 70:
            momentum_score += 14
            reasons.append(f"Healthy bullish RSI ({rsi})")
        elif 35 <= rsi < 50:
            momentum_score += 8
            reasons.append(f"Neutral/recovering RSI ({rsi})")
        elif rsi > 70:
            momentum_score += 6
            reasons.append(f"Overbought RSI warning ({rsi})")
        else:
            momentum_score += 4
            reasons.append(f"Oversold RSI ({rsi})")

    if macd is not None and macd_sig is not None and macd > macd_sig:
        momentum_score += 11
        reasons.append("MACD above signal line")

    # 3. Volume & Flow Proxy (0-20)
    volumes = [
        _safe_float(r.get("volume"))
        for r in history[-21:-1]
        if _safe_float(r.get("volume")) is not None
    ]
    latest_vol = _safe_float(latest.get("volume")) or 0.0
    avg_vol = (sum(volumes) / len(volumes)) if volumes else 0.0
    vol_ratio = (latest_vol / avg_vol) if avg_vol > 0 else 1.0

    change_pct = _safe_float(data.get("change_pct")) or 0.0
    if vol_ratio >= 1.3 and change_pct >= 0:
        volume_score = 20
        reasons.append(f"Strong up-volume spike ({vol_ratio:.2f}x 20d avg)")
    elif vol_ratio >= 1.0 and change_pct >= -1.0:
        volume_score = 13
        reasons.append(f"Normal volume ({vol_ratio:.2f}x 20d avg)")
    else:
        volume_score = 6
        reasons.append(f"Weak/distribution volume ({vol_ratio:.2f}x 20d avg)")

    # 4. Range Position (0-20)
    highs = [_safe_float(r.get("high")) for r in history if _safe_float(r.get("high")) is not None]
    lows = [_safe_float(r.get("low")) for r in history if _safe_float(r.get("low")) is not None]
    range_score = 10
    if price is not None and highs and lows and max(highs) > min(lows):
        pos = (price - min(lows)) / (max(highs) - min(lows))
        range_score = round(max(0.0, min(20.0, pos * 20.0)))

    total = min(100, trend_score + momentum_score + volume_score + range_score)

    if total >= 75:
        stance = "Strong Bullish Confluence"
    elif total >= 55:
        stance = "Constructive / Watch"
    elif total >= 35:
        stance = "Mixed / Range-bound"
    else:
        stance = "Weak / Defensive"

    return {
        "symbol": data["symbol"],
        "latest_price": price,
        "confluence_score": total,
        "stance": stance,
        "breakdown": {
            "trend": trend_score,
            "momentum": momentum_score,
            "volume": volume_score,
            "range_position": range_score,
        },
        "volume_ratio_20d": round(vol_ratio, 2),
        "reasons": reasons,
        "disclaimer": "Educational analytics only; not SEBI-registered investment advice.",
    }