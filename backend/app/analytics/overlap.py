def _normalize_holdings(holdings: list[dict]) -> dict[str, float]:
    merged: dict[str, float] = {}
    for item in holdings:
        sym = str(item.get("symbol", "")).strip().upper()
        if not sym:
            continue
        try:
            weight = float(item.get("weight", 0))
        except (TypeError, ValueError):
            continue
        if weight > 0:
            merged[sym] = merged.get(sym, 0.0) + weight
    return merged


def compute_overlap(
    portfolio_a_name: str,
    holdings_a: list[dict],
    portfolio_b_name: str,
    holdings_b: list[dict],
) -> dict:
    map_a = _normalize_holdings(holdings_a)
    map_b = _normalize_holdings(holdings_b)

    shared_symbols = sorted(set(map_a.keys()) & set(map_b.keys()))
    shared_details = []
    total_overlap = 0.0

    for sym in shared_symbols:
        wa = round(map_a[sym], 2)
        wb = round(map_b[sym], 2)
        common = round(min(wa, wb), 2)
        total_overlap += common
        shared_details.append(
            {
                "symbol": sym,
                "weight_a": wa,
                "weight_b": wb,
                "overlap_weight": common,
            }
        )

    shared_details.sort(key=lambda x: x["overlap_weight"], reverse=True)

    return {
        "portfolio_a": portfolio_a_name,
        "portfolio_b": portfolio_b_name,
        "total_overlap_pct": round(total_overlap, 2),
        "shared_count": len(shared_details),
        "unique_to_a": sorted(set(map_a.keys()) - set(map_b.keys())),
        "unique_to_b": sorted(set(map_b.keys()) - set(map_a.keys())),
        "shared_holdings": shared_details,
        "disclaimer": "Educational analytics only; not SEBI-registered investment advice.",
    }