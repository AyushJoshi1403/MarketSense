const WATCHLIST_KEY = "marketsense_watchlist_v1";
const DEFAULT_WATCHLIST = ["RELIANCE", "TCS", "HDFCBANK", "INFY", "ICICIBANK"];

export function loadWatchlist() {
  try {
    const raw = localStorage.getItem(WATCHLIST_KEY);
    if (!raw) return DEFAULT_WATCHLIST;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return DEFAULT_WATCHLIST;
  } catch {
    return DEFAULT_WATCHLIST;
  }
}

export function saveWatchlist(list) {
  try {
    const clean = [
      ...new Set(list.map((s) => s.trim().toUpperCase()).filter(Boolean)),
    ];
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(clean));
    return clean;
  } catch {
    return list;
  }
}
