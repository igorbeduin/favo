# Estudo de Caso — Favo (`igorbeduin.com`)

> **Categoria:** Projeto Pessoal Real · **Onda:** Onda 1  
> **Repositório aberto:** https://github.com/igorbeduin/favo  
> **Grafo de entregas ao vivo:** https://trama.beduinigor.workers.dev/r/igorbeduin/favo/grafo  
> **URL de produção:** `[preencher após deploy em produção na #19]`

## 1. O problema real

Grupos de amigos que se encontram com frequência — para jogar Magic: The Gathering, jogos de tabuleiro, ir ao cinema, discutir livros, praticar esportes ou simplesmente escolher um bar — acabam espalhando informações entre chats soltos, enquetes perdidas, listas manuais e links de mapa que se perdem na rolagem.

Com o tempo, ninguém lembra:
- qual bar tinha aquele drink excelente (ou qual lugar foi ruim da última vez);
- quem ganhou a maioria das mesas, quais decks cada pessoa jogou ou quais livros/filmes o grupo já avaliou;
- como juntar dois grupos de amigos que começaram a sair juntos sem destruir o histórico anterior.

O **Favo** nasceu como projeto pessoal real para resolver essa rotina de ponta a ponta na **Web**, no **iOS** e no **Android**, usando a metáfora visual de uma **colmeia**: cada grupo é um nicho hexagonal próprio com identidade e memória viva.

## 2. Decisões de arquitetura e produto

Todas as escolhas centrais foram registradas em ADRs versionados no repositório (`docs/architecture/001`–`004`):

- **Contrato único OpenAPI 3.1 + clientes dedicados (ADR 001):** Web responsiva em **Astro + TypeScript**, núcleo iOS nativo em **Swift (`FavoKit`)** e núcleo Android nativo em **Kotlin (`favo-core`)**, consumindo uma API própria em **TypeScript (`Hono + pg`)** sobre **PostgreSQL 17 + PostGIS** e **Cloudflare R2** para anexos e capas.
- **Privacidade real de locais domésticos (ADR 002):** locais públicos usam uma camada abstrata de mapas (Google Places / MapKit / Google Maps + deep links diretos para Google Maps, Apple Maps e Waze), enquanto casas de amigos (`privacy = 'private'`) têm endereço, coordenadas e rotas redatados no servidor para qualquer usuário fora do grupo ou dos confirmados.
- **Módulos combináveis com fallback offline/manual (ADR 004):** em vez de prender um grupo a um único molde, cada grupo (ou encontro individual) combina 9 módulos independentes (`magic_matches`, `board_games`, `movie_ratings`, `book_club`, `sports_scores`, `event_checklist`, `winners_board`, `session_minutes`, `session_notes`), com autocomplete opcional em **Scryfall**, **BoardGameGeek**, **TMDB** e **Open Library** que degrada silenciosamente para cadastro manual caso a API externa esteja indisponível.
- **Mesclagem não destrutiva em 3º grupo com CTE recursivo (ADR 004):** mesclar dois grupos exige governança de aprovação pelos admins envolvidos, cria atomicamente um **3º grupo novo** com união de membros e módulos, e arquiva os dois originais em modo `archived_readonly` (bloqueando escritas com HTTP `409`). Consultas de histórico, encontros, locais frequentes, notas e estatísticas usam CTEs recursivos (`group_merges` + `CROSS JOIN LATERAL`) no PostgreSQL para unificar a leitura no 3º grupo sem duplicar nem mutar os registros históricos originais.

## 3. Direção visual — Linha B (Colmeia Ilustrativa Interativa)

Documentada em `DESIGN.md`, a interface equilibra personalidade e uso frequente:
- Na navegação entre grupos, uma colmeia de nichos hexagonais clicáveis com ilustrações vetoriais SVG autorais (sem imagens geradas por IA) representando a atividade do grupo.
- Dentro da sala de cada grupo, painéis contidos e escaneáveis (encontros/votação, chat/fixados, atas/notas, locais e módulos/estatísticas) com modo claro e escuro nativos.

## 4. Engenharia verificada e métricas reais

Todas as versões (`MVP → v0 → v1 → QA da v2`) foram entregues via PRs com CI automático em GitHub Actions rodando PostgreSQL 17 + PostGIS 3.5:

- **Testes automatizados:** `10` testes unitários de domínio puro (`@favo/shared`) + `16` testes de integração contra PostGIS real cobrindo autenticação fail-closed, redação de locais privados, votação multi-escolha com desempate, WebSocket/fixados, módulos, catálogos externos, mesclagem dupla com linhagem recursiva e cache/segurança HTTP.
- **Performance Web (medido no build de produção com gate `npm run qa:web` no CI):**
  - **0 KB** de JavaScript client nas **15 páginas públicas de SEO** (`/`, `/en/`, `/grupos/`, 6 páginas `/casos/*` e 6 páginas `/en/cases/*`).
  - **11.76 kB gzip** (`39.90 kB raw`) no aplicativo web logado (`/app`), mantendo o `zod` fora do bundle de navegador via subpath `@favo/shared/modules`.
  - DOM enxuto de `73` a `193` nós nas páginas públicas e `314` nós no `/app`.
- **Acessibilidade e responsividade (medidos em Chromium headless via CDP):**
  - `30/30` combinações (`320px`, `768px`, `1440px`, modo claro e escuro) com **0 px** de overflow horizontal e **0** erros de console.
  - Contraste medido: `16.64:1` (claro) e `16.58:1` (escuro) em corpo/títulos (WCAG AAA); `5.0:1` (claro, AA) e `10.07:1` (escuro, AAA) nos botões primários.
- **Lighthouse em produção (URL pública):** `[preencher após deploy em produção na #19 — Performance / Accessibility / Best Practices / SEO]`.
