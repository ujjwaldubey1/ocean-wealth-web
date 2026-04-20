"use client";

import { usePathname } from "next/navigation";
import { StakingOnchainPrereqNote } from "@/components/StakingOnchainPrereqNote";

/** Shown under /tx nav on staking routes: on-chain bootstrap order. */
export function StakingTxPrereqNotice() {
  const pathname = usePathname();
  if (!pathname?.startsWith("/tx/staking")) {
    return null;
  }
  return (
    <div
      role="note"
      className="rounded-md border border-amber-700/60 bg-amber-950/40 px-3 py-2 text-xs text-amber-100/95 leading-relaxed"
    >
      <StakingOnchainPrereqNote />
    </div>
  );
}
