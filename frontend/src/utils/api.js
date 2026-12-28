const API_BASE = import.meta.env.VITE_API_BASE || "http://127.0.0.1:8000";

async function request(path) {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Request failed (${res.status})`);
  }
  return res.json();
}

export const api = {
  health: () => request("/api/health"),
  stock: (symbol, period = "1y") =>
    request(`/api/stocks/${encodeURIComponent(symbol)}?period=${period}`),
  stockScore: (symbol, period = "1y") =>
    request(`/api/stocks/${encodeURIComponent(symbol)}/score?period=${period}`),
  searchMF: (q) => request(`/api/mf/search?q=${encodeURIComponent(q)}`),
  mfNav: (schemeCode) => request(`/api/mf/${encodeURIComponent(schemeCode)}`),
  mfMetrics: (schemeCode, riskFreeRate = 6.5) =>
    request(
      `/api/mf/${encodeURIComponent(schemeCode)}/metrics?risk_free_rate=${riskFreeRate}`,
    ),
  export const api = {
  health: () => request("/api/health"),
  stock: (symbol, period = "1y") =>
    request(`/api/stocks/${encodeURIComponent(symbol)}?period=${period}`),
  stockScore: (symbol, period = "1y") =>
    request(`/api/stocks/${encodeURIComponent(symbol)}/score?period=${period}`),
  searchMF: (q) => request(`/api/mf/search?q=${encodeURIComponent(q)}`),
  mfNav: (schemeCode) => request(`/api/mf/${encodeURIComponent(schemeCode)}`),
  mfMetrics: (schemeCode, riskFreeRate = 6.5) =>
    request(`/api/mf/${encodeURIComponent(schemeCode)}/metrics?risk_free_rate=${riskFreeRate}`),

  // <-- Paste portfolioOverlap here
  portfolioOverlap: async (payload) => {
    const res = await fetch(`${API_BASE}/api/portfolio/overlap`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Request failed (${res.status})`);
    }
    return res.json();
  },
};
};
