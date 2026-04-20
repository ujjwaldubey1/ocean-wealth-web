"use client";

import { useMemo } from "react";
import { SystemProgram } from "@solana/web3.js";
import { TxRunner } from "@/components/TxRunner";
import { owtStakingProgramId } from "@/lib/solana/constants";
import { deriveStakingGlobalPda } from "@/lib/solana/pdas";

export default function TxStakingInitPage() {
  const pid = useMemo(() => owtStakingProgramId(), []);
  const globalState = useMemo(() => deriveStakingGlobalPda(pid), [pid]);

  return (
    <TxRunner
      title="owt_staking::initialize"
      signerNote="Signer: admin (payer). Creates `GlobalState` at `staking_global` PDA."
      getBuilder={({ owtStaking, provider }) =>
        owtStaking.methods.initialize().accounts({
          globalState,
          admin: provider.wallet.publicKey,
          systemProgram: SystemProgram.programId,
        })
      }
    />
  );
}
