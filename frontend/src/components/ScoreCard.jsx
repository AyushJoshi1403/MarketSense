export default function ScoreCard({ scoreData }) {
  if (!scoreData) return null;

  const {
    symbol,
    latest_price,
    confluence_score,
    stance,
    breakdown,
    reasons,
    disclaimer,
  } = scoreData;

  const tone =
    confluence_score >= 75
      ? "text-emerald-400 border-emerald-500/40 bg-emerald-500/10"
      : confluence_score >= 55
        ? "text-sky-400 border-sky-500/40 bg-sky-500/10"
        : confluence_score >= 35
          ? "text-amber-400 border-amber-500/40 bg-amber-500/10"
          : "text-rose-400 border-rose-500/40 bg-rose-500/10";

  const bars = [
    { label: "Trend", value: breakdown?.trend ?? 0, max: 35 },
    { label: "Momentum", value: breakdown?.momentum ?? 0, max: 25 },
    { label: "Volume / Flow", value: breakdown?.volume ?? 0, max: 20 },
    { label: "Range Position", value: breakdown?.range_position ?? 0, max: 20 },
  ];

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-slate-400">
            Confluence Score
          </p>
          <h3 className="text-lg font-semibold text-white">
            {symbol}{" "}
            {latest_price != null && (
              <span className="text-slate-400 font-normal">
                · ₹{latest_price}
              </span>
            )}
          </h3>
        </div>
        <div className={`rounded-lg border px-3 py-1.5 text-right ${tone}`}>
          <div className="text-2xl font-bold leading-none">
            {confluence_score}
          </div>
          <div className="text-[11px] mt-1">{stance}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {bars.map((b) => (
          <div key={b.label} className="space-y-1">
            <div className="flex justify-between text-xs text-slate-300">
              <span>{b.label}</span>
              <span>
                {b.value}/{b.max}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-400 rounded-full"
                style={{ width: `${Math.min(100, (b.value / b.max) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {reasons?.length > 0 && (
        <ul className="text-xs text-slate-300 space-y-1 border-t border-slate-800 pt-3">
          {reasons.map((r) => (
            <li key={r}>• {r}</li>
          ))}
        </ul>
      )}

      {disclaimer && <p className="text-[11px] text-slate-500">{disclaimer}</p>}
    </div>
  );
}
