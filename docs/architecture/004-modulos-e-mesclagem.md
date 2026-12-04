# ADR 004: Módulos Combináveis por Caso de Uso e Mesclagem de Grupos

**Status:** aceito (04/12/2026 — Entrevista Rodada 3) · Issues: #13, #14, #15, #16

## Contexto

Grupos diferentes têm dinâmicas muito distintas (jogar Magic com decks e tempos de partida, jogar jogos de tabuleiro, avaliar filmes no cinema, avaliar livros no clube do livro, registrar placares de esportes/e-sports, organizar bares/aniversários/piqueniques/reuniões). Além disso, dois grupos de amigos frequentemente convergem e precisam ser mesclados sem perder histórico nem estatísticas.

## Decisão

1. **Módulos combináveis + presets:**
   - Em vez de prender um grupo a um único tipo rígido, cada grupo (e opcionalmente cada encontro) liga ou desliga módulos independentes (`magic_matches`, `board_games`, `movie_ratings`, `book_club`, `sports_scores`, `event_checklist`, `winners_board`, `session_minutes`, `session_notes`).
   - **Presets** são apenas atalhos que ativam um conjunto inicial recomendado de módulos e uma ilustração temática de abelhinha, podendo ser customizados a qualquer momento.
2. **Catálogos externos como autocomplete opcional:**
   - Scryfall (Magic), BGG (jogos de tabuleiro), TMDB (filmes) e Open Library / Google Books (livros) funcionam como enriquecimento opcional; todos os registros funcionam 100% manualmente/offline.
3. **Mesclagem de dois grupos criando sempre um 3º grupo novo (invariante 6):**
   - Requer aprovação de um admin de cada grupo envolvido.
   - Dentro de uma única transação PostgreSQL:
     1. Cria um **3º grupo novo** com nome, capa, visibilidade e união dos módulos ativos escolhidos;
     2. Registra a linhagem em `group_merges (new_group_id, source_group_a_id, source_group_b_id, merged_by_user_id, merged_at)`;
     3. Une os membros ativos sem duplicação;
     4. Consolida referências de encontros, locais frequentados e estatísticas para leitura unificada no 3º grupo (preservando a referência ao grupo de origem);
     5. Marca os dois grupos originais como `status = 'archived_readonly'`, impedindo novas escritas e mantendo o histórico original intacto e auditável.
