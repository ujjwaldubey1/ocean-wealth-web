import type { Idl, Program } from "@coral-xyz/anchor";
import type { PublicKey } from "@solana/web3.js";

/** Raw `Program<Idl>` loses generated account keys; use this for `.fetch` only. */
export type IdlAccountClient = { fetch: (address: PublicKey) => Promise<unknown> };

export function idlAccounts(program: Program<Idl>): Record<string, IdlAccountClient> {
  return program.account as unknown as Record<string, IdlAccountClient>;
}
