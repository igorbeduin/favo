# Instruções para agentes — Favo

Este arquivo vale para qualquer agente ou pessoa que edite este repositório. `CLAUDE.md` é um **link simbólico versionado** apontando para este arquivo. Edite `AGENTS.md`; nunca substitua `CLAUDE.md` por um arquivo comum.

## O que é este projeto

O **Favo** é um aplicativo pessoal real (também apresentado como projeto real de destaque em `igorbeduin.com`, Onda 1) para organizar encontros entre grupos de amigos ("favos"), com:
- **Web dedicada em TypeScript** (`apps/web/`, Astro) com foco máximo em performance, acessibilidade (WCAG AA+), responsividade (`320 px` a `1440 px+`) e SEO (landing, páginas públicas de grupos abertos opt-in e páginas temáticas por caso de uso com Schema.org);
- **Apps nativos separados** em **Swift (iOS, `apps/ios/`)** e **Kotlin (Android, `apps/android/`)**;
- **Backend próprio** (`apps/api/`) + **PostgreSQL/PostGIS** (`db/migrations/`) + **Cloudflare R2** (capas e arquivos com egress zero) + contrato canônico **OpenAPI 3.1** (`contracts/openapi.yaml`) compartilhado entre TS, Swift e Kotlin;
- **Camada abstrata de mapas** (Google Places + MapKit no iOS + Google Maps no Android + atalhos de rota para Google Maps, Apple Maps e Waze);
- **Módulos combináveis por grupo/encontro** (Magic, jogos de tabuleiro, esportes, e-sports, cinema, clube do livro, aniversários, bares, piqueniques, reuniões) e **mesclagem criando sempre um 3º grupo novo** (originais arquivados em modo só-leitura).

Glossário oficial em [`CONTEXT.md`](./CONTEXT.md).

## Comandos

Use os scripts do `package.json`. **Não invente comandos.** Nunca use `npx`; prefira `npm run ...` ou `node_modules/.bin/<ferramenta>`. Julgue todo comando pela saída explícita (`; echo "exit=$?"`), nunca pela saída vazia.

```bash
npm run lint           # Biome (lint + formatação)
npm run lint:fix       # Biome auto-fix (nunca --unsafe fora de arquivo recém-escrito)
npm run format         # Biome format check
npm run typecheck      # TypeScript strict em shared, api e web
npm test               # Vitest (unitários em shared + api)
npm run test:int       # Testes de integração da API contra PostgreSQL real (exige DATABASE_URL)
npm run db:migrate     # Aplica migrações SQL de db/migrations/ no DATABASE_URL
npm run build          # Build de packages/shared, apps/api e apps/web
docker compose up -d   # Sobe PostgreSQL 17 + PostGIS e MinIO (R2 local)
```

Antes de concluir qualquer PR:

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

Quando alterar rotas, schema ou regras de banco, rode também `npm run db:migrate && npm run test:int`.

## Regras obrigatórias

### Segurança e privacidade (invariantes; não negociar sem ADR novo)

1. **Fail closed em autenticação e autorização.** Toda rota privada valida sessão/token no middleware antes de acessar dados. Qualquer erro de sessão retorna `401` sem vazar detalhes internos.
2. **Endereços de locais privados nunca vazam.** Um local marcado como `private` (ex.: casa de um amigo) só expõe endereço e coordenadas para membros ativos do grupo dono do local ou participantes confirmados do encontro — **nunca** em páginas públicas, SEO ou para usuários externos.
3. **Grupos abertos são opt-in para SEO.** Um grupo aberto só aparece em rotas públicas indexáveis se o grupo ativar explicitamente `is_public_listing = true`, expondo apenas metadados públicos (nome, descrição curta, capa, preset/módulos públicos) — nunca chat, anexos ou lista privada de participantes.
4. **Segredos só em variáveis de ambiente.** Nunca commitar chaves (Google Places, R2, APNs, FCM, banco, segredos de sessão). Usar `.env.example` apenas com placeholders.
5. **Uploads validados por MIME e tamanho.** Capas e anexos sobem por URL assinada no R2/S3 com validação de tipo permitido e limite de tamanho (padrão 20 MB para anexos, 5 MB para capas).
6. **Mesclagem de grupos é transacional e não destrutiva.** Mesclar dois grupos cria sempre um **3º grupo novo** dentro de transação ACID no PostgreSQL e marca os dois originais como arquivados (`archived_readonly`), preservando todo o histórico original intacto.
7. **Sem `innerHTML` com dados de usuário.** Na Web (`apps/web/`), conteúdo gerado por usuários (nomes, notas, atas, mensagens) é sempre escapado/renderizado com segurança contra XSS.

### Código e arquitetura

- `packages/shared/` é **100% puro** (sem DOM, sem `pg`, sem rede, sem relógio não injetado). Contém schemas Zod, regras de votação, construtores de deep links de mapas, presets de módulos e dicionários i18n.
- `contracts/openapi.yaml` e `db/migrations/*.sql` são **independentes da linguagem do backend**, preservando a portabilidade caso a API migre para Rust no futuro (ver [ADR 001](./docs/architecture/001-stack-e-arquitetura.md)).
- Idioma: **código e identificadores em inglês**; issues, PRs, commits, ADRs e documentação em **português do Brasil**.
- Lint e formatação são **só Biome** (`biome.json`). Não introduzir ESLint nem Prettier.

### UI, design e conteúdo

- Seguir `DESIGN.md` e as regras das skills `web-ui-house` + `frontend-design`.
- **Modo claro e escuro** desde o início (respeitando `prefers-color-scheme`) e **i18n** preparado desde o início (`pt-BR` ativo, `en` estruturado).
- **Sem imagens geradas por IA** sem pedido e aprovação explícita do dono; preferir SVG vetorial leve e mídia verificada de licença livre.
- Validar responsividade em `320`, `390`, `768`, `1280` e `1440 px` (zero scroll horizontal acidental), navegação por teclado, `prefers-reduced-motion` e Lighthouse.

## Onde ficam as coisas

- Issues (fonte lida pela trama) → GitHub Issues (`igorbeduin/favo`, grafo em `https://trama.beduinigor.workers.dev/r/igorbeduin/favo/grafo`).
- Espelho ADR 016 no Notion → página `Favo` (`Dashboard → Projetos`) e banco `Tarefas — Favo` (`FAVO`). Manter GitHub e Notion sincronizados a cada triagem, decisão ou entrega.
- Decisões de arquitetura → [`docs/architecture/`](./docs/architecture/) (ADRs numerados).
- Contrato multiplataforma (Web TS + iOS Swift + Android Kotlin) → [`contracts/openapi.yaml`](./contracts/openapi.yaml).
- Schema PostgreSQL + PostGIS → [`db/migrations/`](./db/migrations/).
- Identidade visual e tokens → [`DESIGN.md`](./DESIGN.md).
- Glossário do domínio → [`CONTEXT.md`](./CONTEXT.md).

## Fluxo de trabalho

1. Manter o checkout principal (`~/Coding/favo`) limpo na `main`.
2. Trabalhar cada issue em worktree próprio (`~/Coding/favo-<N>` a partir de `origin/main`).
3. Escrever testes que provem o comportamento novo ou a correção antes/junto com a implementação.
4. Rodar `npm run lint && npm run typecheck && npm test && npm run build` (e `npm run test:int` quando tocar banco/API).
5. Abrir PR com `Closes #N` (ou `Refs #N` quando o aceite depender de validação humana/produção), aguardar CI verde e atualizar GitHub + Notion (`Tarefas — Favo`).
6. Deploy em produção, publicação nas lojas, DNS, billing de mapas e segredos exigem **OK explícito do dono**.
