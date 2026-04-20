"use client";

import { BN } from "@coral-xyz/anchor";
import { Keypair, PublicKey, SystemProgram } from "@solana/web3.js";
import { useCallback, useMemo, useState } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import { TxRunner } from "@/components/TxRunner";
import { createOwtPrograms } from "@/lib/anchor/programs";
import { idlAccounts } from "@/lib/solana/accounts";
import { TOKEN_2022_PROGRAM_ID, owtTokenProgramId } from "@/lib/solana/constants";
import { deriveOwtPdas, deriveUsageMintPda } from "@/lib/solana/pdas";
import { formatSimulationError } from "@/lib/solana/errors";

export default function TxUsageMintPage() {
  const { connection } = useConnection();
  const tokPid = useMemo(() => owtTokenProgramId(), []);
  const { mintPda, configPda } = useMemo(() => deriveOwtPdas(tokPid), [tokPid]);
  const [assetId, setAssetId] = useState("0");
  const [usageMintPda, setUsageMintPda] = useState("");
  const [sc5Authority, setSc5Authority] = useState("");
  const [loadErr, setLoadErr] = useState("");

  const refreshPda = useCallback(() => {
    try {
      const aid = new BN(assetId.trim());
      setUsageMintPda(deriveUsageMintPda(tokPid, mintPda, aid).toBase58());
    } catch {
      setUsageMintPda("");
    }
  }, [assetId, mintPda, tokPid]);

  const loadSc5FromConfig = useCallback(async () => {
    setLoadErr("");
    try {
      const { owtToken } = await createOwtPrograms(connection, null);
      const cfg = (await idlAccounts(owtToken).owtMintConfig.fetch(configPda)) as {
        sc5ProgramId: PublicKey;
      };
      const pk = cfg.sc5ProgramId;
      setSc5Authority(pk.toBase58());
    } catch (e) {
      setLoadErr(formatSimulationError(e));
    }
  }, [connection, configPda]);

  const scanFreeAssetId = useCallback(async () => {
    setLoadErr("");
    try {
      const buf = Keypair.generate().publicKey.toBuffer();
      let assetIdBn = new BN(buf.readBigUInt64LE(0).toString());
      if (assetIdBn.isNeg()) assetIdBn = assetIdBn.abs();
      let usageMint = deriveUsageMintPda(tokPid, mintPda, assetIdBn);
      for (let i = 0; i < 64; i++) {
        const info = await connection.getAccountInfo(usageMint, "confirmed");
        if (!info) break;
        assetIdBn = assetIdBn.add(new BN(1));
        usageMint = deriveUsageMintPda(tokPid, mintPda, assetIdBn);
      }
      setAssetId(assetIdBn.toString());
      setUsageMintPda(usageMint.toBase58());
    } catch (e) {
      setLoadErr(formatSimulationError(e));
    }
  }, [connection, mintPda, tokPid]);

  return (
    <TxRunner
      title="owt_token::init_usage_rights_mint"
      signerNote="Signers: payer + caller (SC4 per program rules). sc5_authority must match on-chain OwtMintConfig.sc5_program_id (load button below)."
      extra={
        <div className="space-y-3 text-sm max-w-xl">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="px-2 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-xs"
              onClick={() => void loadSc5FromConfig()}
            >
              Load sc5 from config
            </button>
            <button
              type="button"
              className="px-2 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-xs"
              onClick={() => void scanFreeAssetId()}
            >
              Scan unused asset_id (like tests)
            </button>
            <button
              type="button"
              className="px-2 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-xs"
              onClick={refreshPda}
            >
              Refresh usage mint PDA
            </button>
          </div>
          {loadErr ? (
            <p className="text-xs text-red-400 whitespace-pre-wrap">{loadErr}</p>
          ) : null}
          <label className="grid gap-1">
            <span className="text-neutral-500">asset_id (u64)</span>
            <input
              className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 font-mono text-xs"
              value={assetId}
              onChange={(e) => setAssetId(e.target.value)}
            />
          </label>
          <label className="grid gap-1">
            <span className="text-neutral-500">sc5_authority (from config)</span>
            <input
              className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 font-mono text-xs"
              value={sc5Authority}
              onChange={(e) => setSc5Authority(e.target.value)}
              placeholder="Load or paste pubkey"
            />
          </label>
          {usageMintPda ? (
            <p className="text-xs break-all text-neutral-400">usage_mint PDA: {usageMintPda}</p>
          ) : null}
        </div>
      }
      getBuilder={({ owtToken, provider }) => {
        const aid = new BN(assetId.trim());
        const sc5 = new PublicKey(sc5Authority.trim());
        const usageMint = deriveUsageMintPda(tokPid, mintPda, aid);
        return owtToken.methods.initUsageRightsMint(aid).accounts({
          payer: provider.wallet.publicKey,
          caller: provider.wallet.publicKey,
          config: configPda,
          mint: mintPda,
          usageMint,
          sc5Authority: sc5,
          tokenProgram: TOKEN_2022_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        });
      }}
    />
  );
}
