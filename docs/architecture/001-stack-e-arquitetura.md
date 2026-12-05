# ADR 001: Stack Multiplataforma, Backend Próprio e Contrato Único

**Status:** aceito pelo dono em 05/12/2026 (TypeScript `Hono + pg` confirmado para MVP/v0/v1, mantendo OpenAPI 3.1 e SQL puro desacoplados) · Issue: #2

## Contexto

O **Favo** tem quatro requisitos arquiteturais duros decididos na entrevista iterativa:
1. **Clientes separados em 3 linguagens:** Web dedicada em **TypeScript** (SSR/SSG com foco em performance e SEO), app nativo **iOS em Swift** e app nativo **Android em Kotlin**.
2. **Backend próprio (Opção D):** PostgreSQL completo (PostGIS + JSONB + transações ACID), Cloudflare R2 para mídia/arquivos (egress zero), tempo real (chat e votação), push nativo (APNs + FCM) e hospedagem em Railway ou Fly.io.
3. **Modelo de domínio rico:** amizades, grupos abertos/fechados, chat por grupo e por encontro, locais públicos/privados, votação multi-escolha, atas/notas, módulos combináveis e mesclagem transacional criando 3º grupo.
4. **Custo inicial muito baixo e zero lock-in.**

Na Rodada 4 da entrevista, o dono levantou **Rust** como alternativa forte pela velocidade e eficiência de memória/CPU em containers pequenos.

## Opções avaliadas para a linguagem do backend (`apps/api`)

| Linguagem / Stack | Pontos fortes | Pontos de atenção |
| --- | --- | --- |
| **TypeScript** (`Hono` + `pg` + `Zod` + `ws`) | Zero atrito com a máquina atual (Node 24 já instalado), compartilha schemas de domínio e testes diretamente com `packages/shared` e `apps/web`, iteração muito rápida no MVP/v0, ecossistema maduro de Auth/OAuth. | Consumo de RAM maior que Rust/Go (~60–120 MB vs ~10–25 MB) e latência de cauda um pouco maior sob carga intensa. |
| **Rust** (`Axum` + `SQLx` + `utoipa`) | Máxima velocidade e eficiência de RAM/CPU (cabe folgado em 256 MB na Fly.io/Railway), verificação de SQL em tempo de compilação (`SQLx`), segurança de memória/tipos e forte destaque técnico no portfólio. | Iteração inicial e compilação mais lentas no MVP enquanto o domínio muda rápido; Auth/OAuth mais manual; exige instalar toolchain `rustup`/Cargo. |
| **Go** (`chi`/`echo` + `pgx` + `oapi-codegen`) | Binário pequeno, compilação rápida, ótimo para WebSockets e concorrência, curva mais leve que Rust. | Duas linguagens no monorepo sem o apelo diferenciado de Rust nem o compartilhamento de tipos com TS. |

## Decisão

1. **Contrato e banco 100% agnósticos de linguagem:**
   - O contrato HTTP/WebSocket canônico vive em `contracts/openapi.yaml` (**OpenAPI 3.1**), fonte da verdade para Web (TS), iOS (Swift) e Android (Kotlin).
   - O schema relacional vive em migrações SQL puras (`db/migrations/*.sql`) para **PostgreSQL 17 + PostGIS** (sem acoplamento a ORM proprietário).
2. **Implementação pragmática do MVP em TypeScript (`apps/api`, Hono + `pg` + `ws`):**
   - Permite avançar imediatamente em `#2`, `#4`, `#5` e `#6` com testes de integração reais contra PostgreSQL no Docker e CI, compartilhando `packages/shared` (validações puras, votação, mapas, presets) e usando Biome + Vitest (padrão já dominado em `trama`, `gabi.archive` e `portfolio`).
   - **Portabilidade garantida:** como o contrato é OpenAPI 3.1 e as migrações são SQL puras, migrar `apps/api` para **Rust (`Axum + SQLx`)** após revisão do dono exige **zero mudança** em `apps/web`, `apps/ios`, `apps/android` ou `db/migrations`.
3. **Web dedicada em Astro (`apps/web`, TypeScript):**
   - Zero JS no cliente por padrão nas páginas públicas (landing, casos de uso SEO, preview público de grupos abertos), facilitando Lighthouse 100 e Core Web Vitals máximos.
4. **Mobile nativo (`apps/ios` Swift Package + `apps/android` Kotlin):**
   - Cada app consome exclusivamente a API documentada em `contracts/openapi.yaml`, usa os SDKs nativos de mapa (MapKit no iOS, Google Maps no Android) e recebe push via APNs/FCM.

## Consequências

- Podemos entregar e testar toda a fundação do MVP agora sem bloquear no setup de `rustup` nem reescrever o schema se o dono optar por Rust em seguida.
- Qualquer mudança de rota ou payload da API **precisa** atualizar `contracts/openapi.yaml` no mesmo PR.
