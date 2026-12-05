# Runbook de Publicação em Produção — Web e API (`#19`)

Este guia cobre a publicação do **Favo** sem lock-in de plataforma: **Cloudflare Pages** para o frontend estático Astro (`apps/web`) e **Fly.io** ou **Railway** para a API conteinerizada (`Dockerfile` na raiz), usando **PostgreSQL 17 + PostGIS** e **Cloudflare R2**.

> **Segurança:** nunca versionar valores de segredos no repositório. Configure todas as variáveis diretamente no painel/CLI do provedor.

## 1. Banco de dados (PostgreSQL 17 + PostGIS)

1. Provisione uma instância PostgreSQL 17 com extensão `postgis` habilitada (ex.: Neon, Supabase Postgres puro, Railway PostGIS ou Fly Postgres).
2. Confirme que o usuário da `DATABASE_URL` consegue executar `CREATE EXTENSION IF NOT EXISTS pgcrypto;` e `CREATE EXTENSION IF NOT EXISTS postgis;` (executados na migração `0001_initial_core.sql`).
3. As migrações `0001`–`0005` são idempotentes (`schema_migrations`) e rodam automaticamente no deploy via `node apps/api/dist/db/migrate.js`.

## 2. Armazenamento de mídia (Cloudflare R2)

1. Crie um bucket R2 (ex.: `favo-media-prod`) e habilite um subdomínio público somente leitura para arquivos marcados como prontos (ex.: `https://media.favo.igorbeduin.com`).
2. Configure CORS no bucket R2 permitindo `PUT` a partir da origem web (`https://favo.igorbeduin.com`).
3. Gere um API Token com permissão `Object Read & Write` restrita ao bucket criado.

## 3. Variáveis de ambiente da API (`@favo/api`)

| Variável | Obrigatória | Exemplo / observação |
| --- | --- | --- |
| `PORT` | Sim | `3333` |
| `DATABASE_URL` | Sim | `postgres://user:pass@host:5432/favo?sslmode=require` |
| `SESSION_SECRET` | Sim | Gerar com `openssl rand -hex 32` (mín. 32 chars) |
| `PUBLIC_WEB_URL` | Sim | `https://favo.igorbeduin.com` (controla CORS e links de convite) |
| `S3_ENDPOINT` | Sim | `https://<account-id>.r2.cloudflarestorage.com` |
| `S3_REGION` | Sim | `auto` |
| `S3_BUCKET` | Sim | `favo-media-prod` |
| `S3_ACCESS_KEY_ID` | Sim | Chave do token R2 |
| `S3_SECRET_ACCESS_KEY` | Sim | Segredo do token R2 |
| `S3_PUBLIC_BASE_URL` | Sim | `https://media.favo.igorbeduin.com` |
| `GOOGLE_PLACES_API_KEY` | Opcional | Se omitida, a busca de mapas usa fallback determinístico |
| `CATALOG_PROVIDER` | Opcional | `live` em produção (Scryfall, BGG, Open Library e TMDB com fallback manual) |
| `TMDB_API_KEY` | Opcional | Bearer token v4 do TMDB para autocomplete de filmes |

### Opção A — Deploy no Fly.io (`fly.toml`)
```bash
fly launch --no-deploy --copy-config
fly secrets set \
  DATABASE_URL="..." \
  SESSION_SECRET="$(openssl rand -hex 32)" \
  PUBLIC_WEB_URL="https://favo.igorbeduin.com" \
  S3_ENDPOINT="..." S3_REGION="auto" S3_BUCKET="favo-media-prod" \
  S3_ACCESS_KEY_ID="..." S3_SECRET_ACCESS_KEY="..." \
  S3_PUBLIC_BASE_URL="https://media.favo.igorbeduin.com"
fly deploy
```
O `release_command` no `fly.toml` executa `node apps/api/dist/db/migrate.js` antes de subir a nova versão.

### Opção B — Deploy no Railway (`railway.json`)
1. Conecte o repositório `igorbeduin/favo` no Railway (ele detecta automaticamente `railway.json` e `Dockerfile`).
2. Preencha as variáveis de ambiente da tabela acima.
3. O `startCommand` aplica as migrações pendentes e inicia `apps/api/dist/server.js`, com healthcheck em `/health`.

## 4. Frontend Web no Cloudflare Pages (`apps/web`)

1. Crie um projeto no Cloudflare Pages apontando para `igorbeduin/favo` (branch `main`).
2. Configurações de build:
   - **Build command:** `npm run build -w @favo/shared && npm run build -w @favo/web && npm run qa:web`
   - **Build output directory:** `apps/web/dist`
   - **Node version:** `24` (`NODE_VERSION=24`)
   - **Variável de ambiente:** `PUBLIC_API_BASE_URL=https://api.favo.igorbeduin.com`
3. O arquivo `apps/web/public/_headers` é aplicado automaticamente pelo Cloudflare Pages (cache imutável de 1 ano em `/_astro/*` e headers de segurança).
4. Aponte o domínio customizado `favo.igorbeduin.com` (CNAME) e valide HTTPS.

## 5. Checklist pós-deploy (validação real de produção)

1. `curl -sf https://api.favo.igorbeduin.com/health` → `{"status":"ok","database":"ok"}`.
2. Verificar cabeçalhos públicos em `https://favo.igorbeduin.com/sitemap.xml` e `robots.txt`.
3. Criar um usuário real no `/app`, criar 1 grupo aberto com listagem pública e conferir o card aparecendo em `/grupos/`.
4. Rodar Lighthouse (Mobile e Desktop) nas URLs reais de produção (`/`, `/casos/magic-the-gathering/`, `/grupos/`) e preencher a tabela de métricas medidas em `docs/portfolio/estudo-de-caso-igorbeduin.md`.
