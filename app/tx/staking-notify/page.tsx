"use client";

import { useMemo, useState } from "react";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import BN from "bn.js";
import { TxRunner } from "@/components/TxRunner";
import { owtStakingProgramId } from "@/lib/solana/constants";
import { deriveStakingAssetPda, deriveStakingGlobalPda } from "@/lib/solana/pdas";
import { useStakingAsset } from "@/hooks/useStakingAsset";

export default function TxStakingNotifyPage() {
  const pid = useMemo(() => owtStakingProgramId(), []);
  const globalState = useMemo(() => deriveStakingGlobalPda(pid), [pid]);
  const [assetId, setAssetId] = useState("0");
  const [amount, setAmount] = useState("1000000");
  const { asset, err: assetErr, loading: assetLoading } = useStakingAsset(assetId);

  return (
    <TxRunner
      title="owt_staking::notify_rewards"
      signerNote="Signer: admin. Transfers reward tokens from your reward ATA into the pool vault and bumps `reward_per_share_stored`."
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
          ) : asset ? (
            <p className="text-xs text-neutral-400 font-mono break-all">
              reward_mint: {asset.rewardMint.toBase58()}
            </p>
          ) : null}
        </div>
      }
      getBuilder={({ owtStaking, provider }) => {
        if (!asset) {
          throw new Error("Fetch asset first (check asset_id) or fix RPC.");
        }
        const assetPda = deriveStakingAssetPda(pid, new BN(assetId.trim(), 10));
        const rewardVault = getAssociatedTokenAddressSync(
          asset.rewardMint,
          assetPda,
          true,
          TOKEN_2022_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        );
        const adminRewardToken = getAssociatedTokenAddressSync(
          asset.rewardMint,
          provider.wallet.publicKey,
          false,
          TOKEN_2022_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        );
        return owtStaking.methods
          .notifyRewards(new BN(amount.trim(), 10))
          .accounts({
            globalState,
            admin: provider.wallet.publicKey,
            asset: assetPda,
            rewardMint: asset.rewardMint,
            rewardVault,
            adminRewardToken,
            tokenProgram: TOKEN_2022_PROGRAM_ID,
          });
      }}
    />
  );
}
