"use client";

import { BN } from "@coral-xyz/anchor";
import { useMemo, useState } from "react";
import { PublicKey } from "@solana/web3.js";
import { TxRunner } from "@/components/TxRunner";
import { TOKEN_2022_PROGRAM_ID, owtTokenProgramId } from "@/lib/solana/constants";
import { deriveOwtPdas } from "@/lib/solana/pdas";

export default function TxBurnPage() {
  const tokPid = useMemo(() => owtTokenProgramId(), []);
  const { mintPda, configPda, supplyCapPda } = useMemo(() => deriveOwtPdas(tokPid), [tokPid]);
  const [amount, setAmount] = useState("20");
  const [sourceAta, setSourceAta] = useState("");

  return (
    <TxRunner
      title="owt_token::burn_tokens"
      signerNote="Signer: authority (Squads or SC4 per on-chain rules). Burns from the chosen source Token-2022 ATA."
      extra={
        <div className="grid gap-2 text-sm max-w-xl">
          <label className="grid gap-1">
            <span className="text-neutral-500">Amount</span>
            <input
              className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 font-mono text-xs"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          <label className="grid gap-1">
            <span className="text-neutral-500">source_ata (Token-2022)</span>
            <input
              className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 font-mono text-xs"
              value={sourceAta}
              onChange={(e) => setSourceAta(e.target.value)}
              placeholder="Base58 ATA"
            />
          </label>
        </div>
      }
      getBuilder={({ owtToken, provider }) => {
        const ata = new PublicKey(sourceAta.trim());
        return owtToken.methods
          .burnTokens(new BN(amount))
          .accounts({
            authority: provider.wallet.publicKey,
            config: configPda,
            supplyCap: supplyCapPda,
            mint: mintPda,
            sourceAta: ata,
            tokenProgram: TOKEN_2022_PROGRAM_ID,
          });
      }}
    />
  );
}
