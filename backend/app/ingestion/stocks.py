import math
import pandas as pd
import pandas_ta as ta
import yfinance as yf

from app.db import get_cache, set_cache


def normalize_symbol(symbol: str) -> str:
    clean = symbol.strip().upper()
    if not clean.endswith((".NS", ".BO")):
        return f"{clean}.NS"
    return clean


def _sanitize_json(obj):
    if isinstance(obj, float):
        return None if (math.isnan(obj) or math.isinf(obj)) else obj
    if isinstance(obj, dict):
        return {k: _sanitize_json(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_sanitize_json(v) for v in obj]
    return obj


def _clean_float(val, digits: int = 2) -> float | None:
    if val is None:
        return None
    try:
        f = float(val)
    except (TypeError, ValueError):
        return None
    if math.isnan(f) or math.isinf(f):
        return None
    return round(f, digits)


def _clean_int(val) -> int:
    f = _clean_float(val, digits=0)
    return int(f) if f is not None else 0


def fetch_stock_history(symbol: str, period: str = "1y") -> dict:
    ticker_sym = normalize_symbol(symbol)
    cache_key = f"stock:{ticker_sym}:{period}"
    cached = get_cache(cache_key, max_age_minutes=30)
    if cached:
        return _sanitize_json(cached)

    try:
        ticker = yf.Ticker(ticker_sym)
        df = ticker.history(period=period, auto_adjust=False)
    except Exception as exc:
        return _sanitize_json({"symbol": ticker_sym, "error": f"yfinance fetch failed: {exc}", "history": []})

    if df is None or df.empty:
        return _sanitize_json({"symbol": ticker_sym, "error": "No data found for this symbol.", "history": []})

    if isinstance(df.columns, pd.MultiIndex):
        df.columns = df.columns.get_level_values(0)

    df = df.reset_index()
    date_col = "Date" if "Date" in df.columns else df.columns[0]
    df["Date"] = pd.to_datetime(df[date_col]).dt.strftime("%Y-%m-%d")

    close = pd.to_numeric(df["Close"], errors="coerce")
    df["Close"] = close
    df["EMA_20"] = ta.ema(close, length=20)
    df["EMA_50"] = ta.ema(close, length=50)
    df["EMA_200"] = ta.ema(close, length=200)
    df["RSI_14"] = ta.rsi(close, length=14)

    macd = ta.macd(close, fast=12, slow=26, signal=9)
    if macd is not None and not macd.empty:
        df["MACD"] = macd.iloc[:, 0]
        df["MACD_SIGNAL"] = macd.iloc[:, 2]
    else:
        df["MACD"] = None
        df["MACD_SIGNAL"] = None

    latest = df.iloc[-1]
    prev = df.iloc[-2] if len(df) > 1 else latest

    latest_close = _clean_float(latest.get("Close"), 4)
    prev_close = _clean_float(prev.get("Close"), 4)
    change_pct = (
        ((latest_close - prev_close) / prev_close) * 100
        if latest_close is not None and prev_close
        else 0.0
    )

    records = [
        {
            "date": row["Date"],
            "open": _clean_float(row.get("Open"), 2),
            "high": _clean_float(row.get("High"), 2),
            "low": _clean_float(row.get("Low"), 2),
            "close": _clean_float(row.get("Close"), 2),
            "volume": _clean_int(row.get("Volume")),
            "ema20": _clean_float(row.get("EMA_20"), 2),
            "ema50": _clean_float(row.get("EMA_50"), 2),
            "ema200": _clean_float(row.get("EMA_200"), 2),
            "rsi14": _clean_float(row.get("RSI_14"), 2),
            "macd": _clean_float(row.get("MACD"), 2),
            "macd_signal": _clean_float(row.get("MACD_SIGNAL"), 2),
        }
        for _, row in df.iterrows()
    ]

    result = _sanitize_json(
        {
            "symbol": ticker_sym,
            "latest_price": _clean_float(latest_close, 2),
            "change_pct": _clean_float(change_pct, 2),
            "rsi14": _clean_float(latest.get("RSI_14"), 2),
            "ema20": _clean_float(latest.get("EMA_20"), 2),
            "ema50": _clean_float(latest.get("EMA_50"), 2),
            "ema200": _clean_float(latest.get("EMA_200"), 2),
            "history": records,
        }
    )

    set_cache(cache_key, result)
    return result