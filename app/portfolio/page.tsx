"use client";

import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PublicKey } from "@solana/web3.js";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import { fetchToken2022AtaBalance } from "@/lib/solana/balances";
import { deriveOwtPdas, deriveStakingUserStakePda, deriveVestingPdas } from "@/lib/solana/pdas";
import {
  explorerAddress,
  owtStakingProgramId,
  owtTokenProgramId,
  owtVestingProgramId,
  TOKEN_2022_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
} from "@/lib/solana/constants";
import { useStakingAsset } from "@/hooks/useStakingAsset";
import BN from "bn.js";
import { formatSimulationError } from "@/lib/solana/errors";
import { StakingOnchainPrereqNote } from "@/components/StakingOnchainPrereqNote";

const DEBOUNCE_MS = 400;

function fmtRow(
  r: Awaited<ReturnType<typeof fetchToken2022AtaBalance>> | null
) {
  if (!r) return "—";
  const amt = r.amountRaw.toString();
  if (!r.exists) {
    return `${amt} (no ATA — create or receive tokens first)`;
  }
  return amt;
}

export default function PortfolioPage() {
  const { connection } = useConnection();
  const wallet = useWallet();
  const tokPid = useMemo(() => owtTokenProgramId(), []);
  const vestPid = useMemo(() => owtVestingProgramId(), []);
  const stakingPid = useMemo(() => owtStakingProgramId(), []);
  const pdas = useMemo(() => {
    const o = deriveOwtPdas(tokPid);
    const v = deriveVestingPdas(vestPid, o.mintPda);
    return { ...o, ...v };
  }, [tokPid, vestPid]);
  const [stakingAssetId, setStakingAssetId] = useState("0");
  const staking = useStakingAsset(stakingAssetId);
  const stakeVaultAta = useMemo(() => {
    if (!staking.asset || !staking.assetPda) return null;
    return getAssociatedTokenAddressSync(
      staking.asset.stakeMint,
      staking.assetPda,
      true,
      TOKEN_2022_PROGRAM_ID,
      ASSOCIATED_TOKEN_PROGRAM_ID
    );
  }, [staking.asset, staking.assetPda]);
  const rewardVaultAta = useMemo(() => {
    if (!staking.asset || !staking.assetPda) return null;
    return getAssociatedTokenAddressSync(
      staking.asset.rewardMint,
      staking.assetPda,
      true,
      TOKEN_2022_PROGRAM_ID,
      ASSOCIATED_TOKEN_PROGRAM_ID
    );
  }, [staking.asset, staking.assetPda]);
  const userStakePda = useMemo(() => {
    if (!wallet.publicKey || !staking.assetIdBn) return null;
    return deriveStakingUserStakePda(stakingPid, wallet.publicKey, staking.assetIdBn);
  }, [stakingPid, wallet.publicKey, staking.assetIdBn]);

  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [userOwt, setUserOwt] = useState<Awaited<
    ReturnType<typeof fetchToken2022AtaBalance>
  > | null>(null);
  const [vaultBal, setVaultBal] = useState<Awaited<
    ReturnType<typeof fetchToken2022AtaBalance>
  > | null>(null);
  const [stakeVaultBal, setStakeVaultBal] = useState<Awaited<
    ReturnType<typeof fetchToken2022AtaBalance>
  > | null>(null);
  const [rewardVaultBal, setRewardVaultBal] = useState<Awaited<
    ReturnType<typeof fetchToken2022AtaBalance>
  > | null>(null);
  const [userStakeSummary, setUserStakeSummary] = useState<string>("");

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      if (wallet.publicKey) {
        const userAta = getAssociatedTokenAddressSync(
          pdas.mintPda,
          wallet.publicKey,
          false,
          TOKEN_2022_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        );
        setUserOwt(
          await fetchToken2022AtaBalance(connection, "Your OWT ATA", userAta)
        );
      } else {
        setUserOwt(null);
      }

      setVaultBal(
        await fetchToken2022AtaBalance(connection, "Vesting vault", pdas.vaultAta)
      );

      if (stakeVaultAta) {
        setStakeVaultBal(
          await fetchToken2022AtaBalance(connection, "Staking stake vault", stakeVaultAta)
        );
      } else {
        setStakeVaultBal(null);
      }
      if (rewardVaultAta) {
        setRewardVaultBal(
          await fetchToken2022AtaBalance(connection, "Staking reward vault", rewardVaultAta)
        );
      } else {
        setRewardVaultBal(null);
      }

      if (wallet.publicKey && userStakePda) {
        const acc = await connection.getAccountInfo(userStakePda, "confirmed");
        if (!acc?.data || acc.data.length < 8 + 32 + 8 + 8 + 16 + 1) {
          setUserStakeSummary("No UserStake account (never staked this asset).");
        } else {
          try {
            const data = acc.data.subarray(8);
            const userPk = new PublicKey(data.subarray(0, 32));
            const aid = new BN(data.subarray(32, 40), "le");
            const amt = new BN(data.subarray(40, 48), "le");
            setUserStakeSummary(
              `user=${userPk.toBase58().slice(0, 8)}… asset_id=${aid.toString()} amount=${amt.toString()}`
            );
          } catch {
            setUserStakeSummary("(could not decode UserStake)");
          }
        }
      } else {
        setUserStakeSummary("");
      }
    } catch (e) {
      setErr(formatSimulationError(e));
    } finally {
      setLoading(false);
    }
  }, [connection, pdas, wallet.publicKey, stakeVaultAta, rewardVaultAta, userStakePda]);

  useEffect(() => {
    const t = setTimeout(() => void load(), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Portfolio</h1>
        <p className="text-sm text-neutral-400 mt-1">
          Token-2022 balances for the configured OWT mint and vesting vault.
        </p>
      </div>

      <section className="rounded-lg border border-neutral-800 p-4 space-y-3 text-sm">
        <h2 className="font-medium">OWT + vesting vault</h2>
        <ul className="text-xs space-y-1 font-mono break-all text-neutral-300">
          <li>
            OWT mint:{" "}
            <a className="text-sky-400 hover:underline" href={explorerAddress(pdas.mintPda)} target="_blank" rel="noreferrer">
              {pdas.mintPda.toBase58()}
            </a>
          </li>
          <li>
            Vault:{" "}
            <a className="text-sky-400 hover:underline" href={explorerAddress(pdas.vaultAta)} target="_blank" rel="noreferrer">
              {pdas.vaultAta.toBase58()}
            </a>
          </li>
        </ul>
        <button
          type="button"
          className="text-xs px-2 py-1 rounded bg-neutral-800 hover:bg-neutral-700"
          onClick={() => void load()}
        >
          Refresh now
        </button>
        {loading ? <p className="text-xs text-neutral-500">Loading…</p> : null}
        {err ? <p className="text-sm text-red-400 whitespace-pre-wrap">{err}</p> : null}
        <div className="grid gap-2 md:grid-cols-2 text-sm">
          <div>
            <h3 className="text-neutral-500 text-xs mb-1">Your OWT balance</h3>
            <p className="font-mono">
              {wallet.publicKey ? fmtRow(userOwt) : "—"}
            </p>
            {!wallet.publicKey ? (
              <p className="text-xs text-amber-200/90 mt-1">Connect a wallet to see your ATA.</p>
            ) : null}
          </div>
          <div>
            <h3 className="text-neutral-500 text-xs mb-1">Vesting vault balance</h3>
            <p className="font-mono">{fmtRow(vaultBal)}</p>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-neutral-800 p-4 space-y-3 text-sm">
        <h2 className="font-medium">Staking pool (read-only)</h2>
        <p className="text-xs text-neutral-400">
          Uses <code className="text-neutral-300">owt_staking</code> and an <code className="text-neutral-300">asset_id</code>;
          unrelated to OWT epoch UI on{" "}
          <Link href="/phases" className="text-sky-400 hover:underline">
            /phases
          </Link>
          .
        </p>
        <div className="text-xs text-amber-200/90 rounded border border-amber-800/50 bg-amber-950/30 px-2 py-1.5 leading-relaxed">
          <StakingOnchainPrereqNote
            strongClassName="text-amber-100"
            linkClassName="text-sky-400 hover:underline"
            codeClassName="text-neutral-200"
          />
        </div>
        <label className="grid gap-1 max-w-xs">
          <span className="text-neutral-500 text-xs">asset_id</span>
          <input
            className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 font-mono text-xs"
            value={stakingAssetId}
            onChange={(e) => setStakingAssetId(e.target.value)}
          />
        </label>
        {staking.assetPda ? (
          <ul className="text-xs space-y-1 font-mono break-all text-neutral-300">
            <li>
              Asset PDA:{" "}
              <a
                className="text-sky-400 hover:underline"
                href={explorerAddress(staking.assetPda)}
                target="_blank"
                rel="noreferrer"
              >
                {staking.assetPda.toBase58()}
              </a>
            </li>
            {staking.asset ? (
              <>
                <li>stake_mint: {staking.asset.stakeMint.toBase58()}</li>
                <li>reward_mint: {staking.asset.rewardMint.toBase58()}</li>
                <li>total_staked: {staking.asset.totalStaked.toString()}</li>
                <li>pending_rewards: {staking.asset.pendingRewards.toString()}</li>
              </>
            ) : staking.err ? (
              <li className="text-amber-200/90">{staking.err}</li>
            ) : (
              <li className="text-neutral-500">Loading on-chain asset…</li>
            )}
          </ul>
        ) : null}
        <div className="grid gap-2 md:grid-cols-2 text-sm">
          <div>
            <h3 className="text-neutral-500 text-xs mb-1">Stake vault</h3>
            <p className="font-mono">{fmtRow(stakeVaultBal)}</p>
          </div>
          <div>
            <h3 className="text-neutral-500 text-xs mb-1">Reward vault</h3>
            <p className="font-mono">{fmtRow(rewardVaultBal)}</p>
          </div>
        </div>
        <div>
          <h3 className="text-neutral-500 text-xs mb-1">Your UserStake (this asset)</h3>
          <p className="font-mono text-xs break-all">
            {wallet.publicKey ? userStakeSummary || "—" : "Connect a wallet."}
          </p>
        </div>
        <p className="text-xs">
          <Link href="/tx/staking-stake" className="text-sky-400 hover:underline">
            Tx: stake
          </Link>
          {" · "}
          <Link href="/tx/staking-claim" className="text-sky-400 hover:underline">
            claim
          </Link>
        </p>
      </section>

      <p className="text-sm">
        <Link href="/read" className="text-sky-400 hover:underline">
          Read dashboard
        </Link>{" "}
        ·{" "}
        <Link href="/phases" className="text-sky-400 hover:underline">
          Phases (mint epochs)
        </Link>
      </p>
    </div>
  );
}
