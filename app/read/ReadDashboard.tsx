"use client";

import { useConnection } from "@solana/wallet-adapter-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { getAccount } from "@solana/spl-token";
import { createOwtPrograms } from "@/lib/anchor/programs";
import { idlAccounts } from "@/lib/solana/accounts";
import {
  deriveAllocationPda,
  deriveOwtPdas,
  deriveVestingPdas,
} from "@/lib/solana/pdas";
import {
  explorerAddress,
  owtTokenProgramId,
  owtVestingProgramId,
  TOKEN_2022_PROGRAM_ID,
} from "@/lib/solana/constants";
import { formatSimulationError } from "@/lib/solana/errors";

const DEBOUNCE_MS = 450;

function JsonBlock({ label, data }: { label: string; data: unknown }) {
  return (
    <div>
      <h3 className="text-sm font-medium text-neutral-300 mb-1">{label}</h3>
      <pre className="text-xs bg-black/40 p-3 rounded overflow-auto max-h-64 border border-neutral-800">
        {data === undefined
          ? "(not loaded)"
          : JSON.stringify(
              data,
              (_, v) => (typeof v === "bigint" ? v.toString() : v),
              2
            )}
      </pre>
    </div>
  );
}

export function ReadDashboard() {
  const { connection } = useConnection();
  const tokenPid = useMemo(() => owtTokenProgramId(), []);
  const vestPid = useMemo(() => owtVestingProgramId(), []);
  const pdas = useMemo(() => {
    const o = deriveOwtPdas(tokenPid);
    const v = deriveVestingPdas(vestPid, o.mintPda);
    return { ...o, ...v };
  }, [tokenPid, vestPid]);

  const [nonceInput, setNonceInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [config, setConfig] = useState<unknown>(null);
  const [supplyCap, setSupplyCap] = useState<unknown>(null);
  const [vesting, setVesting] = useState<unknown>(null);
  const [allocation, setAllocation] = useState<unknown>(null);
  const [vaultAmount, setVaultAmount] = useState<string | null>(null);
  const [mintDataLen, setMintDataLen] = useState<number | null>(null);
  const [allocPdaHint, setAllocPdaHint] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    setAllocation(null);
    setAllocPdaHint("");
    try {
      const { owtToken, owtVesting } = await createOwtPrograms(connection, null);
      const tokAcc = idlAccounts(owtToken);
      const vestAcc = idlAccounts(owtVesting);
      const mintInfo = await connection.getAccountInfo(pdas.mintPda, "confirmed");
      setMintDataLen(mintInfo?.data.length ?? null);

      try {
        setConfig(await tokAcc.owtMintConfig.fetch(pdas.configPda));
      } catch {
        setConfig("(missing — initialize owt_token first)");
      }
      try {
        setSupplyCap(await tokAcc.supplyCapAccount.fetch(pdas.supplyCapPda));
      } catch {
        setSupplyCap("(missing)");
      }
      try {
        const vs = (await vestAcc.vestingState.fetch(
          pdas.vestingStatePda
        )) as { allocationNonce?: { toString: () => string } };
        setVesting(vs);
        const acc = await getAccount(
          connection,
          pdas.vaultAta,
          "confirmed",
          TOKEN_2022_PROGRAM_ID
        );
        setVaultAmount(acc.amount.toString());

        let nonce: bigint | null = null;
        const rawNonce = vs.allocationNonce;
        if (rawNonce != null) {
          nonce = BigInt(rawNonce.toString());
        }
        const trimmed = nonceInput.trim();
        if (trimmed && nonce !== null) {
          let n: bigint;
          if (trimmed.toLowerCase() === "latest") {
            n = nonce > 0n ? nonce - 1n : 0n;
          } else {
            n = BigInt(trimmed);
          }
          const allocPk = deriveAllocationPda(vestPid, pdas.vestingStatePda, n);
          setAllocPdaHint(allocPk.toBase58());
          try {
            setAllocation(await vestAcc.allocation.fetch(allocPk));
          } catch {
            setAllocation(`(no allocation account for nonce ${n})`);
          }
        }
      } catch {
        setVesting("(missing — initialize owt_vesting first)");
        setVaultAmount(null);
      }
    } catch (e) {
      setErr(formatSimulationError(e));
    } finally {
      setLoading(false);
    }
  }, [connection, pdas, nonceInput, vestPid]);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Read dashboard</h1>
        <p className="text-sm text-neutral-400 mt-1">
          No signing. Fetches are debounced (~{DEBOUNCE_MS}ms) after you change the nonce field.
        </p>
      </div>
      <section className="rounded-lg border border-neutral-800 p-4 space-y-2 text-sm">
        <h2 className="font-medium">Derived PDAs / vault</h2>
        <ul className="text-xs space-y-1 font-mono break-all text-neutral-300">
          <li>mint: {pdas.mintPda.toBase58()}</li>
          <li>config: {pdas.configPda.toBase58()}</li>
          <li>supply_cap: {pdas.supplyCapPda.toBase58()}</li>
          <li>vesting_state: {pdas.vestingStatePda.toBase58()}</li>
          <li>vault ATA: {pdas.vaultAta.toBase58()}</li>
        </ul>
        <div className="pt-2 flex flex-wrap gap-2 items-center">
          <label className="text-neutral-400 text-xs">
            Allocation nonce (empty = skip) or{" "}
            <button
              type="button"
              className="text-sky-400 underline"
              onClick={() => setNonceInput("latest")}
            >
              latest
            </button>
          </label>
          <input
            className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 text-xs w-44"
            value={nonceInput}
            onChange={(e) => setNonceInput(e.target.value)}
            placeholder="e.g. 0 or latest"
          />
          <button
            type="button"
            className="text-xs px-2 py-1 rounded bg-neutral-800 hover:bg-neutral-700"
            onClick={() => void load()}
          >
            Refresh now
          </button>
        </div>
        {allocPdaHint ? (
          <p className="text-xs">
            Allocation PDA:{" "}
            <a className="text-sky-400 hover:underline" href={explorerAddress(allocPdaHint)} target="_blank" rel="noreferrer">
              {allocPdaHint}
            </a>
          </p>
        ) : null}
      </section>
      {err ? (
        <p className="text-sm text-red-400 whitespace-pre-wrap">{err}</p>
      ) : null}
      {loading ? <p className="text-xs text-neutral-500">Loading…</p> : null}
      <div className="grid gap-4 md:grid-cols-2">
        <JsonBlock label="OwtMintConfig" data={config} />
        <JsonBlock label="SupplyCapAccount" data={supplyCap} />
        <JsonBlock label="VestingState" data={vesting} />
        <div>
          <h3 className="text-sm font-medium text-neutral-300 mb-1">Vault balance (Token-2022)</h3>
          <p className="text-sm font-mono">{vaultAmount ?? "—"}</p>
          <p className="text-xs text-neutral-500 mt-1">Mint account data length: {mintDataLen ?? "—"}</p>
        </div>
        <div className="md:col-span-2">
          <JsonBlock label="Allocation (by nonce)" data={allocation} />
        </div>
      </div>
      <p className="text-sm">
        <Link href="/" className="text-sky-400 hover:underline">
          ← Home
        </Link>
      </p>
    </div>
  );
}
