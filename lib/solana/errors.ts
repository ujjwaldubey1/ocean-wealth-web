function rpcHint(e: unknown): string | null {
  const msg = e instanceof Error ? e.message : String(e);
  if (/429|Too Many Requests|rate limit/i.test(msg)) {
    return "RPC rate limited — wait a few seconds or switch to a dedicated RPC URL (NEXT_PUBLIC_SOLANA_RPC_URL).";
  }
  if (/403|forbidden|401|unauthorized/i.test(msg)) {
    return "RPC rejected the request — check API key or allowed origins for your RPC provider.";
  }
  if (/timed out|ETIMEDOUT|timeout/i.test(msg)) {
    return "RPC timed out — retry or use a closer / paid endpoint.";
  }
  if (/fetch failed|Failed to fetch|ECONNREFUSED/i.test(msg)) {
    return "Network error talking to the RPC — check connectivity and NEXT_PUBLIC_SOLANA_RPC_URL.";
  }
  return null;
}

export function formatSimulationError(e: unknown): string {
  const hint = rpcHint(e);
  if (e instanceof Error) {
    const any = e as { logs?: string[]; message?: string };
    const logs = any.logs;
    const lines = [hint ? `${any.message ?? e.toString()}\n\n${hint}` : (any.message ?? e.toString())];
    if (Array.isArray(logs) && logs.length) {
      lines.push("--- logs ---");
      lines.push(...logs);
    }
    return lines.join("\n");
  }
  try {
    const body = JSON.stringify(e, null, 2);
    return hint ? `${body}\n\n${hint}` : body;
  } catch {
    return hint ? `${String(e)}\n\n${hint}` : String(e);
  }
}
