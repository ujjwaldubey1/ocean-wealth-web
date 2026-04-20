"use client";

import dynamic from "next/dynamic";
import Link from "next/link";

const WalletMultiButton = dynamic(
  async () =>
    (await import("@solana/wallet-adapter-react-ui")).WalletMultiButton,
  { ssr: false }
);

const nav = [
  { href: "/", label: "Home" },
  { href: "/read", label: "Read" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/phases", label: "Phases" },
  { href: "/scenarios/a", label: "Scenario A" },
  { href: "/tx/initialize", label: "Tx" },
];

export function AppNav() {
  return (
    <header className="border-b border-neutral-700/50 bg-neutral-950/80 backdrop-blur">
      <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center gap-3 justify-between">
        <div className="flex flex-wrap gap-3 items-center">
          <span className="font-semibold text-sky-300">OWT console</span>
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="text-sm text-neutral-300 hover:text-white underline-offset-2 hover:underline"
            >
              {n.label}
            </Link>
          ))}
        </div>
        <WalletMultiButton className="!bg-sky-700 hover:!bg-sky-600" />
      </div>
    </header>
  );
}
