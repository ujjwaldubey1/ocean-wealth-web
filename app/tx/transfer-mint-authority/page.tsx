"use client";

import { useMemo } from "react";
import { TxRunner } from "@/components/TxRunner";
import { TOKEN_2022_PROGRAM_ID, owtTokenProgramId } from "@/lib/solana/constants";
import { deriveOwtPdas } from "@/lib/solana/pdas";

export default function TxTransferMintAuthorityPage() {
  const tokPid = useMemo(() => owtTokenProgramId(), []);
  const { mintPda, configPda, mintAuthorityPda } = useMemo(
    () => deriveOwtPdas(tokPid),
    [tokPid]
  );

  return (
    <TxRunner
      title="owt_token::transfer_mint_authority"
      signerNote="Signer: squads_authority. Records SC2 as an allowed caller for mint_tokens (does not change SPL mint authority PDA). Skips on-chain if already set."
      getBuilder={({ owtToken, provider }) =>
        owtToken.methods.transferMintAuthority().accounts({
          squadsAuthority: provider.wallet.publicKey,
          config: configPda,
          mint: mintPda,
          mintAuthority: mintAuthorityPda,
          tokenProgram: TOKEN_2022_PROGRAM_ID,
        })
      }
    />
  );
}
