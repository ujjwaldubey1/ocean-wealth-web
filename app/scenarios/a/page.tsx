"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import { createOwtPrograms } from "@/lib/anchor/programs";
import { idlAccounts } from "@/lib/solana/accounts";
import {
  deriveAllocationPda,
  deriveOwtPdas,
  deriveVestingPdas,
} from "@/lib/solana/pdas";
import { owtTokenProgramId, owtVestingProgramId } from "@/lib/solana/constants";

const LAST_ALLOC_KEY = "owt_last_allocation";

type Step = {
  id: string;
  label: string;
  href: string;
  note: string;
};

const STEPS: Step[] = [
  {
    id: "init-token",
    label: "Initialize OWT (if needed)",
    href: "/tx/initialize",
    note: "Skip if mint PDA already exists on-chain.",
  },
  {
    id: "init-vesting",
    label: "Initialize vesting",
    href: "/tx/vesting-init",
    note: "Skip if vesting_state already exists.",
  },
  {
    id: "configure",
    label: "Configure vesting on token",
    href: "/tx/configure-vesting",
    note: "Squads signer must match config.",
  },
  {
    id: "mint",
    label: "Mint (e.g. 1000) → allocation",
    href: "/tx/mint",
    note: "Use nonce = current allocationNonce. Last allocation PDA is stored in session after send.",
  },
  {
    id: "claim-team",
    label: "Claim team tranche",
    href: "/tx/claim-team",
    note: "Wallet must be team treasury; allocation field can load from session.",
  },
  {
    id: "claim-owners",
    label: "Claim owners tranche",
    href: "/tx/claim-owners",
    note: "Wallet must be owner treasury.",
  },
  {
    id: "burn",
    label: "Burn from an ATA",
    href: "/tx/burn",
    note: "Example: burn 20 from owner treasury ATA.",
  },
  {
    id: "transfer-auth",
    label: "Transfer mint authority (SC2 gate)",
    href: "/tx/transfer-mint-authority",
    note: "No-op on-chain if sc2_authority_set already true.",
  },
  {
    id: "usage",
    label: "Init usage rights mint",
    href: "/tx/usage-mint",
    note: "Load sc5 from config; scan asset_id like tests.",
  },
];

export default function ScenarioAPage() {
  const { connection } = useConnection();
  const tokPid = useMemo(() => owtTokenProgramId(), []);
  const vestPid = useMemo(() => owtVestingProgramId(), []);
  const pdas = useMemo(() => {
    const o = deriveOwtPdas(tokPid);
    const v = deriveVestingPdas(vestPid, o.mintPda);
    return { ...o, ...v };
  }, [tokPid, vestPid]);

  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [lastAlloc, setLastAlloc] = useState("");
  const [mintNonce, setMintNonce] = useState("");
  const [hints, setHints] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const s = window.sessionStorage.getItem(LAST_ALLOC_KEY);
    if (s) setLastAlloc(s);
  }, []);

  const refreshHints = useCallback(async () => {
    try {
      const { owtToken, owtVesting } = await createOwtPrograms(connection, null);
      const tokA = idlAccounts(owtToken);
      const vestA = idlAccounts(owtVesting);
      const lines: string[] = [];
      const mintInfo = await connection.getAccountInfo(pdas.mintPda, "confirmed");
      lines.push(mintInfo ? "mint PDA: exists" : "mint PDA: missing (run initialize)");
      try {
        const vs = (await vestA.vestingState.fetch(pdas.vestingStatePda)) as {
          allocationNonce: { toString: () => string };
        };
        const n = vs.allocationNonce.toString();
        lines.push(`vesting_state.allocationNonce: ${n}`);
        setMintNonce(n);
        const nonceNum = Number(n);
        if (Number.isFinite(nonceNum) && nonceNum > 0) {
          const prev = deriveAllocationPda(vestPid, pdas.vestingStatePda, nonceNum - 1);
          lines.push(`latest allocation PDA (nonce ${nonceNum - 1}): ${prev.toBase58()}`);
        }
      } catch {
        lines.push("vesting_state: missing");
      }
      try {
        const cfg = await tokA.owtMintConfig.fetch(pdas.configPda);
        const c = cfg as { vestingConfigured?: boolean; sc2AuthoritySet?: boolean };
        lines.push(`vesting_configured: ${String(c.vestingConfigured)}`);
        lines.push(`sc2_authority_set: ${String(c.sc2AuthoritySet)}`);
      } catch {
        lines.push("config: missing");
      }
      setHints(lines.join("\n"));
    } catch (e) {
      setHints(String(e));
    }
  }, [connection, pdas, vestPid]);

  useEffect(() => {
    const t = setTimeout(() => void refreshHints(), 400);
    return () => clearTimeout(t);
  }, [refreshHints]);

  const toggle = (id: string) => {
    setChecks((c) => ({ ...c, [id]: !c[id] }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Scenario A (checklist)</h1>
        <p className="text-sm text-neutral-400 mt-1 max-w-2xl">
          Chains the same flows as the Anchor test suite. Check boxes as you go; session{" "}
          <code className="text-xs bg-black/30 px-1 rounded">{LAST_ALLOC_KEY}</code> is set from the
          mint page after a successful send so claim steps can reuse the allocation PDA.
        </p>
      </div>

      <section className="rounded-lg border border-neutral-800 p-4 space-y-2 text-sm">
        <h2 className="font-medium text-neutral-200">Session / PDAs</h2>
        <label className="grid gap-1 max-w-xl">
          <span className="text-neutral-500 text-xs">Last allocation PDA (edit or paste)</span>
          <input
            className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 font-mono text-xs"
            value={lastAlloc}
            onChange={(e) => {
              setLastAlloc(e.target.value);
              if (typeof window !== "undefined") {
                window.sessionStorage.setItem(LAST_ALLOC_KEY, e.target.value.trim());
              }
            }}
          />
        </label>
        <p className="text-xs text-neutral-500">
          Suggested mint nonce (from chain):{" "}
          <code className="bg-black/30 px-1 rounded">{mintNonce || "—"}</code>
        </p>
        <button
          type="button"
          className="text-xs px-2 py-1 rounded bg-neutral-800 hover:bg-neutral-700"
          onClick={() => void refreshHints()}
        >
          Refresh chain hints
        </button>
        {hints ? (
          <pre className="text-xs bg-black/30 p-2 rounded whitespace-pre-wrap border border-neutral-800">
            {hints}
          </pre>
        ) : null}
      </section>

      <ol className="space-y-4 list-decimal list-inside text-sm">
        {STEPS.map((s) => (
          <li key={s.id} className="pl-1">
            <div className="inline-flex items-start gap-2 align-top">
              <input
                type="checkbox"
                checked={!!checks[s.id]}
                onChange={() => toggle(s.id)}
                className="mt-1"
              />
              <div>
                <Link href={s.href} className="text-sky-400 hover:underline font-medium">
                  {s.label}
                </Link>
                <p className="text-neutral-500 text-xs mt-0.5">{s.note}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>

      <p className="text-sm">
        <Link href="/read" className="text-sky-400 hover:underline">
          Open read dashboard
        </Link>{" "}
        ·{" "}
        <Link href="/" className="text-sky-400 hover:underline">
          Home
        </Link>
      </p>
    </div>
  );
}
