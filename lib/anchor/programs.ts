import { AnchorProvider, Program, type Idl } from "@coral-xyz/anchor";
import {
  Keypair,
  PublicKey,
  type Connection,
  type Transaction,
  type VersionedTransaction,
} from "@solana/web3.js";
import type { WalletContextState } from "@solana/wallet-adapter-react";
import {
  owtStakingProgramId,
  owtTokenProgramId,
  owtVestingProgramId,
} from "@/lib/solana/constants";

function idlForProgram(idl: Idl, programId: PublicKey): Idl {
  return { ...idl, address: programId.toBase58() } as Idl;
}

export type OwtProgramBundle = {
  owtToken: Program;
  owtVesting: Program;
  owtStaking: Program;
  provider: AnchorProvider;
};

function readOnlyWalletAdapter() {
  const kp = Keypair.generate();
  return {
    publicKey: kp.publicKey,
    signTransaction: async <T extends Transaction | VersionedTransaction>(
      tx: T
    ) => tx,
    signAllTransactions: async <T extends Transaction | VersionedTransaction>(
      txs: T[]
    ) => txs,
  };
}

async function loadIdlJson(name: string): Promise<Idl> {
  const res = await fetch(`/idl/${name}.json`);
  if (!res.ok) {
    throw new Error(`Failed to load /idl/${name}.json (${res.status})`);
  }
  return (await res.json()) as Idl;
}

/** Wallet optional: read-only fetches work without a signer; transactions require a connected wallet. */
export async function createOwtPrograms(
  connection: Connection,
  wallet?: WalletContextState | null
): Promise<OwtProgramBundle> {
  const [tokenIdl, vestingIdl, stakingIdl] = await Promise.all([
    loadIdlJson("owt_token"),
    loadIdlJson("owt_vesting"),
    loadIdlJson("owt_staking"),
  ]);
  const tokenPid = owtTokenProgramId();
  const vestPid = owtVestingProgramId();
  const stakingPid = owtStakingProgramId();
  const st = wallet?.signTransaction;
  const sat = wallet?.signAllTransactions;
  const hasSigner = wallet?.publicKey && st && sat;
  const w = hasSigner
    ? {
        publicKey: wallet!.publicKey!,
        signTransaction: st!.bind(wallet),
        signAllTransactions: sat!.bind(wallet),
      }
    : readOnlyWalletAdapter();
  const provider = new AnchorProvider(
    connection,
    w as never,
    { commitment: "confirmed", preflightCommitment: "confirmed" }
  );
  const owtToken = new Program(idlForProgram(tokenIdl, tokenPid), provider);
  const owtVesting = new Program(idlForProgram(vestingIdl, vestPid), provider);
  const owtStaking = new Program(idlForProgram(stakingIdl, stakingPid), provider);
  return { owtToken, owtVesting, owtStaking, provider };
}
