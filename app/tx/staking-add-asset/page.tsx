"use client";

import { useMemo, useState } from "react";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import BN from "bn.js";
import { TxRunner } from "@/components/TxRunner";
import { owtStakingProgramId } from "@/lib/solana/constants";
import { deriveStakingAssetPda, deriveStakingGlobalPda } from "@/lib/solana/pdas";

export default function TxStakingAddAssetPage() {
  const pid = useMemo(() => owtStakingProgramId(), []);
  const globalState = useMemo(() => deriveStakingGlobalPda(pid), [pid]);
  const [assetId, setAssetId] = useState("0");
  const [stakeMint, setStakeMint] = useState("");
  const [rewardMint, setRewardMint] = useState("");

  return (
    <TxRunner
      title="owt_staking::add_asset"
      signerNote="Signer: admin (must match `global_state.admin`). Creates `Asset` + vault ATAs (Token-2022)."
      extra={
        <div className="grid gap-2 text-sm max-w-xl">
          <label className="grid gap-1">
            <span className="text-neutral-500">asset_id (u64)</span>
            <input
              className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 font-mono text-xs"
              value={assetId}
              onChange={(e) => setAssetId(e.target.value)}
            />
          </label>
          <label className="grid gap-1">
            <span className="text-neutral-500">stake mint (Token-2022)</span>
            <input
              className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 font-mono text-xs"
              value={stakeMint}
              onChange={(e) => setStakeMint(e.target.value)}
              placeholder="Base58 pubkey"
            />
          </label>
          <label className="grid gap-1">
            <span className="text-neutral-500">reward mint (Token-2022)</span>
            <input
              className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 font-mono text-xs"
              value={rewardMint}
              onChange={(e) => setRewardMint(e.target.value)}
              placeholder="Base58 pubkey"
            />
          </label>
        </div>
      }
      getBuilder={({ owtStaking, provider }) => {
        const stakePk = new PublicKey(stakeMint.trim());
        const rewardPk = new PublicKey(rewardMint.trim());
        const assetIdBn = new BN(assetId.trim(), 10);
        const assetPda = deriveStakingAssetPda(pid, assetIdBn);
        const stakeVault = getAssociatedTokenAddressSync(
          stakePk,
          assetPda,
          true,
          TOKEN_2022_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        );
        const rewardVault = getAssociatedTokenAddressSync(
          rewardPk,
          assetPda,
          true,
          TOKEN_2022_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        );
        return owtStaking.methods
          .addAsset(assetIdBn, stakePk, rewardPk)
          .accounts({
            globalState,
            admin: provider.wallet.publicKey,
            asset: assetPda,
            stakeVault,
            rewardVault,
            stakeMintAccount: stakePk,
            rewardMintAccount: rewardPk,
            tokenProgram: TOKEN_2022_PROGRAM_ID,
            associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
            systemProgram: SystemProgram.programId,
          });
      }}
    />
  );
}
