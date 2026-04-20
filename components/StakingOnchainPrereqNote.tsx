import Link from "next/link";

type Props = {
  className?: string;
  strongClassName?: string;
  linkClassName?: string;
  codeClassName?: string;
};

/** Canonical copy: staking UI needs global init + add_asset for the asset_id before reads/txs work. */
export function StakingOnchainPrereqNote({
  className,
  strongClassName = "text-amber-200",
  linkClassName = "text-sky-300 hover:underline",
  codeClassName = "text-amber-50/90",
}: Props) {
  return (
    <p className={className}>
      <strong className={strongClassName}>On-chain state</strong>
      {" — The UI only works after "}
      <Link href="/tx/staking-init" className={linkClassName}>
        initialize
      </Link>
      {" and at least one "}
      <Link href="/tx/staking-add-asset" className={linkClassName}>
        add_asset
      </Link>
      {" for the "}
      <code className={codeClassName}>asset_id</code>
      {" you use; otherwise fetches/transactions will fail until those exist."}
    </p>
  );
}
