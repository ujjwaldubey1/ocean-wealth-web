import Link from "next/link";
import { StakingTxPrereqNotice } from "@/components/StakingTxPrereqNotice";

const links: { href: string; label: string }[] = [
  { href: "/tx/initialize", label: "initialize (token)" },
  { href: "/tx/vesting-init", label: "initialize (vesting)" },
  { href: "/tx/configure-vesting", label: "configure_vesting" },
  { href: "/tx/mint", label: "mint_tokens" },
  { href: "/tx/claim-team", label: "claim_team" },
  { href: "/tx/claim-owners", label: "claim_owners" },
  { href: "/tx/burn", label: "burn_tokens" },
  { href: "/tx/transfer-mint-authority", label: "transfer_mint_authority" },
  { href: "/tx/usage-mint", label: "init_usage_rights_mint" },
  { href: "/tx/staking-init", label: "staking initialize" },
  { href: "/tx/staking-add-asset", label: "staking add_asset" },
  { href: "/tx/staking-notify", label: "staking notify_rewards" },
  { href: "/tx/staking-stake", label: "staking stake" },
  { href: "/tx/staking-unstake", label: "staking unstake" },
  { href: "/tx/staking-claim", label: "staking claim_rewards" },
];

export default function TxLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <nav className="flex flex-wrap gap-2 text-xs">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="px-2 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-sky-200"
          >
            {l.label}
          </Link>
        ))}
      </nav>
      <StakingTxPrereqNotice />
      {children}
    </div>
  );
}
