# CLAUDE.md

Multi-tenant restaurant ordering SaaS. UI German, code/commits English. Read README.md first.

## Commands
- `pnpm dev` · `pnpm build` · `pnpm test` (vitest) · `npx tsc --noEmit`
- DB changes: add a file to `supabase/migrations/` and apply it to project `kibzmijssuxcjzkumkzj` (Supabase CLI `supabase db push` or the Supabase MCP). Regenerate `src/lib/database.types.ts` afterwards.

## Rules
- Money in integer cents. Format with `eur()` from `src/lib/money.ts`.
- Prices are computed only by `src/lib/pricing.ts` on the server. Never trust client totals.
- Opening hours / slots only via `src/lib/hours.ts` (time zone aware).
- Never use the service-role client (`supabaseAdmin`) without checking permissions first (`requireMember`).
- Order status only via the `transition_order` RPC.
- Not a cash register: never call anything "Kasse", no receipts with tax breakdown.
- Keep `docs/DECISIONS.md` and `docs/BACKLOG.md` up to date.

## Status (Dec 2026)
Phases 0–7 of referenz/PROMPT.md built. Open: see docs/BACKLOG.md and docs/GO-LIVE.md.
