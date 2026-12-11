# Card-o-holics

Web app for playing cards with friends. This repository is the base: a React client and a NestJS GraphQL API. There are no accounts, tables, or card rules yet.

## Requirements

- Node.js 22 or newer
- pnpm 10

## Run

```bash
pnpm install
pnpm dev
```

`pnpm dev` runs both apps through Turborepo's terminal UI. Up and down move between the API and web logs.

- Web: http://localhost:5173
- GraphQL: http://localhost:3000/graphql

The Vite dev server proxies `/graphql` to the API. The Table tab reads `apiInfo` and shows the bounded contexts that registered on startup: `identity`, `lobby`, and `game`. Lobby and Game are empty seats for later.

## Scripts

| Script                                      | What it does                                                    |
| ------------------------------------------- | --------------------------------------------------------------- |
| `pnpm dev`                                  | API and web together, in the Turbo terminal UI                  |
| `pnpm dev:api`                              | API only, port 3000 (`PORT` overrides it)                       |
| `pnpm dev:web`                              | Web only                                                        |
| `pnpm codegen`                              | Regenerate the web GraphQL types from `apps/api/schema.graphql` |
| `pnpm lint`                                 | Oxlint in both apps, plus Steiger for the web layers            |
| `pnpm test`                                 | API unit tests                                                  |
| `pnpm --filter @card-o-holics/api test:e2e` | API GraphQL end-to-end test                                     |
| `pnpm build`                                | Production build of both apps                                   |

Root scripts go through Turborepo (`turbo.json`, terminal UI set to `tui`). `pnpm dev` and `pnpm build` still regenerate the web client types before the web app starts or compiles. After a schema change, run the API once so it rewrites `apps/api/schema.graphql`, then run `pnpm codegen`.

## Layout

```
apps/api   NestJS modular monolith, one process
apps/web   Vite, React, Feature-Sliced Design
```

### Frontend layers

`app` → `pages` → `widgets` → `features` → `entities` → `shared`

A layer imports only from layers below it, and only through a slice's public `index.ts`. `features` and `entities` are empty on purpose.

### Backend boundaries

`identity`, `lobby`, `game`, and `platform` do not import each other's services. They publish and subscribe through `EventBus` (`apps/api/src/infrastructure/events`). The in-process bus keeps events that fire before a listener exists and delivers them on subscribe, so startup registration does not depend on module order. Swapping `InProcessEventBus` is the seam for a real transport later.
