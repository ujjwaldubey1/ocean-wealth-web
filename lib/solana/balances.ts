import type { Connection } from "@solana/web3.js";
import { PublicKey } from "@solana/web3.js";
import { getAccount, TokenAccountNotFoundError } from "@solana/spl-token";
import { TOKEN_2022_PROGRAM_ID } from "@/lib/solana/constants";

export type TokenBalanceRow = {
  label: string;
  address: PublicKey;
  amountRaw: bigint;
  exists: boolean;
};

/** SPL Token-2022 balance for an ATA; missing account is `exists: false` and amount `0n`. */
export async function fetchToken2022AtaBalance(
  connection: Connection,
  label: string,
  ata: PublicKey
): Promise<TokenBalanceRow> {
  try {
    const acc = await getAccount(
      connection,
      ata,
      "confirmed",
      TOKEN_2022_PROGRAM_ID
    );
    return {
      label,
      address: ata,
      amountRaw: acc.amount,
      exists: true,
    };
  } catch (e) {
    if (e instanceof TokenAccountNotFoundError) {
      return { label, address: ata, amountRaw: 0n, exists: false };
    }
    throw e;
  }
}
