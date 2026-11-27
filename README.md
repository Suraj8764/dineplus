# DinePlus

Multi-tenant restaurant SaaS (Next.js App Router, TypeScript, Tailwind, MongoDB/Mongoose). See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for layers, tenant isolation rules, collections and indexes.

## Setup

```bash
npm install
cp .env.example .env.local   # fill AUTH_SECRET, TABLE_SESSION_SECRET, MONGODB_URI
npm run dev
```

If `npm install` fails with `UNABLE_TO_GET_ISSUER_CERT_LOCALLY` behind a corporate proxy, set `NODE_OPTIONS=--use-system-ca` for the install.

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Dev server (`server.ts`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (Node test runner via `tsx`) |
| `npm run build` | `next build` |

## Environment

All variables are documented in [.env.example](.env.example). Secrets are read only on the server through `src/lib/env.ts`. Optional integrations (Resend, Cloudinary, Upstash, Razorpay, AI scanner) degrade gracefully when unset.

## Status

Phase 1 (foundations) complete: money helpers, permission map, tenant-scoped data layer, new schemas, Stitch design tokens. Later-phase features are not implemented yet; legacy `/admin`, `/t`, `/activate` routes still run on the old model until replaced.

