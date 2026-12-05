# DESIGN.md — Favo

> **Status:** direção visual aprovada pelo dono em 05/12/2026 (issue [#3](https://github.com/igorbeduin/favo/issues/3)): **Linha B — Colmeia Ilustrativa Interativa**.

## Direção visual aprovada — Linha B (Colmeia Ilustrativa Interativa)

O **Favo** trata cada grupo de amigos como um **nicho vivo dentro de uma colmeia**:
- **Na entrada / tela de grupos (modo Expressive):** uma colmeia espacial de **nichos hexagonais clicáveis** (com geometria acolhedora e acessível em touch e teclado), onde cada nicho mostra uma **ilustração vetorial SVG de abelhinha** representando a atividade daquela turma — mesa de Magic, tabuleiro, sofá de cinema, nicho de leitura do clube do livro, quadra/arena de esportes, balcão de bar, piquenique ou mesa de reunião — junto de sinais rápidos de atividade (votação aberta, próximo encontro, mensagens fixadas).
- **Dentro do nicho / sala do grupo (modo Restrained):** ao abrir um favo, a interface privilegia **clareza, legibilidade e densidade confortável** para o uso frequente (chat do grupo e por encontro, votação multi-escolha, mapa/atalhos de rota, notas persistentes de locais, atas colaborativas e notas individuais), mantendo o calor da paleta mel/cera sem ruído geométrico excessivo sobre o texto.
- **Tema claro e escuro desde o início:** respeita `prefers-color-scheme` automaticamente e oferece alternância manual sem flash visual (`data-theme="light" | "dark"`).

## Paleta e tokens oficiais (Claro e Escuro — WCAG 2.2 AA+)

| Token | Claro (`light`) | Escuro (`dark`) | Uso |
| --- | --- | --- | --- |
| `--favo-bg` | `#FAF8F4` | `#141210` | Fundo principal (cera clara / carvão quente) |
| `--favo-surface` | `#FFFFFF` | `#1E1B18` | Superfícies de nicho, cards e painéis |
| `--favo-surface-alt` | `#F2EDE2` | `#28241F` | Superfície secundária, hover e abas inativas |
| `--favo-hive-field` | `#F8E8C2` | `#241C10` | Campo quente que envolve o agrupamento da colmeia |
| `--favo-ink` | `#1C1814` | `#F5F1E8` | Texto principal (contraste > 12:1) |
| `--favo-ink-muted` | `#554D43` | `#BFB6A8` | Texto secundário (contraste > 5.5:1) |
| `--favo-amber` | `#A85C06` | `#F0B443` | Acento primário mel/âmbar (AA em texto e botões) |
| `--favo-amber-strong` | `#8C4B04` | `#F6C86B` | Hover / destaque ativo |
| `--favo-amber-soft` | `#FBECC8` | `#382A12` | Realce suave de nicho selecionado e vencedor de votação |
| `--favo-honey-fill` | `#F0B429` | `#E09F24` | Preenchimento ilustrativo de abelhinhas e mel |
| `--favo-leaf` | `#1F633E` | `#68C991` | Confirmação de presença (`going`), grupo aberto, votação ativa |
| `--favo-leaf-soft` | `#E2F3E9` | `#173424` | Fundo suave de selos positivos |
| `--favo-border` | `#DDD4C3` | `#363029` | Divisores e bordas sutis |

## Anatomia do Nicho Hexagonal (Linha B)

- **Geometria:** card hexagonal/chanfrado clicável (`<button>` ou `<a>` nativo com alvo de toque mínimo `44×44 px`, nunca `<div>` clicável) com borda destacada quando selecionado ou com votação em aberto.
- **Ilustrações de abelhinhas:** SVGs vetoriais leves escritos à mão (`apps/web/src/components/BeeIllustrations.astro`), **zero imagens geradas por IA** sem aprovação explícita. Cada preset de grupo mapeia para uma cena temática (Magic, jogos de tabuleiro, clube do livro, cinema, esportes/e-sports, bares, piqueniques, aniversários, reuniões).
- **Redução de movimento:** `prefers-reduced-motion: reduce` desativa qualquer transição/elevação dos nichos; nada essencial depende de animação.

## Tipografia, responsividade e acessibilidade

- **Fontes:** pilha nativa de alto rendimento (`ui-rounded` para títulos + `ui-sans-serif / system-ui` para leitura) — zero requisição externa de fonte, garantindo LCP imediato.
- **Responsividade obrigatória:** validada em `320 px`, `390 px`, `768 px`, `1280 px` e `1440 px+` com zero scroll horizontal acidental; em telas estreitas (`320–480 px`), a colmeia se reorganiza em grade de 1–2 colunas fluidas sem cortar rótulos.
- **Acessibilidade (WCAG 2.2 AA+):** contraste mínimo `4.5:1` em texto normal, `:focus-visible` de `3 px` sempre visível, `scroll-margin-top` em cabeçalhos âncora, skip link no topo e `aria-live="polite"` para feedbacks de chat/votação/salvamento.
