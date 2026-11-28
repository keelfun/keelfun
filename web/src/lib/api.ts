"use client";
import { useQuery } from "@tanstack/react-query";
import { API_URL, ELYSIUM_LAUNCH } from "./config";

export type Token = {
  net?: "base" | "elysium";
  address: `0x${string}`;
  name: string;
  symbol: string;
  creator: `0x${string}`;
  poolId: string;
  metadataUri: string;
  description: string | null;
  image: string | null;
  website: string | null;
  x: string | null;
  telegram: string | null;
  discord: string | null;
  supply: number;
  feeBps: number;
  holdersRoute: boolean;
  pair: string;
  pairSymbol: string;
  pairDecimals: number;
  pairEth: number;
  priceInPair: number;
  buyBps: number;
  sellBps: number;
  creatorBps: number;
  holdersBps: number;
  burnBps: number;
  editable: boolean;
  buybackBurned: number;
  antiSnipe: boolean;
  recipients: { address: `0x${string}`; bps: number }[];
  routeFeesEth: number;
  platformFeesEth: number;
  startPriceEth: number;
  createdAt: number;
  launchBlock: number;
  launchTx: string;
  netSold: number;
  burned: number;
  priceEth: number;
  priceUsd: number;
  fdvEth: number;
  fdvUsd: number;
  change24h: number;
  volume24hEth: number;
  volume24hUsd: number;
  volumeEth: number;
  liquidityEth: number;
  liquidityUsd: number;
  poolEth: number;
  holders: number;
  trades: number;
  lastTradeAt: number;
};

export type Trade = {
  id: string;
  pairAmount?: number;
  trader: string;
  isBuy: boolean;
  eth: number;
  tokens: number;
  fee: number;
  priceEth: number;
  ts: number;
  tx: string;
  block: number;
};

export type Holder = { holder: string; amount: number; pct: number; label: "pool" | "burn" | "creator" | null };
export type Candle = { time: number; open: number; high: number; low: number; close: number; volume: number };
export type Stats = { chainId: number; ethUsd: number; tokens: number; volumeEth: number; trades: number; head: number; cursor: number; platformFeesEth?: number; btcUsd?: number };
export type Portfolio = {
  holdings: { token: Token; amount: number; valueEth: number; valueUsd: number }[];
  created: Token[];
  trades: (Omit<Trade, "trader" | "fee" | "block"> & { token: string; symbol: string; name: string; image: string | null; pair?: string })[];
  ethUsd: number;
};

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((body as { error?: string }).error ?? `request failed (${res.status})`);
  return body as T;
}

const live = { refetchInterval: 4000, staleTime: 2000 };

export const useStats = () => useQuery({ queryKey: ["stats"], queryFn: () => api<Stats>("/stats"), ...live });

type TokenList = { tokens: Token[]; ethUsd: number };
const SORT_KEY: Record<string, (t: Token) => number> = {
  new: (t) => t.createdAt,
  top: (t) => t.fdvUsd,
  volume: (t) => t.volume24hUsd,
  trending: (t) => t.volume24hUsd,
  active: (t) => t.createdAt,
};

/** Re-expresses an Elysium token's HYPE-denominated "*Eth" fields in ETH so it sorts and renders next to Base tokens. */
function toEthUnits(t: Token, k: number): Token {
  const o: Record<string, unknown> = { ...t, net: "elysium" };
  for (const [key, v] of Object.entries(t)) if (key.endsWith("Eth") && typeof v === "number") o[key] = v * k;
  return o as Token;
}

async function elysiumTokens(sort: string, q: string, ethUsd: number): Promise<Token[]> {
  try {
    const r = await fetch(`${ELYSIUM_LAUNCH.api}/tokens?sort=${sort}&q=${encodeURIComponent(q)}&limit=60`);
    if (!r.ok) return [];
    const j = (await r.json()) as TokenList;
    const k = ethUsd > 0 ? j.ethUsd / ethUsd : 0;
    return j.tokens.map((t) => toEthUnits(t, k));
  } catch {
    return [];
  }
}

/** `withElysium` merges Elysium launches into the list (display only; they trade on the terminal). */
export const useTokens = (sort: string, q = "", pair = "", withElysium = false) =>
  useQuery({
    queryKey: ["tokens", sort, q, pair, withElysium],
    queryFn: async () => {
      const [b, ely] = await Promise.all([
        api<TokenList>(`/tokens?sort=${sort}&q=${encodeURIComponent(q)}&limit=60${pair ? `&pair=${pair}` : ""}`),
        pair || !withElysium ? Promise.resolve(null) : fetch(`${ELYSIUM_LAUNCH.api}/stats`).then((r) => (r.ok ? (r.json() as Promise<Stats>) : null)).catch(() => null),
      ]);
      if (!ely?.tokens) return b;
      const extra = await elysiumTokens(sort, q, b.ethUsd);
      const key = SORT_KEY[sort] ?? SORT_KEY.trending;
      const tokens = [...b.tokens, ...extra].sort((x, y) => (key(y) || 0) - (key(x) || 0));
      return { ...b, tokens: tokens.slice(0, 60) };
    },
    ...live,
  });

export const useToken = (address?: string) =>
  useQuery({
    queryKey: ["token", address],
    queryFn: async () => {
      try {
        return await api<{ token: Token; ethUsd: number }>(`/tokens/${address}`);
      } catch (e) {
        if (!/not found/.test(String(e))) throw e;
        const r = await fetch(`${ELYSIUM_LAUNCH.api}/tokens/${address}`).catch(() => null);
        if (!r?.ok) throw e;
        const j = (await r.json()) as { token: Token; ethUsd: number };
        return { ...j, token: { ...j.token, net: "elysium" as const } };
      }
    },
    enabled: !!address,
    retry: (n, e) => n < 30 && /not found/.test(String(e)), // freshly launched token may not be indexed yet
    retryDelay: 1500,
    ...live,
  });

export const useTrades = (address?: string) =>
  useQuery({
    queryKey: ["trades", address],
    queryFn: () => api<{ trades: Trade[] }>(`/tokens/${address}/trades?limit=60`),
    enabled: !!address,
    ...live,
  });

export type FeeEvent = { id: string; kind: "buy_tax" | "sell_tax" | "claim" | "holders" | "burn"; who: string; amount: number; tokens: number; ts: number; block: number; tx: string };
export type Revenue = {
  ethUsd: number; volumeEth: number; platformFeesEth: number; creatorFeesEth: number; holdersEth: number; burnsEth: number; claimsEth: number;
  burnCount: number; byPair: { symbol: string; amount: number; eth: number }[]; daily: { day: number; volumeEth: number; feesEth: number; trades: number }[];
};
export type Flywheel = {
  ethUsd: number; burnedEth: number; burns: number; tokensReached: number; rankings: (Token & { weight: number })[];
  recent: { token: string; symbol: string; image: string | null; pairSymbol: string; amount: number; eth: number; tokens: number; ts: number; tx: string }[];
};
export const useRevenue = () => useQuery({ queryKey: ["revenue"], queryFn: () => api<Revenue>("/revenue"), refetchInterval: 15000 });
export const useFlywheel = () => useQuery({ queryKey: ["flywheel"], queryFn: () => api<Flywheel>("/flywheel"), refetchInterval: 15000 });
export const useFees = (address?: string) =>
  useQuery({
    queryKey: ["fees", address],
    queryFn: () => api<{ fees: FeeEvent[]; pairEth: number }>(`/tokens/${address}/fees`),
    enabled: !!address,
    refetchInterval: 8000,
  });

export const useHolders = (address?: string) =>
  useQuery({
    queryKey: ["holders", address],
    queryFn: () => api<{ holders: Holder[] }>(`/tokens/${address}/holders`),
    enabled: !!address,
    ...live,
  });

export const useCandles = (address: string | undefined, res: number) =>
  useQuery({
    queryKey: ["candles", address, res],
    queryFn: () => api<{ candles: Candle[] }>(`/tokens/${address}/candles?res=${res}`),
    enabled: !!address,
    ...live,
  });

export const usePortfolio = (wallet?: string) =>
  useQuery({
    queryKey: ["portfolio", wallet?.toLowerCase()],
    queryFn: () => api<Portfolio>(`/portfolio/${wallet!.toLowerCase()}`),
    enabled: !!wallet,
    ...live,
  });

export async function uploadImage(file: File): Promise<string> {
  const { url } = await api<{ url: string }>("/upload", { method: "POST", headers: { "content-type": file.type }, body: file });
  return url;
}

export async function saveMetadata(meta: Record<string, string>): Promise<string> {
  const { uri } = await api<{ uri: string }>("/metadata", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(meta),
  });
  return uri;
}
