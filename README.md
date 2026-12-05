# Favo 🍯

Aplicativo pessoal multiplataforma (**Web responsiva**, **iOS nativo em Swift** e **Android nativo em Kotlin**) para marcar encontros entre grupos de amigos, votar em locais conhecidos com suporte avançado a mapas, conversar com arquivos e mensagens fixadas, registrar atas e notas de sessão, ativar módulos por atividade (Magic, jogos de tabuleiro, cinema, clube do livro, esportes, e-sports, bares, piqueniques, aniversários, reuniões) e mesclar grupos preservando histórico e estatísticas.

## Visão geral da arquitetura

- **Contrato único (`contracts/openapi.yaml`):** OpenAPI 3.1 compartilhado entre Web (TypeScript), iOS (Swift) e Android (Kotlin).
- **Banco (`db/migrations/`):** PostgreSQL 17 + PostGIS com migrações SQL puras e transações ACID.
- **Domínio puro (`packages/shared/`):** validações Zod, regras de votação multi-escolha, controle de privacidade de locais, deep links de mapas (Google Maps, Apple Maps, Waze), presets de módulos e i18n (`pt-BR` / `en`).
- **Backend (`apps/api/`):** API HTTP + WebSocket em TypeScript (Hono + PostgreSQL + Cloudflare R2/S3). Arquitetura desacoplada via OpenAPI + SQL puro para eventual reescrita em Rust/Go (ver [ADR 001](./docs/architecture/001-stack-e-arquitetura.md)).
- **Web (`apps/web/`):** Astro (SSR/SSG) com foco em Core Web Vitals, acessibilidade (WCAG AA+), modo claro/escuro, i18n e SEO (Schema.org + Open Graph).
- **Mobile nativo (`apps/ios/` e `apps/android/`):** pacotes base em Swift (MapKit) e Kotlin (Google Maps) alinhados ao contrato OpenAPI.

## Desenvolvimento local

Pré-requisitos: Node.js 24+ e Docker.

```bash
cp .env.example .env
docker compose up -d
npm install
npm run db:migrate
npm run lint && npm run typecheck && npm test && npm run test:int && npm run build
```

## Roadmap de entregas

- **MVP (`#1` — concluído):** base técnica, direção visual (Linha B), amigos, grupos abertos/fechados, chat/arquivos/fixados e encontros com mapas.
- **v0 (`#7` — concluído):** proposta e votação multi-escolha de locais, ranking de lugares mais frequentados com notas, histórico/atas/notas de sessão e paridade Web + iOS/Android.
- **v1 (`#12` — concluído):** módulos combináveis por caso de uso (com autocomplete opcional Scryfall/BGG/TMDB/Open Library) e mesclagem criando 3º grupo com linhagem recursiva (originais arquivados em `archived_readonly`).
- **v2 (`#17` — `#18` concluída, `#19` preparada):** SEO técnico bilíngue, compressão/cache, gate `npm run qa:web` no CI, auditoria Chromium 30/30, artefatos de produção (`Dockerfile`, `fly.toml`, `railway.json`) e rascunho de estudo de caso.

## Documentação e operação

- **Arquitetura (ADRs 001–004):** [docs/architecture/](./docs/architecture/)
- **Sistema visual:** [DESIGN.md](./DESIGN.md)
- **Relatório de QA (SEO, performance, acessibilidade):** [docs/qa/v2-performance-seo-a11y.md](./docs/qa/v2-performance-seo-a11y.md)
- **Guias de deploy:** [Web & API (Cloudflare/Fly/Railway)](./docs/deploy/producao-web-api.md) · [Lojas iOS & Android](./docs/deploy/lojas-ios-android.md)
- **Estudo de caso (portfólio):** [docs/portfolio/estudo-de-caso-igorbeduin.md](./docs/portfolio/estudo-de-caso-igorbeduin.md)

Acompanhamento ao vivo no grafo da [trama](https://trama.beduinigor.workers.dev/r/igorbeduin/favo/grafo).
