"use client";

import { useMemo, useState } from "react";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import { TxRunner } from "@/components/TxRunner";
import { TOKEN_2022_PROGRAM_ID, owtTokenProgramId } from "@/lib/solana/constants";
import { deriveOwtPdas } from "@/lib/solana/pdas";

export default function TxInitializePage() {
  const pid = useMemo(() => owtTokenProgramId(), []);
  const pdas = useMemo(() => deriveOwtPdas(pid), [pid]);
  const [squads, setSquads] = useState("");
  const [sc2, setSc2] = useState("");
  const [sc4, setSc4] = useState("");
  const [sc5, setSc5] = useState("");

  return (
    <TxRunner
      title="owt_token::initialize"
      signerNote="Signer: payer (creates mint + config). Typically an admin wallet with SOL for rent."
      extra={
        <div className="grid gap-2 text-sm max-w-xl">
          <label className="grid gap-1">
            <span className="text-neutral-500">squads_multisig_pda</span>
            <input
              className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 font-mono text-xs"
              value={squads}
              onChange={(e) => setSquads(e.target.value)}
              placeholder="Base58 pubkey"
            />
          </label>
          <label className="grid gap-1">
            <span className="text-neutral-500">sc2_program_id</span>
            <input
              className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 font-mono text-xs"
              value={sc2}
              onChange={(e) => setSc2(e.target.value)}
              placeholder="Base58 pubkey"
            />
          </label>
          <label className="grid gap-1">
            <span className="text-neutral-500">sc4_program_id</span>
            <input
              className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 font-mono text-xs"
              value={sc4}
              onChange={(e) => setSc4(e.target.value)}
              placeholder="Base58 pubkey"
            />
          </label>
          <label className="grid gap-1">
            <span className="text-neutral-500">sc5_program_id</span>
            <input
              className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 font-mono text-xs"
              value={sc5}
              onChange={(e) => setSc5(e.target.value)}
              placeholder="Base58 pubkey"
            />
          </label>
        </div>
      }
      getBuilder={({ owtToken, provider }) => {
        const pk = (s: string, label: string) => {
          try {
            return new PublicKey(s.trim());
          } catch {
            throw new Error(`Invalid pubkey: ${label}`);
          }
        };
        return owtToken.methods
          .initialize(
            pk(squads, "squads"),
            pk(sc2, "sc2"),
            pk(sc4, "sc4"),
            pk(sc5, "sc5")
          )
          .accounts({
            payer: provider.wallet.publicKey,
            mint: pdas.mintPda,
            mintAuthority: pdas.mintAuthorityPda,
            config: pdas.configPda,
            supplyCap: pdas.supplyCapPda,
            tokenProgram: TOKEN_2022_PROGRAM_ID,
            systemProgram: SystemProgram.programId,
          });
      }}
    />
  );
}
