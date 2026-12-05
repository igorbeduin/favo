# Relatório de QA — Performance, SEO Técnico e Acessibilidade (v2 · `#18`)

**Data da auditoria:** 05/12/2026  
**Ambiente medido:** Build estático de produção `apps/web/dist` (Astro) servido localmente + Chromium headless via CDP (`320×640`, `768×1024`, `1440×900`, claro e escuro) + API `@favo/api` com PostgreSQL 17 / PostGIS 3.5.

## 1. SEO técnico (`npm run qa:web` no CI)
- **17 páginas HTML** geradas e auditadas automaticamente (`scripts/qa-web-audit.mjs`):
  - **15 URLs públicas indexáveis** listadas em `/sitemap.xml` com pares `xhtml:link rel="alternate" hreflang` (`pt-BR`, `en`, `x-default`): `/`, `/en/`, `/grupos/`, 6 páginas `/casos/[slug]/` e 6 páginas `/en/cases/[slug]/`.
  - **2 rotas privadas/internas com `noindex, nofollow`** (`/app/` e `/curadoria/`), explicitamente bloqueadas em `robots.txt` e excluídas de `sitemap.xml`.
- **Metadados & Social:** `<link rel="canonical">`, `og:title`, `og:description`, `og:image` (`og-favo.png`, 1200×630 vetorial renderizado em PNG, zero IA), `og:locale`, `twitter:card`, `favicon.svg`, `site.webmanifest` e Schema.org JSON-LD (`SoftwareApplication`, `WebPage` + `BreadcrumbList`, `CollectionPage`).
- **Diretório público opt-in (`GET /v1/public/groups`):** expõe apenas grupos `open + is_public_listing=true + active` com `Cache-Control: public, max-age=60, stale-while-revalidate=300`; endpoints autenticados aplicam `Cache-Control: no-store` e cabeçalhos `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` e `Referrer-Policy: no-referrer`.

## 2. Performance (Web, API e clientes nativos)
- **Páginas públicas de SEO (`/`, `/en/`, `/casos/*`, `/en/cases/*`, `/grupos/`):** **0 KB** de bundle JS client (verificado automaticamente em `npm run qa:web`).
- **App logado (`/app/`):** bundle client único de **39.90 kB raw / 11.76 kB gzip** (subpath `@favo/shared/modules` sem `zod` no browser; orçamento automatizado no CI: `<= 15 kB gzip`).
- **DOM enxuto (medido em Chromium headless):**
  - `/grupos/`: `73` nós DOM
  - `/casos/magic-the-gathering/`: `95` nós DOM
  - `/en/`: `145` nós DOM
  - `/`: `193` nós DOM
  - `/app/`: `314` nós DOM
- **API (`apps/api`):** compressão HTTP (`hono/compress`) ativa globalmente + `Cache-Control` segmentado entre público cacheável e privado `no-store`.
- **iOS (`FavoAPIClient.swift`) e Android (`FavoApiClient.kt`):** compressão `gzip`, timeouts estritos (`10s` connect / `15s` request) e `URLCache` (10 MB RAM / 50 MB disco no iOS).
- **Static hosting (`public/_headers`):** cache imutável (`max-age=31536000, immutable`) para `/_astro/*` e cabeçalhos de segurança para Cloudflare Pages.

## 3. Acessibilidade (WCAG 2.2 AA+) e QA responsivo
Auditadas **30 combinações** (`/` · `/en/` · `/casos/magic-the-gathering/` · `/grupos/` · `/app/` × `320px`, `768px`, `1440px` × `light`, `dark`):

| Critério medido | Resultado real | Status |
| --- | --- | --- |
| Overflow horizontal (`scrollWidth - innerWidth`) | `0 px` em todas as 30 combinações | Aprovado |
| Contraste texto/h1 (modo claro `#1C1814` sobre `#FAF8F4`) | `16.64:1` (WCAG AAA) | Aprovado |
| Contraste texto/h1 (modo escuro `#F5F1E8` sobre `#141210`) | `16.58:1` (WCAG AAA) | Aprovado |
| Contraste botão primário (claro / escuro) | `5.0:1` (AA) / `10.07:1` (AAA) | Aprovado |
| Skip-link `#main-content` + exatamente 1 `<h1>` por página | 17/17 páginas HTML | Aprovado |
| Erros de console e exceções não tratadas | `0` | Aprovado |

## 4. Próximo passo (`#19`)
Após o deploy em produção (Cloudflare Pages + API em produção), rodar Lighthouse contra a URL pública real para registrar os scores de campo/produção no estudo de caso de `igorbeduin.com`.
