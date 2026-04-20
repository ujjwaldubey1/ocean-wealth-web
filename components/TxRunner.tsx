"use client";

import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import type { ConfirmOptions } from "@solana/web3.js";
import { useCallback, useState } from "react";
import { createOwtPrograms, type OwtProgramBundle } from "@/lib/anchor/programs";
import { formatSimulationError } from "@/lib/solana/errors";
import { explorerTx } from "@/lib/solana/constants";

export type AnchorIxBuilder = {
  simulate: () => Promise<unknown>;
  rpc: (opts?: ConfirmOptions) => Promise<string>;
};

type Builder = (p: OwtProgramBundle) => AnchorIxBuilder;

export function TxRunner({
  title,
  signerNote,
  getBuilder,
  extra,
  afterSend,
}: {
  title: string;
  signerNote: string;
  getBuilder: Builder;
  extra?: React.ReactNode;
  afterSend?: (ctx: { signature: string }) => void;
}) {
  const { connection } = useConnection();
  const wallet = useWallet();
  const [log, setLog] = useState("");
  const [busy, setBusy] = useState(false);
  const canSign = Boolean(
    wallet.publicKey && wallet.signTransaction && wallet.signAllTransactions
  );

  const runSim = useCallback(async () => {
    setBusy(true);
    setLog("");
    try {
      if (!wallet.publicKey) {
        throw new Error("Connect a wallet first.");
      }
      const progs = await createOwtPrograms(connection, wallet);
      const builder = getBuilder(progs) as {
        simulate: () => Promise<unknown>;
      };
      const r = await builder.simulate();
      setLog(
        typeof r === "string"
          ? r
          : JSON.stringify(
              r,
              (_, v) => (typeof v === "bigint" ? v.toString() : v),
              2
            )
      );
    } catch (e) {
      setLog(formatSimulationError(e));
    } finally {
      setBusy(false);
    }
  }, [connection, wallet, getBuilder]);

  const runSend = useCallback(async () => {
    setBusy(true);
    setLog("");
    try {
      if (!wallet.publicKey) {
        throw new Error("Connect a wallet first.");
      }
      const progs = await createOwtPrograms(connection, wallet);
      const builder = getBuilder(progs) as {
        rpc: (o?: ConfirmOptions) => Promise<string>;
      };
      const sig = await builder.rpc({ commitment: "confirmed" });
      afterSend?.({ signature: sig });
      setLog(`Confirmed.\nSignature: ${sig}\n${explorerTx(sig)}`);
    } catch (e) {
      setLog(formatSimulationError(e));
    } finally {
      setBusy(false);
    }
  }, [connection, wallet, getBuilder, afterSend]);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="text-sm text-neutral-400">{signerNote}</p>
      {!canSign ? (
        <p className="text-sm text-amber-200/90">
          Connect a wallet that can sign transactions before simulating or sending.
        </p>
      ) : null}
      {extra}
      <div className="flex gap-2 flex-wrap">
        <button
          type="button"
          disabled={busy || !canSign}
          onClick={runSim}
          className="px-4 py-2 rounded bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 text-sm"
        >
          Simulate
        </button>
        <button
          type="button"
          disabled={busy || !canSign}
          onClick={runSend}
          className="px-4 py-2 rounded bg-sky-800 hover:bg-sky-700 disabled:opacity-50 text-sm"
        >
          Send
        </button>
      </div>
      {log ? (
        <pre className="text-xs bg-black/40 p-3 rounded overflow-auto max-h-[28rem] whitespace-pre-wrap border border-neutral-800">
          {log}
        </pre>
      ) : null}
    </div>
  );
}
