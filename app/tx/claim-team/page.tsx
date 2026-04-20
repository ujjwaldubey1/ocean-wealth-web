"use client";

import { useEffect, useMemo, useState } from "react";
import { PublicKey } from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { useWallet } from "@solana/wallet-adapter-react";
import { TxRunner } from "@/components/TxRunner";
import { owtTokenProgramId, owtVestingProgramId } from "@/lib/solana/constants";
import { deriveOwtPdas, deriveVestingPdas } from "@/lib/solana/pdas";

const LAST_ALLOC_KEY = "owt_last_allocation";

export default function TxClaimTeamPage() {
  const wallet = useWallet();
  const tokPid = useMemo(() => owtTokenProgramId(), []);
  const vestPid = useMemo(() => owtVestingProgramId(), []);
  const pdas = useMemo(() => {
    const o = deriveOwtPdas(tokPid);
    const v = deriveVestingPdas(vestPid, o.mintPda);
    return { ...o, ...v };
  }, [tokPid, vestPid]);
  const [allocation, setAllocation] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const s = window.sessionStorage.getItem(LAST_ALLOC_KEY);
    if (s && !allocation) setAllocation(s);
  }, [allocation]);

  return (
    <TxRunner
      title="owt_vesting::claim_team"
      signerNote="Signer: team_owner (must equal vesting_state.team_treasury). Idempotent team treasury ATA create ix is prepended like the integration test."
      extra={
        <label className="grid gap-1 text-sm max-w-xl">
          <span className="text-neutral-500">allocation PDA</span>
          <input
            className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 font-mono text-xs"
            value={allocation}
            onChange={(e) => setAllocation(e.target.value)}
            placeholder="Base58 or set via mint page sessionStorage"
          />
        </label>
      }
      getBuilder={({ owtVesting }) => {
        const allocPk = new PublicKey(allocation.trim());
        if (!wallet.publicKey) {
          throw new Error("Connect wallet (used as payer for ATA ix).");
        }
        const teamTreasury = wallet.publicKey;
        const teamTreasuryAta = getAssociatedTokenAddressSync(
          pdas.mintPda,
          teamTreasury,
          false,
          TOKEN_2022_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        );
        const ataIx = createAssociatedTokenAccountIdempotentInstruction(
          wallet.publicKey,
          teamTreasuryAta,
          teamTreasury,
          pdas.mintPda,
          TOKEN_2022_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        );
        return owtVesting.methods
          .claimTeam()
          .accounts({
            vestingState: pdas.vestingStatePda,
            allocation: allocPk,
            vault: pdas.vaultAta,
            teamTreasuryAta,
            owtMint: pdas.mintPda,
            teamOwner: teamTreasury,
            tokenProgram: TOKEN_2022_PROGRAM_ID,
          })
          .preInstructions([ataIx]);
      }}
    />
  );
}
