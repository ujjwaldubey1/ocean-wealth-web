import { PublicKey } from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
} from "@solana/spl-token";

export { ASSOCIATED_TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID };

export function getRpcUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "https://api.devnet.solana.com"
  );
}

export function owtTokenProgramId(): PublicKey {
  return new PublicKey(
    process.env.NEXT_PUBLIC_OWT_TOKEN_PROGRAM_ID ??
      "FTje6q82d6iH46z7Uc2WQWRHPWhVBjizmjG2TQ5Av24r"
  );
}

export function owtVestingProgramId(): PublicKey {
  return new PublicKey(
    process.env.NEXT_PUBLIC_OWT_VESTING_PROGRAM_ID ??
      "DniVHbY5b311JJRUBNsXX7kWsrq1D2aMaP7m6LC7RAND"
  );
}

/** `owt_staking` program id (see `oceanwealth-sc1/Anchor.toml` after deploy). */
export function owtStakingProgramId(): PublicKey {
  return new PublicKey(
    process.env.NEXT_PUBLIC_OWT_STAKING_PROGRAM_ID ??
      "h9gsZXBjskM3wpY4mABhv9vi6uEHPP1srV7RaWEyTWQ"
  );
}

export function explorerAddress(addr: PublicKey | string): string {
  const id = typeof addr === "string" ? addr : addr.toBase58();
  return `https://explorer.solana.com/address/${id}?cluster=devnet`;
}

export function explorerTx(sig: string): string {
  return `https://explorer.solana.com/tx/${sig}?cluster=devnet`;
}
