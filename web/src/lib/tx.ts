"use client";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useAccount, useConfig, useConnect, usePublicClient, useSwitchChain } from "wagmi";
import { waitForTransactionReceipt } from "wagmi/actions";
import { chain } from "./config";
import type { wagmiConfig } from "./wagmi";

type ChainId = (typeof wagmiConfig)["chains"][number]["id"];

/** Connect + switch to the app chain if needed. Returns the account address. */
export function useEnsureWallet() {
  const { address, chainId, isConnected } = useAccount();
  const { connectAsync, connectors } = useConnect();
  const { switchChainAsync } = useSwitchChain();
  return useCallback(async (target: ChainId = chain.id) => {
    let addr = address;
    if (!isConnected || !addr) {
      const connector = connectors[0];
      if (!connector) throw new Error("No wallet found. Install MetaMask, Rabby or another browser wallet.");
      const res = await connectAsync({ connector, chainId: target });
      addr = res.accounts[0];
    }
    if (chainId !== target) await switchChainAsync({ chainId: target });
    return addr!;
  }, [address, chainId, isConnected, connectAsync, connectors, switchChainAsync]);
}

export function useConfirm() {
  const client = usePublicClient({ chainId: chain.id });
  const config = useConfig();
  const qc = useQueryClient();
  return useCallback(
    async (hash: `0x${string}`, target?: ChainId) => {
      const receipt = target && target !== chain.id
        ? await waitForTransactionReceipt(config, { hash, chainId: target })
        : await client!.waitForTransactionReceipt({ hash });
      if (receipt.status !== "success") throw new Error("Transaction reverted");
      setTimeout(() => qc.invalidateQueries(), 1500);
      return receipt;
    },
    [client, config, qc],
  );
}

export function errMsg(e: unknown): string {
  const err = e as { shortMessage?: string; message?: string };
  const m = err?.shortMessage ?? err?.message ?? String(e);
  if (/user (rejected|denied)/i.test(m)) return "Transaction rejected in wallet";
  return m.split("\n")[0].slice(0, 160);
}
