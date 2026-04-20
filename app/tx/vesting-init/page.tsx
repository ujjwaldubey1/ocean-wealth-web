"use client";

import { useMemo, useState } from "react";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import { TxRunner } from "@/components/TxRunner";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  owtTokenProgramId,
  owtVestingProgramId,
} from "@/lib/solana/constants";
import { deriveOwtPdas, deriveVestingPdas } from "@/lib/solana/pdas";

export default function TxVestingInitPage() {
  const tokPid = useMemo(() => owtTokenProgramId(), []);
  const vestPid = useMemo(() => owtVestingProgramId(), []);
  const { mintPda } = useMemo(() => deriveOwtPdas(tokPid), [tokPid]);
  const v = useMemo(() => deriveVestingPdas(vestPid, mintPda), [vestPid, mintPda]);
  const [team, setTeam] = useState("");
  const [owner, setOwner] = useState("");

  return (
    <TxRunner
      title="owt_vesting::initialize"
      signerNote="Signer: payer. Requires OWT mint PDA to exist (run owt_token initialize first)."
      extra={
        <div className="grid gap-2 text-sm max-w-xl">
          <label className="grid gap-1">
            <span className="text-neutral-500">team_treasury</span>
            <input
              className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 font-mono text-xs"
              value={team}
              onChange={(e) => setTeam(e.target.value)}
              placeholder="Base58 pubkey"
            />
          </label>
          <label className="grid gap-1">
            <span className="text-neutral-500">owner_treasury</span>
            <input
              className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 font-mono text-xs"
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              placeholder="Base58 pubkey"
            />
          </label>
        </div>
      }
      getBuilder={({ owtVesting, provider }) => {
        const pk = (s: string, label: string) => {
          try {
            return new PublicKey(s.trim());
          } catch {
            throw new Error(`Invalid pubkey: ${label}`);
          }
        };
        return owtVesting.methods
          .initialize(tokPid, pk(team, "team"), pk(owner, "owner"))
          .accounts({
            payer: provider.wallet.publicKey,
            vestingState: v.vestingStatePda,
            owtMint: mintPda,
            vault: v.vaultAta,
            tokenProgram: TOKEN_2022_PROGRAM_ID,
            associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
            systemProgram: SystemProgram.programId,
          });
      }}
    />
  );
}
