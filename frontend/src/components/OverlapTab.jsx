import { useState } from "react";
import { api } from "../utils/api";

const DEFAULT_A = JSON.stringify(
  [
    { symbol: "HDFCBANK", weight: 9.2 },
    { symbol: "ICICIBANK", weight: 7.8 },
    { symbol: "RELIANCE", weight: 6.4 },
    { symbol: "INFY", weight: 5.1 },
  ],
  null,
  2,
);

const DEFAULT_B = JSON.stringify(
  [
    { symbol: "HDFCBANK", weight: 8.5 },
    { symbol: "TCS", weight: 7.2 },
    { symbol: "RELIANCE", weight: 5.5 },
    { symbol: "BHARTIARTL", weight: 4.9 },
  ],
  null,
  2,
);

export default function OverlapTab() {
  const [nameA, setNameA] = useState("Flexi Cap Fund");
  const [nameB, setNameB] = useState("Direct Equity");
  const [jsonA, setJsonA] = useState(DEFAULT_A);
  const [jsonB, setJsonB] = useState(DEFAULT_B);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleCompare(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const holdings_a = JSON.parse(jsonA);
      const holdings_b = JSON.parse(jsonB);
      const data = await api.portfolioOverlap({
        portfolio_a_name: nameA,
        holdings_a,
        portfolio_b_name: nameB,
        holdings_b,
      });
      setResult(data);
    } catch (err) {
      setError(err.message || "Invalid JSON holdings format.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-5">
      <form onSubmit={handleCompare} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 space-y-2">
            <input
              value={nameA}
              onChange={(e) => setNameA(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm"
            />
            <textarea
              rows={8}
              value={jsonA}
              onChange={(e) => setJsonA(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-slate-200"
            />
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 space-y-2">
            <input
              value={nameB}
              onChange={(e) => setNameB(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm"
            />
            <textarea
              rows={8}
              value={jsonB}
              onChange={(e) => setJsonB(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-slate-200"
            />
          </div>
        </div>
        <button
          disabled={loading}
          className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50"
        >
          {loading ? "Calculating..." : "Calculate Overlap"}
        </button>
      </form>

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300">
          {error}
        </div>
      )}

      {result && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-white">
                {result.portfolio_a} vs. {result.portfolio_b}
              </h3>
              <p className="text-xs text-slate-400">
                {result.shared_count} overlapping holdings
              </p>
            </div>
            <div className="text-2xl font-bold text-emerald-400">
              {result.total_overlap_pct}% Overlap
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-4">Symbol</th>
                  <th className="py-2 pr-4">Weight A</th>
                  <th className="py-2 pr-4">Weight B</th>
                  <th className="py-2">Overlap</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {result.shared_holdings.map((row) => (
                  <tr key={row.symbol}>
                    <td className="py-2 pr-4 font-medium text-white">
                      {row.symbol}
                    </td>
                    <td className="py-2 pr-4">{row.weight_a}%</td>
                    <td className="py-2 pr-4">{row.weight_b}%</td>
                    <td className="py-2 text-emerald-300">
                      {row.overlap_weight}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
