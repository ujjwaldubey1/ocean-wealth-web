import { PublicKey } from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import BN from "bn.js";

/** u64 little-endian seed bytes for usage mint PDA (matches tests/owt_token.ts). */
export function u64Le(n: BN | number | bigint): Buffer {
  const v =
    typeof n === "bigint"
      ? n
      : typeof n === "number"
        ? BigInt(n)
        : BigInt(n.toString());
  const b = Buffer.alloc(8);
  b.writeBigUInt64LE(v);
  return b;
}

export function deriveOwtPdas(programId: PublicKey) {
  const mintPda = PublicKey.findProgramAddressSync(
    [Buffer.from("owt_mint")],
    programId
  )[0];
  const mintAuthorityPda = PublicKey.findProgramAddressSync(
    [Buffer.from("owt_mint_authority")],
    programId
  )[0];
  const configPda = PublicKey.findProgramAddressSync(
    [Buffer.from("owt_config"), mintPda.toBuffer()],
    programId
  )[0];
  const supplyCapPda = PublicKey.findProgramAddressSync(
    [Buffer.from("supply_cap"), mintPda.toBuffer()],
    programId
  )[0];
  return { mintPda, mintAuthorityPda, configPda, supplyCapPda };
}

export function deriveVestingPdas(vestingProgramId: PublicKey, owtMint: PublicKey) {
  const vestingStatePda = PublicKey.findProgramAddressSync(
    [Buffer.from("vesting_state"), owtMint.toBuffer()],
    vestingProgramId
  )[0];
  const vaultAta = getAssociatedTokenAddressSync(
    owtMint,
    vestingStatePda,
    true,
    TOKEN_2022_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID
  );
  return { vestingStatePda, vaultAta };
}

export function deriveAllocationPda(
  vestingProgramId: PublicKey,
  vestingStatePda: PublicKey,
  nonce: number | BN | bigint
): PublicKey {
  const n =
    typeof nonce === "bigint"
      ? nonce
      : typeof nonce === "number"
        ? BigInt(nonce)
        : BigInt(nonce.toString());
  const nonceBytes = Buffer.alloc(8);
  nonceBytes.writeBigUInt64LE(n);
  return PublicKey.findProgramAddressSync(
    [Buffer.from("alloc"), vestingStatePda.toBuffer(), nonceBytes],
    vestingProgramId
  )[0];
}

export function deriveUsageMintPda(
  programId: PublicKey,
  mintPubkey: PublicKey,
  assetId: BN
): PublicKey {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("usage_mint"), mintPubkey.toBuffer(), u64Le(assetId)],
    programId
  )[0];
}

export function deriveStakingGlobalPda(stakingProgramId: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("staking_global")],
    stakingProgramId
  )[0];
}

export function deriveStakingAssetPda(
  stakingProgramId: PublicKey,
  assetId: BN | number | bigint
): PublicKey {
  const id =
    typeof assetId === "bigint"
      ? assetId
      : typeof assetId === "number"
        ? BigInt(assetId)
        : BigInt(assetId.toString());
  return PublicKey.findProgramAddressSync(
    [Buffer.from("asset"), u64Le(new BN(id.toString()))],
    stakingProgramId
  )[0];
}

export function deriveStakingUserStakePda(
  stakingProgramId: PublicKey,
  user: PublicKey,
  assetId: BN | number | bigint
): PublicKey {
  const id =
    typeof assetId === "bigint"
      ? assetId
      : typeof assetId === "number"
        ? BigInt(assetId)
        : BigInt(assetId.toString());
  return PublicKey.findProgramAddressSync(
    [Buffer.from("user_stake"), user.toBuffer(), u64Le(new BN(id.toString()))],
    stakingProgramId
  )[0];
}
