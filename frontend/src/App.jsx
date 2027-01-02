import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { api } from "./utils/api";
import { loadWatchlist, saveWatchlist } from "./utils/storage";
import ScoreCard from "./components/ScoreCard";
import OverlapTab from "./components/OverlapTab";
import ScreenerTab from "./components/ScreenerTab";

export default function App() {
  const [tab, setTab] = useState("stocks");
  const [watchlist, setWatchlist] = useState(() => loadWatchlist());

  function toggleWatchlist(sym) {
    const clean = sym.trim().toUpperCase();
    if (!clean) return;
    const next = watchlist.includes(clean)
      ? watchlist.filter((s) => s !== clean)
      : [...watchlist, clean];
    setWatchlist(saveWatchlist(next.length > 0 ? next : ["RELIANCE"]));
  }

  // Stocks state
  const [symbol, setSymbol] = useState("RELIANCE");
  const [period, setPeriod] = useState("1y");
  const [stockData, setStockData] = useState(null);
  const [scoreData, setScoreData] = useState(null);

  // Mutual funds state
  const [mfQuery, setMfQuery] = useState("Parag Parikh");
  const [mfResults, setMfResults] = useState([]);
  const [schemeCode, setSchemeCode] = useState("122639");
  const [mfData, setMfData] = useState(null);
  const [mfMetrics, setMfMetrics] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadStock(sym = symbol, per = period) {
    setLoading(true);
    setError("");
    try {
      const [hist, score] = await Promise.all([
        api.stock(sym, per),
        api.stockScore(sym, per),
      ]);
      setStockData(hist);
      setScoreData(score);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadMF(code = schemeCode) {
    setLoading(true);
    setError("");
    try {
      const [nav, metrics] = await Promise.all([
        api.mfNav(code),
        api.mfMetrics(code),
      ]);
      setMfData(nav);
      setMfMetrics(metrics);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleMFSearch(e) {
    e.preventDefault();
    if (mfQuery.trim().length < 2) return;
    setError("");
    try {
      const res = await api.searchMF(mfQuery.trim());
      setMfResults(res.results || []);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadStock("RELIANCE", "1y");
    loadMF("122639");
  }, []);

  const mfChartSlice = mfData?.history?.slice(-365) || [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/60 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="font-bold text-lg tracking-tight text-white">
              MarketSense
            </span>
            <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              NSE · BSE · AMFI
            </span>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setTab("stocks")}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                tab === "stocks"
                  ? "bg-emerald-500 text-slate-950"
                  : "bg-slate-800 text-slate-300"
              }`}
            >
              Stocks & Score
            </button>
            <button
              onClick={() => setTab("mf")}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                tab === "mf"
                  ? "bg-emerald-500 text-slate-950"
                  : "bg-slate-800 text-slate-300"
              }`}
            >
              Mutual Funds
            </button>
            <button
              onClick={() => setTab("screener")}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                tab === "screener"
                  ? "bg-emerald-500 text-slate-950"
                  : "bg-slate-800 text-slate-300"
              }`}
            >
              Screener
            </button>
            <button
              onClick={() => setTab("overlap")}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                tab === "overlap"
                  ? "bg-emerald-500 text-slate-950"
                  : "bg-slate-800 text-slate-300"
              }`}
            >
              Overlap
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300">
            {error}
          </div>
        )}

        {tab === "stocks" ? (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              {watchlist.map((sym) => (
                <button
                  key={sym}
                  onClick={() => {
                    setSymbol(sym);
                    loadStock(sym, period);
                  }}
                  className={`px-3 py-1 rounded-md text-xs font-medium border ${
                    symbol === sym
                      ? "border-emerald-400 bg-emerald-500/15 text-emerald-300"
                      : "border-slate-800 bg-slate-900 text-slate-300"
                  }`}
                >
                  {sym}
                </button>
              ))}

              <input
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                placeholder="Symbol (e.g. TATAMOTORS)"
                className="ml-auto rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm w-44"
              />
              <select
                value={period}
                onChange={(e) => {
                  setPeriod(e.target.value);
                  loadStock(symbol, e.target.value);
                }}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-sm"
              >
                <option value="6mo">6M</option>
                <option value="1y">1Y</option>
                <option value="2y">2Y</option>
                <option value="5y">5Y</option>
              </select>
              <button
                onClick={() => loadStock(symbol, period)}
                disabled={loading}
                className="rounded-lg bg-emerald-500 px-4 py-1.5 text-sm font-semibold text-slate-950 disabled:opacity-50"
              >
                {loading ? "Loading..." : "Analyze"}
              </button>
              <button
                onClick={() => toggleWatchlist(symbol)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 hover:border-emerald-400"
              >
                {watchlist.includes(symbol.trim().toUpperCase())
                  ? "★ Saved"
                  : "☆ Save"}
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2 rounded-xl border border-slate-800 bg-slate-900/80 p-4">
                <div className="flex items-baseline justify-between mb-3">
                  <div>
                    <h2 className="text-base font-semibold text-white">
                      {stockData?.symbol || symbol} Price & EMA 50
                    </h2>
                    <p className="text-xs text-slate-400">
                      RSI 14: {stockData?.rsi14 ?? "—"} · EMA 200:{" "}
                      {stockData?.ema200 ?? "—"}
                    </p>
                  </div>
                  {stockData?.latest_price != null && (
                    <div className="text-right">
                      <span className="text-xl font-bold">
                        ₹{stockData.latest_price}
                      </span>
                      <span
                        className={`ml-2 text-xs ${
                          (stockData.change_pct ?? 0) >= 0
                            ? "text-emerald-400"
                            : "text-rose-400"
                        }`}
                      >
                        {stockData.change_pct >= 0 ? "+" : ""}
                        {stockData.change_pct}%
                      </span>
                    </div>
                  )}
                </div>

                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={stockData?.history || []}>
                      <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11, fill: "#94a3b8" }}
                        minTickGap={35}
                      />
                      <YAxis
                        domain={["auto", "auto"]}
                        tick={{ fontSize: 11, fill: "#94a3b8" }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          borderColor: "#334155",
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="close"
                        stroke="#34d399"
                        dot={false}
                        strokeWidth={2}
                      />
                      <Line
                        type="monotone"
                        dataKey="ema50"
                        stroke="#38bdf8"
                        dot={false}
                        strokeWidth={1.5}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <ScoreCard scoreData={scoreData} />
            </div>
          </section>
        ) : (
          <section className="space-y-5">
            <form onSubmit={handleMFSearch} className="flex flex-wrap gap-2">
              <input
                value={mfQuery}
                onChange={(e) => setMfQuery(e.target.value)}
                placeholder="Search AMFI scheme (e.g. HDFC Flexi Cap)"
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm flex-1 min-w-56"
              />
              <button className="rounded-lg bg-slate-800 border border-slate-700 px-4 py-1.5 text-sm">
                Search
              </button>
              <input
                value={schemeCode}
                onChange={(e) => setSchemeCode(e.target.value)}
                placeholder="Scheme code"
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm w-36"
              />
              <button
                type="button"
                onClick={() => loadMF(schemeCode)}
                className="rounded-lg bg-emerald-500 px-4 py-1.5 text-sm font-semibold text-slate-950"
              >
                Load NAV
              </button>
            </form>

            {mfResults.length > 0 && (
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 divide-y divide-slate-800 max-h-48 overflow-y-auto">
                {mfResults.map((item) => (
                  <button
                    key={item.schemeCode}
                    onClick={() => {
                      setSchemeCode(String(item.schemeCode));
                      setMfResults([]);
                      loadMF(String(item.schemeCode));
                    }}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-slate-800/70 flex justify-between gap-4"
                  >
                    <span className="text-slate-200">{item.schemeName}</span>
                    <span className="text-slate-400 shrink-0">
                      #{item.schemeCode}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2 rounded-xl border border-slate-800 bg-slate-900/80 p-4">
                <h2 className="text-base font-semibold text-white mb-1">
                  {mfData?.scheme_name || `Scheme #${schemeCode}`}
                </h2>
                <p className="text-xs text-slate-400 mb-3">
                  Latest NAV: ₹{mfData?.latest_nav ?? "—"} (
                  {mfData?.latest_date || "—"}) · Last ~1Y window
                </p>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={mfChartSlice}>
                      <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11, fill: "#94a3b8" }}
                        minTickGap={35}
                      />
                      <YAxis
                        domain={["auto", "auto"]}
                        tick={{ fontSize: 11, fill: "#94a3b8" }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          borderColor: "#334155",
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="nav"
                        stroke="#a78bfa"
                        dot={false}
                        strokeWidth={2}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 space-y-3">
                <h3 className="text-sm font-semibold text-white">
                  Risk & Rolling Metrics
                </h3>
                {mfMetrics ? (
                  <dl className="text-xs space-y-2 text-slate-300">
                    <div className="flex justify-between">
                      <dt className="text-slate-400">1Y / 3Y / 5Y CAGR</dt>
                      <dd>
                        {mfMetrics.trailing_cagr_pct?.["1y"] ?? "—"}% /{" "}
                        {mfMetrics.trailing_cagr_pct?.["3y"] ?? "—"}% /{" "}
                        {mfMetrics.trailing_cagr_pct?.["5y"] ?? "—"}%
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-400">3Y Rolling Avg</dt>
                      <dd>
                        {mfMetrics.rolling_returns?.["3y"]?.avg_cagr ?? "—"}%
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-400">Annualized Volatility</dt>
                      <dd>{mfMetrics.annualized_volatility_pct ?? "—"}%</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-400">Sharpe Proxy</dt>
                      <dd>{mfMetrics.sharpe_proxy ?? "—"}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-400">Max Drawdown</dt>
                      <dd className="text-rose-400">
                        {mfMetrics.max_drawdown_pct ?? "—"}%
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="text-xs text-slate-500">Loading metrics...</p>
                )}
              </div>
            </div>
          </section>
        )}
        {tab === "stocks" ? (
          <section className="space-y-5">
            {/* ...existing stocks code... */}
          </section>
        ) : tab === "mf" ? (
          <section className="space-y-5">
            {/* ...existing mutual funds code... */}
          </section>
        ) : tab === "screener" ? (
          <ScreenerTab
            watchlist={watchlist}
            onSelectStock={(sym) => {
              setSymbol(sym);
              setTab("stocks");
              loadStock(sym, period);
            }}
          />
        ) : (
          <OverlapTab />
        )}
      </main>
    </div>
  );
}
