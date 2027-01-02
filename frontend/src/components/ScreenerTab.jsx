import { useState } from "react";
import { api } from "../utils/api";

export default function ScreenerTab({ watchlist = [], onSelectStock }) {
  const [input, setInput] = useState(
    "RELIANCE,TCS,HDFCBANK,INFY,ICICIBANK,ITC,SBIN,LT",
  );
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleRun(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const data = await api.screener(input, "1y");
      setRows(data.results || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-4">
      <form onSubmit={handleRun} className="flex flex-wrap gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value.toUpperCase())}
          className="flex-1 min-w-64 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm"
          placeholder="RELIANCE,TCS,HDFCBANK..."
        />
        <button
          disabled={loading}
          className="rounded-lg bg-emerald-500 px-4 py-1.5 text-sm font-semibold text-slate-950 disabled:opacity-50"
        >
          {loading ? "Scoring..." : "Run Screener"}
        </button>
        <button
          type="button"
          onClick={() => setInput(watchlist.join(","))}
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 hover:border-emerald-400"
        >
          Use Watchlist
        </button>
      </form>

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-sm text-rose-300">
          {error}
        </div>
      )}

      {rows.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b border-slate-800 text-slate-400">
              <tr>
                <th className="px-4 py-3">Symbol</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Stance</th>
                <th className="px-4 py-3">Trend</th>
                <th className="px-4 py-3">Momentum</th>
                <th className="px-4 py-3">Volume</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {rows.map((r) => (
                <tr
                  key={r.symbol}
                  onClick={() => onSelectStock?.(r.symbol.replace(".NS", ""))}
                  className="hover:bg-slate-800/50 cursor-pointer"
                >
                  <td className="px-4 py-2.5 font-semibold text-white">
                    {r.symbol}
                  </td>
                  <td className="px-4 py-2.5">₹{r.latest_price ?? "—"}</td>
                  <td className="px-4 py-2.5 font-bold text-emerald-400">
                    {r.confluence_score}
                  </td>
                  <td className="px-4 py-2.5 text-slate-300">{r.stance}</td>
                  <td className="px-4 py-2.5">{r.breakdown?.trend}/35</td>
                  <td className="px-4 py-2.5">{r.breakdown?.momentum}/25</td>
                  <td className="px-4 py-2.5">{r.breakdown?.volume}/20</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
