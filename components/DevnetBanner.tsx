export function DevnetBanner() {
  return (
    <div className="bg-amber-900/90 text-amber-50 text-sm px-4 py-2 text-center border-b border-amber-700">
      Devnet lab only. Do not use mainnet keys or real funds. RPC and program IDs are configurable via{" "}
      <code className="bg-black/20 px-1 rounded">.env.local</code>.
    </div>
  );
}
