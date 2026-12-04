# ADR 002: Camada Abstrata de Mapas e Privacidade de Locais

**Status:** aceito (04/12/2026 — Entrevista Rodadas 1 e 2) · Issues: #2, #6, #8, #9

## Contexto

O Favo precisa oferecer o melhor suporte possível a mapas em Web, iOS e Android, lidar tanto com estabelecimentos públicos (bares, cinemas, lojas de Magic, parques) quanto com **locais privados** (ex.: casa de um amigo), e manter rankings de lugares mais frequentados com notas persistentes.

## Decisão

1. **Interface `MapProvider` desacoplada no backend (`apps/api/src/maps/`):**
   - Busca e detalhes de locais públicos usam um adaptador de provedor (`GooglePlacesProvider` em produção quando `GOOGLE_PLACES_API_KEY` estiver configurada; `StubMapProvider` determinístico em testes/dev sem billing).
   - Resultados de estabelecimentos são normalizados em um modelo canônico (`provider`, `providerPlaceId`, `name`, `formattedAddress`, `latitude`, `longitude`, `category`).
2. **Renderização nativa por plataforma:**
   - **iOS (`apps/ios`):** `MapKit` nativo.
   - **Android (`apps/android`):** `Google Maps SDK` nativo.
   - **Web (`apps/web`):** mapa leve sob demanda + cartões de local sem bloquear o carregamento inicial.
3. **Deep links universais de rota (`packages/shared/src/maps.ts`):**
   - Todo local acessível gera atalhos de navegação para **Google Maps**, **Apple Maps** e **Waze**, usando coordenadas (`lat,lng`) e nome do local.
4. **Privacidade estrita para locais `private` (invariante 2 do `AGENTS.md`):**
   - Locais `private` pertencem a um `owner_group_id` ou `created_by_user_id`.
   - Endereço formatado, coordenadas e deep links de rota só são retornados pela API para membros ativos do grupo dono ou participantes confirmados do encontro. Para outros contextos, o endereço é omitido (`null`).
5. **Notas por local:**
   - Cada local aceita notas no escopo do **grupo** (`scope = 'group'`) e notas **pessoais privadas** (`scope = 'personal'`), visíveis apenas ao autor.
