# ADR 003: Estratégia de SEO, Performance Web, Tema Claro/Escuro e i18n

**Status:** aceito (04/12/2026 — Entrevista Rodadas 1 e 4) · Issues: #2, #3, #18

## Contexto

A versão Web precisa ser responsiva para o maior número possível de telas (`320 px` a `1440 px+`), entregar performance máxima (Core Web Vitals / Lighthouse), suportar modo claro e escuro desde o início, ter arquitetura pronta para i18n (`pt-BR` inicial, `en` planejado) e maximizar descoberta orgânica (SEO) sem vazar dados privados dos grupos.

## Decisão

1. **Superfícies públicas indexáveis (SEO):**
   - **Landing page (`/`, `/en/`):** proposta de valor real do Favo, apresentação clara das funcionalidades e `SoftwareApplication` / `WebSite` em JSON-LD (`Schema.org`).
   - **Páginas por caso de uso (`/casos/<slug>`):** páginas dedicadas para cada caso de uso mapeado (Magic: The Gathering, jogos de tabuleiro, clube do livro, cinema, esportes/e-sports, bares/piqueniques/eventos e reuniões) com conteúdo semântico, metadados Open Graph e JSON-LD.
   - **Grupos abertos (opt-in):** um grupo aberto só é indexável se `visibility = 'open'` **e** `is_public_listing = true`, expondo exclusivamente nome, descrição pública, capa e preset/módulos públicos. Grupos fechados e áreas logadas retornam `noindex` / `401`.
2. **Performance Web (Astro):**
   - Páginas públicas pré-renderizadas com **zero JavaScript obrigatório** (apenas script mínimo inline seguro ou CSS `color-scheme` + toggle opcional de tema respeitando `prefers-color-scheme`).
   - Imagens com dimensões explícitas, ilustrações em SVG vetorial leve e zero CDNs de fontes/scripts de terceiros.
3. **i18n desde o início (`packages/shared/src/i18n.ts`):**
   - Chaves tipadas em TypeScript com catálogo completo em `pt-BR` e estrutura pronta para `en` (com `hreflang` recíproco nas páginas públicas).
4. **Modo claro e escuro:**
   - Tokens CSS semânticos usando `light-dark()` / `@media (prefers-color-scheme: dark)` + atributo explícito `data-theme="light" | "dark"` para alternância manual sem flash visual.
