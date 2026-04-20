# OceanWealth web console

Next.js (App Router) UI for **Solana devnet**: read `owt_token` / `owt_vesting` state and send each instruction using the same PDA wiring as `oceanwealth-sc1/tests/owt_token.ts`.

## Setup

1. Copy `.env.local.example` to `.env.local` and set `NEXT_PUBLIC_SOLANA_RPC_URL` (and optional program ID overrides after a deploy).
2. `npm install`
3. `npm run dev`

## IDL sync

After `anchor build` in `oceanwealth-sc1/`, refresh vendored IDLs:

```bash
npm run sync:idl
```

This copies `oceanwealth-sc1/target/idl/owt_token.json` and `owt_vesting.json` into `public/idl/`.

## Scripts

| Script        | Purpose              |
| ------------- | -------------------- |
| `npm run dev` | Local Next dev server |
| `npm run build` | Production build   |
| `npm run sync:idl` | Copy Anchor IDLs into `public/idl/` |
