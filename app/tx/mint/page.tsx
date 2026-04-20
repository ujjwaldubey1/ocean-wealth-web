"use client";

import { BN } from "@coral-xyz/anchor";
import { useMemo, useState } from "react";
import { SystemProgram } from "@solana/web3.js";
import { TxRunner } from "@/components/TxRunner";
import { TOKEN_2022_PROGRAM_ID, owtTokenProgramId, owtVestingProgramId } from "@/lib/solana/constants";
import {
  deriveAllocationPda,
  deriveOwtPdas,
  deriveVestingPdas,
} from "@/lib/solana/pdas";

const LAST_ALLOC_KEY = "owt_last_allocation";

export default function TxMintPage() {
  const tokPid = useMemo(() => owtTokenProgramId(), []);
  const vestPid = useMemo(() => owtVestingProgramId(), []);
  const pdas = useMemo(() => {
    const o = deriveOwtPdas(tokPid);
    const v = deriveVestingPdas(vestPid, o.mintPda);
    return { ...o, ...v };
  }, [tokPid, vestPid]);
  const [amount, setAmount] = useState("1000");
  const [nonce, setNonce] = useState("");

  return (
    <TxRunner
      title="owt_token::mint_tokens"
      signerNote="Signer: caller (Squads multisig member or SC2 when configured). Mints into the vesting vault and registers an allocation for the given nonce (usually current vesting allocationNonce)."
      afterSend={() => {
        try {
          const n = BigInt(nonce.trim());
          const alloc = deriveAllocationPda(vestPid, pdas.vestingStatePda, Number(n));
          if (typeof window !== "undefined") {
            window.sessionStorage.setItem(LAST_ALLOC_KEY, alloc.toBase58());
          }
        } catch {
          /* ignore */
        }
      }}
      extra={
        <div className="grid gap-2 text-sm max-w-xl">
          <label className="grid gap-1">
            <span className="text-neutral-500">Amount (u128 string)</span>
            <input
              className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 font-mono text-xs"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          <label className="grid gap-1">
            <span className="text-neutral-500">Allocation nonce (must match vesting_state.allocationNonce before mint)</span>
            <input
              className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 font-mono text-xs"
              value={nonce}
              onChange={(e) => setNonce(e.target.value)}
              placeholder="e.g. 0"
            />
          </label>
        </div>
      }
      getBuilder={({ owtToken, provider }) => {
        const n = Number(nonce.trim());
        if (!Number.isFinite(n) || n < 0) {
          throw new Error("Enter a valid allocation nonce (integer ≥ 0).");
        }
        const allocationPda = deriveAllocationPda(vestPid, pdas.vestingStatePda, n);
        return owtToken.methods
          .mintTokens(new BN(amount))
          .accounts({
            caller: provider.wallet.publicKey,
            config: pdas.configPda,
            supplyCap: pdas.supplyCapPda,
            mint: pdas.mintPda,
            mintAuthority: pdas.mintAuthorityPda,
            destinationAta: pdas.vaultAta,
            vestingState: pdas.vestingStatePda,
            allocation: allocationPda,
            vestingProgram: vestPid,
            tokenProgram: TOKEN_2022_PROGRAM_ID,
            systemProgram: SystemProgram.programId,
          });
      }}
    />
  );
}
