# Project Hub — Favo

Índice curto do repositório (o backlog vivo fica nas [GitHub Issues](https://github.com/igorbeduin/favo/issues), no [grafo da trama](https://trama.beduinigor.workers.dev/r/igorbeduin/favo/grafo) e no banco ADR 016 do Notion).

## Estrutura do monorepo

- `contracts/openapi.yaml` — Contrato canônico OpenAPI 3.1 para Web (TS), iOS (Swift) e Android (Kotlin).
- `db/migrations/` — Migrações SQL puras para PostgreSQL 17 + PostGIS (independentes da linguagem da API).
- `packages/shared/` — Domínio puro (schemas Zod, deep links de mapas, votação multi-escolha, privacidade de locais, presets de módulos, i18n).
- `apps/api/` — Backend próprio HTTP + WebSocket (Hono + Node 24 + PostgreSQL + Cloudflare R2/S3).
- `apps/web/` — Web responsiva em TypeScript (Astro SSR/SSG, SEO/Schema.org, PT-BR/EN, claro/escuro).
- `apps/ios/` — Base nativa Swift (`FavoKit` Swift Package: modelos OpenAPI + adaptador MapKit/Waze).
- `apps/android/` — Base nativa Kotlin (`favo-core`: modelos OpenAPI + adaptador Google Maps/Waze).
- `docs/architecture/` — ADRs numerados (`001` a `004`).
- `AGENTS.md` / `CONTEXT.md` / `DESIGN.md` — Regras de engenharia, glossário e sistema visual.
