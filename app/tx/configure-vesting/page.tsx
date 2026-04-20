"use client";

import { useMemo } from "react";
import { TxRunner } from "@/components/TxRunner";
import { owtTokenProgramId, owtVestingProgramId } from "@/lib/solana/constants";
import { deriveOwtPdas, deriveVestingPdas } from "@/lib/solana/pdas";

export default function TxConfigureVestingPage() {
  const tokPid = useMemo(() => owtTokenProgramId(), []);
  const vestPid = useMemo(() => owtVestingProgramId(), []);
  const { mintPda, configPda } = useMemo(() => deriveOwtPdas(tokPid), [tokPid]);
  const { vaultAta } = useMemo(() => deriveVestingPdas(vestPid, mintPda), [vestPid, mintPda]);

  return (
    <TxRunner
      title="owt_token::configure_vesting"
      signerNote="Signer: squads_multisig_pda (must match config on-chain). Wires vesting program + vault ATA."
      getBuilder={({ owtToken, provider }) =>
        owtToken.methods.configureVesting(vestPid, vaultAta).accounts({
          squadsAuthority: provider.wallet.publicKey,
          config: configPda,
          mint: mintPda,
        })
      }
    />
  );
}
