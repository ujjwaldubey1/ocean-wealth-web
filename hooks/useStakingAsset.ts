"use client";

import { AnchorProvider, Program, type Idl } from "@coral-xyz/anchor";
import { useConnection } from "@solana/wallet-adapter-react";
import {
  Keypair,
  PublicKey,
  type Transaction,
  type VersionedTransaction,
} from "@solana/web3.js";
import BN from "bn.js";
import { useEffect, useMemo, useState } from "react";
import { owtStakingProgramId } from "@/lib/solana/constants";
import { deriveStakingAssetPda } from "@/lib/solana/pdas";

export type StakingAssetAccount = {
  assetId: BN;
  stakeMint: PublicKey;
  rewardMint: PublicKey;
  totalStaked: BN;
  rewardPerShareStored: BN;
  pendingRewards: BN;
  bump: number;
};

async function loadStakingIdl(): Promise<Idl> {
  const res = await fetch("/idl/owt_staking.json");
  if (!res.ok) {
    throw new Error(`Failed to load staking IDL (${res.status})`);
  }
  return (await res.json()) as Idl;
}

function idlForProgram(idl: Idl, programId: PublicKey): Idl {
  return { ...idl, address: programId.toBase58() } as Idl;
}

/** Read-only fetch of on-chain `Asset` for building staking transactions. */
export function useStakingAsset(assetIdStr: string) {
  const { connection } = useConnection();
  const programId = useMemo(() => owtStakingProgramId(), []);
  const assetIdBn = useMemo(() => {
    const t = assetIdStr.trim();
    if (!t) return null;
    try {
      return new BN(t, 10);
    } catch {
      return null;
    }
  }, [assetIdStr]);

  const assetPda = useMemo(() => {
    if (!assetIdBn) return null;
    return deriveStakingAssetPda(programId, assetIdBn);
  }, [programId, assetIdBn]);

  const [asset, setAsset] = useState<StakingAssetAccount | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!assetPda || !assetIdBn) {
      setAsset(null);
      setErr("");
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setErr("");
      try {
        const idl = await loadStakingIdl();
        const kp = Keypair.generate();
        const w = {
          publicKey: kp.publicKey,
          signTransaction: async (tx: Transaction | VersionedTransaction) => tx,
          signAllTransactions: async (txs: (Transaction | VersionedTransaction)[]) =>
            txs,
        };
        const provider = new AnchorProvider(
          connection,
          w as never,
          { commitment: "confirmed", preflightCommitment: "confirmed" }
        );
        const program = new Program(idlForProgram(idl, programId), provider);
        const accNs = program.account as unknown as {
          asset: { fetch: (pk: PublicKey) => Promise<Record<string, unknown>> };
        };
        const raw = await accNs.asset.fetch(assetPda);
        if (cancelled) return;
        setAsset({
          assetId: raw.assetId as BN,
          stakeMint: raw.stakeMint as PublicKey,
          rewardMint: raw.rewardMint as PublicKey,
          totalStaked: raw.totalStaked as BN,
          rewardPerShareStored: raw.rewardPerShareStored as BN,
          pendingRewards: raw.pendingRewards as BN,
          bump: raw.bump as number,
        });
      } catch (e) {
        if (!cancelled) {
          setAsset(null);
          setErr(e instanceof Error ? e.message : String(e));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [connection, programId, assetPda, assetIdBn]);

  return { programId, assetPda, assetIdBn, asset, loading, err };
}
