export type RpcLog = {
  address: `0x${string}`;
  topics: [`0x${string}`, ...`0x${string}`[]];
  data: `0x${string}`;
  blockNumber: `0x${string}`;
  transactionHash: `0x${string}`;
  logIndex: `0x${string}`;
};

export class Rpc {
  private id = 0;
  private urls: string[];
  private current = 0;
  /** `url` may be a comma-separated list; failing endpoints (rate limits, range limits) fall through to the next. */
  constructor(url: string) {
    this.urls = url.split(",").map((u) => u.trim()).filter(Boolean);
  }

  async batch<T = unknown>(calls: { method: string; params: unknown[] }[]): Promise<T[]> {
    if (calls.length === 0) return [];
    const errors: string[] = [];
    for (let n = 0; n < this.urls.length; n++) {
      const idx = (this.current + n) % this.urls.length;
      try {
        const out = await this.batchOn<T>(this.urls[idx], calls);
        this.current = idx;
        return out;
      } catch (e) {
        errors.push(`${new URL(this.urls[idx]).host}: ${(e as Error).message}`.slice(0, 120));
      }
    }
    throw new Error(errors.join(" | "));
  }

  private async batchOn<T>(url: string, calls: { method: string; params: unknown[] }[]): Promise<T[]> {
    const body = calls.map((c) => ({ jsonrpc: "2.0", id: ++this.id, method: c.method, params: c.params }));
    const send = () =>
      fetch(url, {
        signal: AbortSignal.timeout(15_000),
        method: "POST",
        headers: { "content-type": "application/json", "user-agent": "keel-indexer" },
        body: JSON.stringify(body.length === 1 ? body[0] : body),
      });
    let res = await send();
    // Single-endpoint chains (Elysium) rate-limit bursts: back off instead of failing the sync.
    for (let n = 1; res.status === 429 && this.urls.length === 1 && n <= 4; n++) {
      await new Promise((r) => setTimeout(r, 1000 * n));
      res = await send();
    }
    if (!res.ok) throw new Error(`rpc http ${res.status}`);
    const raw = (await res.json()) as unknown;
    const json = (Array.isArray(raw) ? raw : [raw]) as { id: number; result?: T; error?: { message: string } }[];
    const byId = new Map(json.map((r) => [r.id, r]));
    return body.map((b) => {
      const r = byId.get(b.id);
      if (!r || r.error) throw new Error(`rpc ${b.method}: ${r?.error?.message ?? "missing response"}`);
      return r.result as T;
    });
  }

  async call<T = unknown>(method: string, params: unknown[] = []): Promise<T> {
    return (await this.batch<T>([{ method, params }]))[0];
  }

  blockNumber() {
    return this.call<string>("eth_blockNumber").then((h) => Number(h));
  }

  getLogs(filter: { address: string | string[]; fromBlock: number; toBlock: number; topics?: (string | null)[] }) {
    return this.call<RpcLog[]>("eth_getLogs", [
      {
        address: filter.address,
        fromBlock: "0x" + filter.fromBlock.toString(16),
        toBlock: "0x" + filter.toBlock.toString(16),
        topics: filter.topics,
      },
    ]);
  }

  async blockTimestamps(blocks: number[]): Promise<Map<number, number>> {
    const out = new Map<number, number>();
    for (let i = 0; i < blocks.length; i += 5) {
      const chunk = blocks.slice(i, i + 5);
      const res = await this.batch<{ timestamp: string }>(
        chunk.map((b) => ({ method: "eth_getBlockByNumber", params: ["0x" + b.toString(16), false] })),
      );
      chunk.forEach((b, j) => out.set(b, Number(res[j].timestamp)));
    }
    return out;
  }
}
