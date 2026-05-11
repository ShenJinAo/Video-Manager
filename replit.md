# 视频管理控制台

ZLMediaKit video management console for managing 130 Hikvision cameras. Full-stack app with a dark navy industrial UI, information-dense layout, all in Chinese.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000/8080)
- `pnpm --filter @workspace/video-manager run dev` — run the frontend (Vite)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + shadcn/ui + TanStack Query + wouter
- API: Express 5 with Orval codegen (React Query hooks + Zod schemas)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- Build: esbuild (CJS bundle for API server)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for all API contracts)
- `lib/db/src/schema/` — Drizzle schema files: users, groups, cameras, streams, snapshots, settings, logs
- `lib/api-zod/src/generated/` — Generated Zod validators (from codegen)
- `lib/api-client-react/src/generated/api.ts` — Generated React Query hooks
- `artifacts/api-server/src/routes/` — Express route handlers: auth, cameras, groups, streams, snapshots, users, settings, logs, stats
- `artifacts/video-manager/src/pages/` — All frontend pages
- `artifacts/video-manager/src/components/` — Shared components (layout, camera-dialog)

## Architecture decisions

- **Contract-first API**: OpenAPI spec drives all codegen (Zod validators + React Query hooks)
- **Token auth**: Base64-encoded `userId:username:timestamp` tokens stored in localStorage; `setAuthTokenGetter(() => localStorage.getItem("token"))` wired in `main.tsx` so all generated hooks auto-attach the Bearer header
- **Simulated ZLM**: ZLM connection test simulates a success response; no real ZLM integration required for the console to run
- **Flat Zod schemas for routes**: Each route imports Zod schemas directly from `@workspace/api-zod` for input validation and output shaping

## Product

- Login with role-based access (admin / operator)
- Dashboard with live stats: 130 cameras, online/offline/error counts, active streams, snapshots, group counts, charts
- Camera management: list, filter, create/edit dialog, test connection (existing cameras), stream start/stop
- Group management: hierarchical camera groups, create/edit/delete
- Stream management: list active streams, stop stream, kick viewers
- Snapshot records: browse, filter by camera/date, delete
- Settings: user management (create/reset password/toggle), system parameters, ZLM config, operation logs

## Default credentials

- **admin / admin123** (role: admin)
- **operator1 / operator123** (role: operator)

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Camera test connection (`POST /api/cameras/:id/test`) requires an existing saved camera — the test button is disabled in the create dialog
- Streams and users endpoints return flat arrays (no pagination) — this is intentional per the OpenAPI spec
- Always run codegen after editing `openapi.yaml`: `pnpm --filter @workspace/api-spec run codegen`
- Push DB schema after editing Drizzle schema files: `pnpm --filter @workspace/db run push`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
