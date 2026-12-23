from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from app.db import init_db
from app.ingestion.mutual_funds import fetch_mutual_fund_nav, search_mutual_funds
from app.ingestion.stocks import fetch_stock_history


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="MarketSense API",
    description="Open-source NSE/BSE stock & Indian mutual fund analytics engine (educational use only).",
    version="0.1.0",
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
        "version": "0.1.0",
    }


@app.get("/api/stocks/{symbol}")
def get_stock(symbol: str, period: str = Query("1y", description="e.g. 6mo, 1y, 2y, 5y")):
    data = fetch_stock_history(symbol, period=period)
    if data.get("error"):
        raise HTTPException(status_code=404, detail=data["error"])
    return data


@app.get("/api/mf/search")
def mf_search(q: str = Query(..., min_length=2, description="Search mutual fund scheme name")):
    return {"results": search_mutual_funds(q)}


@app.get("/api/mf/{scheme_code}")
def get_mutual_fund(scheme_code: str):
    data = fetch_mutual_fund_nav(scheme_code)
    if not data.get("history"):
        raise HTTPException(status_code=404, detail="Mutual fund scheme not found.")
    return data