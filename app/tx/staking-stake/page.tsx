"use client";

import { useMemo, useState } from "react";
import { SystemProgram } from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import BN from "bn.js";
import { useWallet } from "@solana/wallet-adapter-react";
import { TxRunner } from "@/components/TxRunner";
import { owtStakingProgramId } from "@/lib/solana/constants";
import { deriveStakingAssetPda, deriveStakingUserStakePda } from "@/lib/solana/pdas";
import { useStakingAsset } from "@/hooks/useStakingAsset";

export default function TxStakingStakePage() {
  const wallet = useWallet();
  const pid = useMemo(() => owtStakingProgramId(), []);
  const [assetId, setAssetId] = useState("0");
  const [amount, setAmount] = useState("1000");
  const { asset, err: assetErr, loading: assetLoading } = useStakingAsset(assetId);

  return (
    <TxRunner
      title="owt_staking::stake"
      signerNote="Signer: user. Idempotent create for your stake-mint ATA is prepended (same pattern as claim-team)."
      extra={
        <div className="grid gap-2 text-sm max-w-xl">
          <label className="grid gap-1">
            <span className="text-neutral-500">asset_id</span>
            <input
              className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 font-mono text-xs"
              value={assetId}
              onChange={(e) => setAssetId(e.target.value)}
            />
          </label>
          <label className="grid gap-1">
            <span className="text-neutral-500">amount (raw u64)</span>
            <input
              className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 font-mono text-xs"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          {assetLoading ? (
            <p className="text-xs text-neutral-500">Loading asset…</p>
          ) : assetErr ? (
            <p className="text-xs text-amber-200/90 whitespace-pre-wrap">{assetErr}</p>
          ) : null}
        </div>
      }
      getBuilder={({ owtStaking, provider }) => {
        if (!wallet.publicKey) {
          throw new Error("Connect wallet first.");
        }
        if (!asset) {
          throw new Error("Fetch asset first (check asset_id) or fix RPC.");
        }
        const assetIdBn = new BN(assetId.trim(), 10);
        const assetPda = deriveStakingAssetPda(pid, assetIdBn);
        const userStake = deriveStakingUserStakePda(pid, wallet.publicKey, assetIdBn);
        const stakeVault = getAssociatedTokenAddressSync(
          asset.stakeMint,
          assetPda,
          true,
          TOKEN_2022_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        );
        const userStakeToken = getAssociatedTokenAddressSync(
          asset.stakeMint,
          wallet.publicKey,
          false,
          TOKEN_2022_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        );
        const ataIx = createAssociatedTokenAccountIdempotentInstruction(
          wallet.publicKey,
          userStakeToken,
          wallet.publicKey,
          asset.stakeMint,
          TOKEN_2022_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        );
        return owtStaking.methods
          .stake(new BN(amount.trim(), 10))
          .preInstructions([ataIx])
          .accounts({
            user: provider.wallet.publicKey,
            asset: assetPda,
            userStake,
            stakeMint: asset.stakeMint,
            stakeVault,
            userStakeToken,
            tokenProgram: TOKEN_2022_PROGRAM_ID,
            systemProgram: SystemProgram.programId,
          });
      }}
    />
  );
}
