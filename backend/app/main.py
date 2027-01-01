from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from app.analytics.mf_metrics import compute_mf_metrics
from app.analytics.scoring import score_stock
from app.db import init_db
from app.ingestion.mutual_funds import fetch_mutual_fund_nav, search_mutual_funds
from app.ingestion.stocks import fetch_stock_history
from pydantic import BaseModel
from app.analytics.overlap import compute_overlap


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="MarketSense API",
    description="Open-source NSE/BSE stock & Indian mutual fund analytics engine (educational use only).",
    version="0.2.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "service": "MarketSense",
        "version": "0.2.0",
    }


@app.get("/api/stocks/{symbol}")
def get_stock(symbol: str, period: str = Query("1y", description="e.g. 6mo, 1y, 2y, 5y")):
    data = fetch_stock_history(symbol, period=period)
    if data.get("error"):
        raise HTTPException(status_code=404, detail=data["error"])
    return data


@app.get("/api/stocks/{symbol}/score")
def get_stock_score(symbol: str, period: str = Query("1y")):
    result = score_stock(symbol, period=period)
    if result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@app.get("/api/screener")
def run_screener(
    symbols: str = Query(
        "RELIANCE,TCS,HDFCBANK,INFY,ICICIBANK,ITC,SBIN,LT",
        description="Comma-separated NSE symbols",
    ),
    period: str = Query("1y"),
):
    tickers = [s.strip().upper() for s in symbols.split(",") if s.strip()][:15]
    results = []
    for sym in tickers:
        score = score_stock(sym, period=period)
        if not score.get("error"):
            results.append(score)
    results.sort(key=lambda x: x["confluence_score"], reverse=True)
    return {"count": len(results), "results": results}


@app.get("/api/mf/search")
def mf_search(q: str = Query(..., min_length=2, description="Search mutual fund scheme name")):
    return {"results": search_mutual_funds(q)}


@app.get("/api/mf/{scheme_code}")
def get_mutual_fund(scheme_code: str):
    data = fetch_mutual_fund_nav(scheme_code)
    if not data.get("history"):
        raise HTTPException(status_code=404, detail="Mutual fund scheme not found.")
    return data


@app.get("/api/mf/{scheme_code}/metrics")
def get_mf_metrics(scheme_code: str, risk_free_rate: float = Query(6.5)):
    result = compute_mf_metrics(scheme_code, risk_free_rate=risk_free_rate)
    if result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])
    return result


class HoldingItem(BaseModel):
    symbol: str
    weight: float


class OverlapRequest(BaseModel):
    portfolio_a_name: str = "Portfolio A"
    holdings_a: list[HoldingItem]
    portfolio_b_name: str = "Portfolio B"
    holdings_b: list[HoldingItem]


@app.post("/api/portfolio/overlap")
def get_portfolio_overlap(payload: OverlapRequest):
    return compute_overlap(
        payload.portfolio_a_name,
        [h.model_dump() for h in payload.holdings_a],
        payload.portfolio_b_name,
        [h.model_dump() for h in payload.holdings_b],
    )