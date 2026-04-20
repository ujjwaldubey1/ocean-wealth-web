"use client";

import { useEffect, useMemo, useState } from "react";
import { PublicKey } from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { useWallet } from "@solana/wallet-adapter-react";
import { TxRunner } from "@/components/TxRunner";
import { owtTokenProgramId, owtVestingProgramId } from "@/lib/solana/constants";
import { deriveOwtPdas, deriveVestingPdas } from "@/lib/solana/pdas";

const LAST_ALLOC_KEY = "owt_last_allocation";

export default function TxClaimOwnersPage() {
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
      title="owt_vesting::claim_owners"
      signerNote="Signer: owner_authority (must equal vesting_state.owner_treasury). Ensure owner treasury ATA exists if first claim."
      extra={
        <label className="grid gap-1 text-sm max-w-xl">
          <span className="text-neutral-500">allocation PDA</span>
          <input
            className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 font-mono text-xs"
            value={allocation}
            onChange={(e) => setAllocation(e.target.value)}
            placeholder="Base58"
          />
        </label>
      }
      getBuilder={({ owtVesting }) => {
        const allocPk = new PublicKey(allocation.trim());
        if (!wallet.publicKey) {
          throw new Error("Connect wallet (must be owner treasury).");
        }
        const ownerTreasury = wallet.publicKey;
        const ownerTreasuryAta = getAssociatedTokenAddressSync(
          pdas.mintPda,
          ownerTreasury,
          false,
          TOKEN_2022_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        );
        return owtVesting.methods
          .claimOwners()
          .accounts({
            vestingState: pdas.vestingStatePda,
            allocation: allocPk,
            vault: pdas.vaultAta,
            ownerTreasuryAta,
            owtMint: pdas.mintPda,
            ownerAuthority: ownerTreasury,
            tokenProgram: TOKEN_2022_PROGRAM_ID,
          });
      }}
    />
  );
}
