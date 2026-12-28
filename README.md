# MarketSense

Open-source analytics engine for Indian equities (NSE/BSE) and AMFI mutual funds. Built with **FastAPI**, **SQLite**, **React 19 + Vite**, and **Tailwind CSS v4**.

## Features
- **Stock Technicals & Confluence Score (0–100):** Live OHLCV via `yfinance` with EMA 20/50/200, RSI (14), MACD, volume ratio, and a transparent 4-bucket score breakdown.
- **Mutual Fund Analyzer:** Search AMFI schemes and compute trailing CAGR (1Y/3Y/5Y), rolling returns, annualized volatility, Sharpe proxy, and Max Drawdown via `api.mfapi.in`.
- **SQLite Caching:** Minimizes redundant external API calls for fast local reloads.
- **Portfolio Overlap API:** Compare two stock/fund holding lists to measure exact weighted overlap and shared exposure.

## Quick Start

### 1. Backend (FastAPI)
```cmd
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload