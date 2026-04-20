"use client";

import { useConnection } from "@solana/wallet-adapter-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createOwtPrograms } from "@/lib/anchor/programs";
import { idlAccounts } from "@/lib/solana/accounts";
import { deriveOwtPdas } from "@/lib/solana/pdas";
import { explorerAddress, owtTokenProgramId } from "@/lib/solana/constants";
import { formatSimulationError } from "@/lib/solana/errors";

const DEBOUNCE_MS = 400;

type MintCfg = {
  currentEpoch?: number;
  mintedThisEpoch?: { toString: () => string } | bigint;
  cumulativeMinted?: { toString: () => string } | bigint;
  vestingConfigured?: boolean;
};

type SupplyCap = {
  maxSupply?: { toString: () => string } | bigint;
  currentMinted?: { toString: () => string } | bigint;
};

export default function PhasesPage() {
  const { connection } = useConnection();
  const tokPid = useMemo(() => owtTokenProgramId(), []);
  const pdas = useMemo(() => deriveOwtPdas(tokPid), [tokPid]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [cfg, setCfg] = useState<MintCfg | null>(null);
  const [cap, setCap] = useState<SupplyCap | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const { owtToken } = await createOwtPrograms(connection, null);
      const acc = idlAccounts(owtToken);
      try {
        const c = (await acc.owtMintConfig.fetch(pdas.configPda)) as MintCfg;
        setCfg(c);
      } catch {
        setCfg(null);
        setErr("OwtMintConfig missing — initialize owt_token first.");
      }
      try {
        const s = (await acc.supplyCapAccount.fetch(pdas.supplyCapPda)) as SupplyCap;
        setCap(s);
      } catch {
        setCap(null);
      }
    } catch (e) {
      setErr(formatSimulationError(e));
    } finally {
      setLoading(false);
    }
  }, [connection, pdas]);

  useEffect(() => {
    const t = setTimeout(() => void load(), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [load]);

  const numStr = (v: unknown) =>
    v === undefined || v === null ? "—" : typeof v === "bigint" ? v.toString() : String(v);

  const epoch = cfg?.currentEpoch;
  const mintedEpoch = numStr(cfg?.mintedThisEpoch as unknown);
  const cumulative = numStr(cfg?.cumulativeMinted as unknown);
  const maxSupply = numStr(cap?.maxSupply as unknown);
  const currentMinted = numStr(cap?.currentMinted as unknown);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Mint phases (OWT epochs)</h1>
        <p className="text-sm text-neutral-400 mt-1">
          Reads on-chain halving-style phase fields from <code className="text-neutral-300">owt_token</code>{" "}
          (<code className="text-neutral-300">OwtMintConfig</code> + <code className="text-neutral-300">SupplyCapAccount</code>).
          See also <Link href="/portfolio" className="text-sky-400 hover:underline">Portfolio</Link> for balances.
        </p>
      </div>

      <section className="rounded-lg border border-neutral-800 p-4 space-y-3 text-sm">
        <h2 className="font-medium">Addresses</h2>
        <ul className="text-xs font-mono break-all text-neutral-300 space-y-1">
          <li>
            mint:{" "}
            <a className="text-sky-400 hover:underline" href={explorerAddress(pdas.mintPda)} target="_blank" rel="noreferrer">
              {pdas.mintPda.toBase58()}
            </a>
          </li>
          <li>
            config:{" "}
            <a className="text-sky-400 hover:underline" href={explorerAddress(pdas.configPda)} target="_blank" rel="noreferrer">
              {pdas.configPda.toBase58()}
            </a>
          </li>
          <li>
            supply_cap:{" "}
            <a className="text-sky-400 hover:underline" href={explorerAddress(pdas.supplyCapPda)} target="_blank" rel="noreferrer">
              {pdas.supplyCapPda.toBase58()}
            </a>
          </li>
        </ul>
        <button
          type="button"
          className="text-xs px-2 py-1 rounded bg-neutral-800 hover:bg-neutral-700"
          onClick={() => void load()}
        >
          Refresh now
        </button>
        {loading ? <p className="text-xs text-neutral-500">Loading…</p> : null}
        {err ? <p className="text-sm text-red-400 whitespace-pre-wrap">{err}</p> : null}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-neutral-800 p-4">
          <h2 className="font-medium text-sm mb-3">Phase / epoch snapshot</h2>
          <dl className="text-sm space-y-2">
            <div className="flex justify-between gap-4">
              <dt className="text-neutral-500">currentEpoch</dt>
              <dd className="font-mono">{epoch ?? "—"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-neutral-500">mintedThisEpoch</dt>
              <dd className="font-mono break-all">{mintedEpoch}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-neutral-500">cumulativeMinted</dt>
              <dd className="font-mono break-all">{cumulative}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-neutral-500">vestingConfigured</dt>
              <dd className="font-mono">{String(cfg?.vestingConfigured ?? "—")}</dd>
            </div>
          </dl>
        </div>
        <div className="rounded-lg border border-neutral-800 p-4">
          <h2 className="font-medium text-sm mb-3">Supply cap account</h2>
          <dl className="text-sm space-y-2">
            <div className="flex justify-between gap-4">
              <dt className="text-neutral-500">maxSupply</dt>
              <dd className="font-mono break-all">{maxSupply}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-neutral-500">currentMinted</dt>
              <dd className="font-mono break-all">{currentMinted}</dd>
            </div>
          </dl>
          <p className="text-xs text-neutral-500 mt-3">
            Per-epoch caps are enforced inside the token program; compare minted_this_epoch with your
            deployment&apos;s epoch table in the Rust source when tuning UI copy.
          </p>
        </div>
      </section>

      <div className="rounded-lg border border-neutral-800 p-4">
        <h2 className="font-medium text-sm mb-2">Raw accounts</h2>
        <pre className="text-xs bg-black/40 p-3 rounded overflow-auto max-h-64 border border-neutral-800">
          {JSON.stringify(
            { owtMintConfig: cfg, supplyCapAccount: cap },
            (_, v) => (typeof v === "bigint" ? v.toString() : v),
            2
          )}
        </pre>
      </div>

      <p className="text-sm">
        <Link href="/read" className="text-sky-400 hover:underline">
          Full read dashboard
        </Link>
      </p>
    </div>
  );
}
