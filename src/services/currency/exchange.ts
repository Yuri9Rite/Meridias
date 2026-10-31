// Free FX provider — open.er-api.com (no key). Modular: swap by replacing this file.

export interface FxRates {
  base: string;
  rates: Record<string, number>;
  fetched_at: number;
}

const CACHE = new Map<string, FxRates>();
const TTL_MS = 1000 * 60 * 60 * 12; // 12h

const SUPPORTED = ["USD","EUR","GBP","JPY","CAD","AUD","NOK","SEK","CHF","CNY","HKD","SGD","KRW","INR","MXN","BRL","ZAR","NZD","THB","IDR","TRY","AED"];
export function supportedCurrencies() { return SUPPORTED.slice(); }

export async function getRates(base = "USD", signal?: AbortSignal): Promise<FxRates | null> {
  const cached = CACHE.get(base);
  if (cached && Date.now() - cached.fetched_at < TTL_MS) return cached;
  try {
    const res = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(base)}`, { signal });
    if (!res.ok) return null;
    const j: any = await res.json();
    if (!j?.rates) return null;
    const out: FxRates = { base, rates: j.rates, fetched_at: Date.now() };
    CACHE.set(base, out);
    return out;
  } catch { return null; }
}

export function convert(amount: number, from: string, to: string, rates: FxRates): number | null {
  if (from === to) return amount;
  if (rates.base === from) {
    const r = rates.rates[to];
    return typeof r === "number" ? amount * r : null;
  }
  // Convert from -> base -> to
  const fromR = rates.rates[from];
  const toR = rates.rates[to];
  if (!fromR || !toR) return null;
  return (amount / fromR) * toR;
}

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${Math.round(amount).toLocaleString()} ${currency}`;
  }
}