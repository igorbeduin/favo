# DESIGN.md — Favo

> **Status:** em curadoria visual (issue [#3](https://github.com/igorbeduin/favo/issues/3)). As tokens abaixo formam uma base limpa, acessível (WCAG AA+) e preparada para **modo claro e escuro** (`prefers-color-scheme`), desenhada para receber sem retrabalho a direção visual escolhida pelo dono após a curadoria.

## Modos por superfície (`web-ui-house`)

- **Páginas públicas (Landing, páginas de casos de uso SEO, preview público de grupos abertos):** modo **Expressive** — identidade marcante de colmeia/favos com um elemento memorável claro e disciplina tipográfica.
- **Área logada (Grupos, chat, votação, atas, módulos, histórico):** modo **Restrained** — clareza, densidade controlada, legibilidade rápida e conforto no uso frequente em mobile e desktop.

## Direções visuais em curadoria (`#3`)

Três propostas preservadas para avaliação lado a lado pelo dono (protótipo interativo em `apps/web/src/pages/curadoria.astro` / artefato da issue `#3`):

1. **Linha A — Editorial Caloroso (Colmeia Arquitetônica):** base papel/cera clara e carvão quente no escuro, acentos âmbar/mel de alto contraste, células hexagonais como molduras estruturais pontuais (sem prejudicar listas/chat) e ilustrações SVG limpas de abelhinhas por atividade nos estados vazios e presets.
2. **Linha B — Colmeia Ilustrativa Interativa:** foco na metáfora espacial onde a abertura mostra nichos, sofás, mesas e salas hexagonais com cenas ilustradas em SVG de abelhinhas jogando, lendo, assistindo filmes, praticando esportes e brindando.
3. **Linha C — Minimalista Funcional + Favos Sutis:** máxima velocidade e densidade visual (superfícies neutras de alto contraste), reservando a geometria hexagonal e as abelhinhas para ícones de atividade, badges e capas padrão.

## Tokens base provisórios (Claro e Escuro)

| Token | Claro (`light`) | Escuro (`dark`) | Uso |
| --- | --- | --- | --- |
| `--favo-bg` | `#FAF8F4` | `#141210` | Fundo principal |
| `--favo-surface` | `#FFFFFF` | `#1E1B18` | Superfícies de card/painel |
| `--favo-surface-alt` | `#F2EDE2` | `#27231F` | Superfície secundária / hover |
| `--favo-ink` | `#1C1814` | `#F5F1E8` | Texto principal (contraste > 12:1) |
| `--favo-ink-muted` | `#574F45` | `#B8AFA2` | Texto secundário (contraste > 5.5:1) |
| `--favo-amber` | `#B4690E` | `#E6A639` | Acento primário mel/âmbar (AA em texto/botão) |
| `--favo-amber-soft` | `#FBECC8` | `#3A2C14` | Destaque suave / badges |
| `--favo-leaf` | `#256B45` | `#63C28A` | Confirmação / presença / grupo aberto |
| `--favo-border` | `#DFD7C8` | `#342F29` | Divisores e bordas sutis |

## Tipografia e acessibilidade

- **Fontes:** pilha de fontes do sistema de alta legibilidade (`ui-sans-serif, system-ui, -apple-system, ...`) na base inicial para **zero custo de rede** e **LCP instantâneo** — a escolha de fontes autorais (sempre auto-hospedadas em WOFF2, nunca CDN de terceiros) fica junto da curadoria na `#3`.
- **Acessibilidade (inegociável — WCAG 2.2 AA+):**
  - Contraste mínimo `4.5:1` para texto normal e `3:1` para texto grande/componentes.
  - Alvo clicável mínimo `44×44 px` no mobile e `24×24 px` no desktop.
  - Foco de teclado sempre visível (`:focus-visible`) e nunca oculto por barras fixas (`scroll-margin-top`).
  - `prefers-reduced-motion: reduce` desativa transições/animações decorativas.
  - Responsividade validada de `320 px` a `1440 px+` com zero scroll horizontal acidental.
- **Mídia:** proibidas imagens geradas por IA sem pedido explícito do dono; ilustrações iniciais são SVG vetoriais leves escritos à mão.
