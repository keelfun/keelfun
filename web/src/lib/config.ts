import { defineChain, type Address } from "viem";
import { STOCK_PAIRS } from "./stockPairs";

const eth = { name: "Ether", symbol: "ETH", decimals: 18 } as const;

export const base = defineChain({
  id: 8453,
  name: "Base",
  nativeCurrency: eth,
  rpcUrls: { default: { http: ["https://mainnet.base.org"] } },
  blockExplorers: { default: { name: "Basescan", url: "https://basescan.org" } },
  contracts: { multicall3: { address: "0xcA11bde05977b3631167028862bE2a173976CA11", blockCreated: 5022 } },
});

export const elysium = defineChain({
  id: 99901,
  name: "Elysium",
  nativeCurrency: { name: "HYPE", symbol: "HYPE", decimals: 18 },
  rpcUrls: { default: { http: ["https://rpc.elysium.kinetiq.xyz"] } },
  blockExplorers: { default: { name: "Elysium Explorer", url: "https://elysium.kinetiq.xyz/explorer" } },
  contracts: { multicall3: { address: "0xcA11bde05977b3631167028862bE2a173976CA11" } },
});

export const baseSepolia = defineChain({
  id: 84532,
  name: "Base Sepolia",
  nativeCurrency: eth,
  rpcUrls: { default: { http: ["https://sepolia.base.org"] } },
  blockExplorers: { default: { name: "Basescan", url: "https://sepolia.basescan.org" } },
  contracts: { multicall3: { address: "0xcA11bde05977b3631167028862bE2a173976CA11", blockCreated: 1059647 } },
  testnet: true,
});

export const localChain = defineChain({
  id: 31337,
  name: "Local devnet",
  nativeCurrency: eth,
  rpcUrls: { default: { http: ["http://127.0.0.1:8545"] } },
  testnet: true,
});

const chainId = Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? 8453);
export const chain = [base, baseSepolia, localChain].find((c) => c.id === chainId) ?? base;
export const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || chain.rpcUrls.default.http[0];
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");
export const EXPLORER = (process.env.NEXT_PUBLIC_EXPLORER || chain.blockExplorers?.default.url || "").replace(/\/$/, "");
export const BRAND = process.env.NEXT_PUBLIC_BRAND || "Keelfun";
export const SOCIALS = {
  x: process.env.NEXT_PUBLIC_X_URL || "https://x.com/keelfunapp",
  github: process.env.NEXT_PUBLIC_GITHUB_URL || "https://github.com/keelfun/keelfun",
};

const zero = "0x0000000000000000000000000000000000000000";
export const ADDR = {
  factory: (process.env.NEXT_PUBLIC_FACTORY || (chainId === 8453 ? "0xDC802747d6c5271e2fC8a51bc52D279bDb80b463" : zero)) as Address,
  hook: (process.env.NEXT_PUBLIC_HOOK || (chainId === 8453 ? "0xD7aDF63eDeb2e784bb949d9f848f9aE2D104A8Cc" : zero)) as Address,
  router: (process.env.NEXT_PUBLIC_ROUTER || (chainId === 8453 ? "0x9AfFc874A3DCd94DF5Bd6eB23d4f48687f47B648" : zero)) as Address,
  poolManager: (process.env.NEXT_PUBLIC_POOL_MANAGER || "0x498581ff718922c3f8e6a244956af099b2652b2b") as Address,
};
export const DEPLOYED = ADDR.factory !== zero;

export const BASE_SUPPLY = 1_000_000_000;
export const SUPPLY_TIERS = [1e9, 1e10, 1e11, 1e12];
/** Protocol slice (bps of the trade) of a 1%-10% tax: 0.4% at 1%, +0.1% per extra 1%, capped at 1%. */
export function platformBpsFor(taxBps: number) {
  return Math.min(100, 40 + Math.floor((taxBps - 100) / 10));
}
export const FEE_TIERS = [100, 200, 300, 500, 1000].map((bps) => ({ bps, platformBps: platformBpsFor(bps) }));

export type PairInfo = {
  address: Address;
  symbol: string;
  name: string;
  decimals: number;
  tick: number;
  logo: string;
  presets: readonly string[];
  stock?: boolean;
  usd?: number;
};
/** Pair assets the factory allows. `tick` is the launch start tick for a 1B supply. */
export const PAIRS: PairInfo[] = [
  { address: zero as Address, symbol: "ETH", name: "Ether", decimals: 18, tick: 200_200, logo: "https://icons.llamao.fi/icons/chains/rsz_ethereum.jpg", presets: ["0.01", "0.05", "0.1", "0.5"] },
  { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", symbol: "USDC", name: "USD Coin", decimals: 6, tick: 402_000, logo: "https://coin-images.coingecko.com/coins/images/6319/large/usdc.png", presets: ["10", "50", "100", "500"] },
  { address: "0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf", symbol: "cbBTC", name: "Coinbase Wrapped BTC", decimals: 8, tick: 466_200, logo: "https://coin-images.coingecko.com/coins/images/40143/large/cbbtc.webp", presets: ["0.0001", "0.0005", "0.001", "0.005"] },
  ...STOCK_PAIRS,
];
/** Elysium launchpad: same contracts, paired with native HYPE (~$3.3k opening cap at HYPE ≈ $63). */
export const HYPE_PAIR: PairInfo = { address: zero as Address, symbol: "HYPE", name: "Hyperliquid", decimals: 18, tick: 167_600, logo: "https://coin-images.coingecko.com/coins/images/50882/large/hyperliquid.jpg", presets: ["0.1", "0.5", "1", "5"] };
export const ELYSIUM_PAIRS: PairInfo[] = [
  HYPE_PAIR,
  { address: "0x063f7cc5339f92a5fd7baf3d22233044fda1f327" as Address, symbol: "MONTRA", name: "Montra", decimals: 18, tick: 85200, logo: "/pairs/elysium/MONTRA.png", presets: ["100", "500", "1000", "5000"], usd: 0.01647 },
  { address: "0xe45a355d9e9cad2ad85f2d03e3ee3102a036acf0" as Address, symbol: "KNTQ", name: "Kinetiq", decimals: 18, tick: 109600, logo: "/pairs/elysium/KNTQ.svg", presets: ["10", "50", "100", "500"], usd: 0.18813 },
  { address: "0x437c847644ff22cbcf0ea56896aa25504aad93b4" as Address, symbol: "wSPYx", name: "S&P 500 ETF (xStock)", decimals: 18, tick: 192200, logo: "/pairs/elysium/wSPYx.svg", presets: ["0.1", "0.5", "1", "5"], stock: true, usd: 734.495 },
  { address: "0x9039ebd84ee2a0e198eb265e692390762995872c" as Address, symbol: "wQQQx", name: "Nasdaq-100 ETF (xStock)", decimals: 18, tick: 191000, logo: "/pairs/elysium/wQQQx.png", presets: ["0.1", "0.5", "1", "5"], stock: true, usd: 649.235 },
  { address: "0x11265018bf2d5a99fb71efae73ad670203c1df44" as Address, symbol: "wNVDAx", name: "NVIDIA (xStock)", decimals: 18, tick: 176200, logo: "/pairs/elysium/wNVDAx.svg", presets: ["0.1", "0.5", "1", "5"], stock: true, usd: 147.89 },
  { address: "0x7559191f12413d122493fe43de6d0b4544c6579f" as Address, symbol: "EQTSLA", name: "Tesla (EQX)", decimals: 8, tick: 416400, logo: "/pairs/elysium/EQTSLA.svg", presets: ["0.1", "0.5", "1", "5"], stock: true, usd: 398.735 },
  { address: "0x8264c91cedfe6cc078116083d5a3e198c16b1898" as Address, symbol: "EQSPCX", name: "SpaceX (EQX)", decimals: 8, tick: 405400, logo: "/pairs/elysium/EQSPCX.svg", presets: ["0.1", "0.5", "1", "5"], stock: true, usd: 131.955 },
  { address: "0x529f5b123d6782f0a09f59587bc87d86adc65652" as Address, symbol: "EQANT", name: "Anthropic (EQX)", decimals: 8, tick: 401600, logo: "/pairs/elysium/EQANT.svg", presets: ["0.1", "0.5", "1", "5"], stock: true, usd: 91.4465 },
  { address: "0xc4be5f25dfaa81ed188db01fee37e2ed4163c8d5" as Address, symbol: "NVDA3L", name: "NVIDIA 3x Long", decimals: 18, tick: 116200, logo: "/pairs/elysium/NVDA3L.svg", presets: ["10", "50", "100", "500"], stock: true, usd: 0.3657 },
  { address: "0xc03449cd7633b2fbe33c3b9ab49e7420f32b0b83" as Address, symbol: "ANT3L", name: "Anthropic 3x Long", decimals: 18, tick: 121400, logo: "/pairs/elysium/ANT3L.svg", presets: ["10", "50", "100", "500"], stock: true, usd: 0.6208 },
];
export const ELYSIUM_LAUNCH = {
  factory: (process.env.NEXT_PUBLIC_ELYSIUM_FACTORY || "0x736dE2DbC4468F8224c63a11355980fB33949387") as Address,
  hook: (process.env.NEXT_PUBLIC_ELYSIUM_HOOK || "0x8757BDA5782b3E4B3d7AFb9287E920801758a8cc") as Address,
  router: (process.env.NEXT_PUBLIC_ELYSIUM_ROUTER || "0x7c3Afc67Ce06C2bBFEfB580243F6aD01948C0473") as Address,
  api: (process.env.NEXT_PUBLIC_ELYSIUM_API_URL || "https://api-elysium.keelfun.app").replace(/\/$/, ""),
};
export function pairInfo(address?: string | null, net?: string): PairInfo {
  const list = net === "elysium" ? ELYSIUM_PAIRS : PAIRS;
  return list.find((p) => p.address.toLowerCase() === (address ?? zero).toLowerCase()) ?? list[0];
}
/** Elysium launches trade on the terminal pair page; Base launches have a full token page. */
export function tokenHref(t: { address: string; net?: string }) {
  return t.net === "elysium" ? `https://terminal.keelfun.app/pair/?n=elysium&t=${t.address}` : `/token/?a=${t.address}`;
}
/** Opening market cap in pair units (same for every supply tier). */
export function launchCap(p: PairInfo) {
  return 1e9 * Math.pow(1.0001, -p.tick) * 10 ** (18 - p.decimals);
}
export const SNIPE = { startBps: 9000, seconds: 60 };
export function snipeBpsAt(launchedAt: number, now: number) {
  const dt = now - launchedAt;
  return dt >= SNIPE.seconds || dt < 0 ? 0 : Math.round((SNIPE.startBps * (SNIPE.seconds - dt)) / SNIPE.seconds);
}
export const WC_PROJECT_ID = process.env.NEXT_PUBLIC_WC_PROJECT_ID || process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "";
