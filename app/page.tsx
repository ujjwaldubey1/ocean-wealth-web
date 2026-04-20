import Link from "next/link";
import {
  explorerAddress,
  getRpcUrl,
  owtTokenProgramId,
  owtVestingProgramId,
} from "@/lib/solana/constants";

export default function HomePage() {
  const rpc = getRpcUrl();
  const tok = owtTokenProgramId();
  const vest = owtVestingProgramId();
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-sky-200">OWT / vesting web console</h1>
        <p className="mt-2 text-neutral-400 text-sm max-w-2xl">
          Read on-chain state and send individual instructions against devnet, using the same PDA
          wiring as the Anchor integration test suite.
        </p>
      </div>
      <section className="rounded-lg border border-neutral-800 bg-neutral-900/50 p-4 space-y-2 text-sm">
        <h2 className="font-medium text-neutral-200">Environment</h2>
        <p>
          <span className="text-neutral-500">RPC</span>{" "}
          <code className="text-xs break-all">{rpc}</code>
        </p>
        <p>
          <span className="text-neutral-500">owt_token</span>{" "}
          <a
            className="text-sky-400 hover:underline break-all"
            href={explorerAddress(tok)}
            target="_blank"
            rel="noreferrer"
          >
            {tok.toBase58()}
          </a>
        </p>
        <p>
          <span className="text-neutral-500">owt_vesting</span>{" "}
          <a
            className="text-sky-400 hover:underline break-all"
            href={explorerAddress(vest)}
            target="_blank"
            rel="noreferrer"
          >
            {vest.toBase58()}
          </a>
        </p>
      </section>
      <nav className="flex flex-col gap-2 text-sky-300">
        <Link className="hover:underline" href="/read">
          Read dashboard → mint config, supply cap, vesting, vault, allocation
        </Link>
        <Link className="hover:underline" href="/tx/initialize">
          Transaction pages →
        </Link>
        <Link className="hover:underline" href="/scenarios/a">
          Scenario A (checklist) →
        </Link>
      </nav>
    </div>
  );
}
