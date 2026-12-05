import type { ConsolidatedGroupStats, ModuleKey } from "@favo/shared";
import { type CatalogSource, MODULE_CATALOG } from "@favo/shared/modules";
import type { ModuleEntryItem } from "./api-client.js";

function clear(node: HTMLElement): void {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function addInputField(
  parent: HTMLElement,
  name: string,
  label: string,
  type: string,
  placeholder: string,
  required = false,
): HTMLInputElement {
  const wrap = el("div", "field-group");
  const lab = el("label", "", label);
  const input = el("input");
  input.name = name;
  input.type = type;
  input.placeholder = placeholder;
  input.required = required;
  if (type === "number") input.step = "any";
  wrap.append(lab, input);
  parent.append(wrap);
  return input;
}

export function getCatalogSourceForModule(moduleKey: ModuleKey): CatalogSource | null {
  return MODULE_CATALOG[moduleKey]?.externalCatalog ?? null;
}

export function renderGroupModulesCheckboxes(
  container: HTMLElement,
  enabledModules: readonly string[],
): void {
  clear(container);
  const enabledSet = new Set(enabledModules);
  for (const mod of Object.values(MODULE_CATALOG)) {
    const label = el("label");
    label.style.display = "flex";
    label.style.alignItems = "center";
    label.style.gap = "0.5rem";
    const cb = el("input");
    cb.type = "checkbox";
    cb.name = "enabledModules";
    cb.value = mod.key;
    cb.checked = enabledSet.has(mod.key);
    label.append(cb, el("span", "", `${mod.namePtBr} — ${mod.descriptionPtBr}`));
    container.append(label);
  }
}

export function renderDynamicModuleFields(container: HTMLElement, moduleKey: ModuleKey): void {
  clear(container);
  switch (moduleKey) {
    case "magic_matches":
      addInputField(
        container,
        "format",
        "Formato (commander, modern, draft...)",
        "text",
        "commander",
        true,
      );
      addInputField(container, "winnerName", "Vencedor(a)", "text", "Igor", true);
      addInputField(container, "p1Name", "Jogador 1", "text", "Igor", true);
      addInputField(
        container,
        "p1Deck",
        "Deck / Comandante 1",
        "text",
        "Atraxa Superfriends",
        true,
      );
      addInputField(container, "p2Name", "Jogador 2", "text", "Gabi", true);
      addInputField(container, "p2Deck", "Deck / Comandante 2", "text", "Krenko Goblins", true);
      addInputField(container, "durationMinutes", "Duração (min)", "number", "60");
      break;
    case "board_games":
      addInputField(container, "gameTitle", "Nome do jogo", "text", "Wingspan", true);
      addInputField(container, "winnerName", "Vencedor(a)", "text", "Gabi", true);
      addInputField(container, "winnerScore", "Pontuação do vencedor", "number", "88");
      addInputField(
        container,
        "otherPlayers",
        "Outros jogadores (separados por vírgula)",
        "text",
        "Igor, Léo",
      );
      addInputField(container, "durationMinutes", "Duração (min)", "number", "75");
      break;
    case "movie_ratings":
      addInputField(container, "movieTitle", "Filme", "text", "Duna", true);
      addInputField(container, "releaseYear", "Ano", "number", "2021");
      addInputField(container, "rating", "Nota (0 a 10)", "number", "9", true);
      addInputField(container, "review", "Comentário / resenha", "text", "Fotografia incrível");
      break;
    case "book_club":
      addInputField(container, "bookTitle", "Livro", "text", "Dom Casmurro", true);
      addInputField(container, "author", "Autor(a)", "text", "Machado de Assis", true);
      addInputField(container, "pages", "Páginas", "number", "256");
      addInputField(container, "rating", "Nota (0 a 10)", "number", "9.5", true);
      addInputField(container, "favoriteQuote", "Citação favorita", "text", "Trecho marcante...");
      break;
    case "sports_scores":
      addInputField(container, "kind", "Tipo (in_person ou esports)", "text", "in_person", true);
      addInputField(container, "discipline", "Modalidade / jogo", "text", "Vôlei de praia", true);
      addInputField(container, "teamAName", "Time A", "text", "Abelhas", true);
      addInputField(container, "teamAScore", "Placar A", "number", "21", true);
      addInputField(container, "teamBName", "Time B", "text", "Vespas", true);
      addInputField(container, "teamBScore", "Placar B", "number", "18", true);
      addInputField(container, "mvpName", "MVP (opcional)", "text", "Gabi");
      break;
    case "event_checklist":
      addInputField(
        container,
        "eventKind",
        "Tipo (birthday, bar, picnic, meeting, other)",
        "text",
        "picnic",
        true,
      );
      addInputField(container, "title", "Título da lista", "text", "Comes e bebes", true);
      addInputField(container, "participantsCount", "Participantes (p/ divisão)", "number", "4");
      addInputField(
        container,
        "itemsRaw",
        "Itens (um por vírgula: Pizza, Suco, Gelo)",
        "text",
        "Frutas, Suco, Canga",
        true,
      );
      break;
    default:
      addInputField(container, "activity", "Atividade / jogo", "text", "Catan", true);
      addInputField(container, "winnerName", "Vencedor(a)", "text", "Igor", true);
      addInputField(container, "score", "Placar / detalhe", "text", "10 pts");
      break;
  }
}

export function extractModulePayloadFromForm(
  moduleKey: ModuleKey,
  fd: FormData,
): Record<string, unknown> {
  const str = (k: string) => String(fd.get(k) ?? "").trim();
  const num = (k: string) => {
    const raw = str(k);
    if (!raw) return undefined;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : undefined;
  };

  switch (moduleKey) {
    case "magic_matches":
      return {
        format: str("format") || "commander",
        winnerName: str("winnerName"),
        durationMinutes: num("durationMinutes"),
        participants: [
          { playerName: str("p1Name"), deckName: str("p1Deck") },
          { playerName: str("p2Name"), deckName: str("p2Deck") },
        ],
      };
    case "board_games": {
      const winnerName = str("winnerName");
      const others = str("otherPlayers")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((playerName) => ({ playerName, isWinner: false }));
      return {
        gameTitle: str("gameTitle"),
        durationMinutes: num("durationMinutes"),
        players: [{ playerName: winnerName, score: num("winnerScore"), isWinner: true }, ...others],
      };
    }
    case "movie_ratings":
      return {
        movieTitle: str("movieTitle"),
        releaseYear: num("releaseYear"),
        rating: num("rating") ?? 0,
        review: str("review") || undefined,
        containsSpoilers: false,
      };
    case "book_club":
      return {
        bookTitle: str("bookTitle"),
        author: str("author"),
        pages: num("pages"),
        rating: num("rating") ?? 0,
        favoriteQuote: str("favoriteQuote") || undefined,
      };
    case "sports_scores":
      return {
        kind: str("kind") === "esports" ? "esports" : "in_person",
        discipline: str("discipline"),
        teamAName: str("teamAName"),
        teamBName: str("teamBName"),
        teamAScore: Math.max(0, Math.round(num("teamAScore") ?? 0)),
        teamBScore: Math.max(0, Math.round(num("teamBScore") ?? 0)),
        mvpName: str("mvpName") || undefined,
      };
    case "event_checklist": {
      const labels = str("itemsRaw")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      return {
        eventKind: (["birthday", "bar", "picnic", "meeting", "other"].includes(str("eventKind"))
          ? str("eventKind")
          : "other") as "birthday" | "bar" | "picnic" | "meeting" | "other",
        title: str("title"),
        participantsCount: num("participantsCount"),
        items: labels.map((label, idx) => ({
          id: `item-${idx + 1}`,
          label,
          category: "other",
          done: false,
        })),
      };
    }
    default:
      return {
        activity: str("activity"),
        winnerName: str("winnerName"),
        score: str("score") || undefined,
      };
  }
}

export function formatModuleEntrySummary(entry: ModuleEntryItem): string {
  const p = entry.payload;
  const label = MODULE_CATALOG[entry.moduleKey]?.namePtBr ?? entry.moduleKey;
  switch (entry.moduleKey) {
    case "magic_matches":
      return `${label}: ${String(p.format ?? "")} · Vencedor: ${String(p.winnerName ?? "")}`;
    case "board_games":
      return `${label}: ${String(p.gameTitle ?? "")}`;
    case "movie_ratings":
      return `${label}: ${String(p.movieTitle ?? "")} — nota ${String(p.rating ?? "")}/10`;
    case "book_club":
      return `${label}: ${String(p.bookTitle ?? "")} (${String(p.author ?? "")}) — nota ${String(p.rating ?? "")}/10`;
    case "sports_scores":
      return `${label} (${String(p.discipline ?? "")}): ${String(p.teamAName ?? "")} ${String(p.teamAScore ?? 0)} x ${String(p.teamBScore ?? 0)} ${String(p.teamBName ?? "")}`;
    case "event_checklist": {
      const items = Array.isArray(p.items) ? p.items : [];
      return `${label}: ${String(p.title ?? "")} (${items.length} itens)`;
    }
    default:
      return `${label}: ${String(p.activity ?? "")} · ${String(p.winnerName ?? "")}`;
  }
}

export function renderConsolidatedStats(
  container: HTMLElement,
  stats: ConsolidatedGroupStats,
): void {
  clear(container);
  container.append(
    el(
      "p",
      "",
      `Sessões consideradas: ${stats.totalSessions} · Registros modulares: ${stats.totalEntries}`,
    ),
  );

  if (stats.winnersBoard.length > 0) {
    container.append(el("strong", "", "Placar geral de vencedores"));
    const ul = el("ul", "item-list");
    for (const w of stats.winnersBoard.slice(0, 8)) {
      ul.append(
        el("li", "list-card", `${w.name} — ${w.wins} vitória(s) (${w.sources.join(", ")})`),
      );
    }
    container.append(ul);
  }

  if (stats.magic.totalMatches > 0) {
    const deckText = stats.magic.topDecks
      .slice(0, 3)
      .map((d) => `${d.deckName} (${d.winRate}%)`)
      .join(" · ");
    container.append(
      el(
        "p",
        "",
        `Magic: ${stats.magic.totalMatches} partida(s)${deckText ? ` · Top decks: ${deckText}` : ""}`,
      ),
    );
  }

  if (stats.boardGames.totalPlays > 0) {
    const gamesText = stats.boardGames.games
      .slice(0, 3)
      .map((g) => `${g.gameTitle} (${g.plays}x)`)
      .join(" · ");
    container.append(
      el("p", "", `Jogos de tabuleiro: ${stats.boardGames.totalPlays} partida(s) · ${gamesText}`),
    );
  }

  if (stats.movies.totalReviews > 0) {
    const top = stats.movies.ranking
      .slice(0, 3)
      .map((m) => `${m.movieTitle} (${m.avgRating}/10)`)
      .join(" · ");
    container.append(el("p", "", `Cinema: ${stats.movies.uniqueMovies} filme(s) · ${top}`));
  }

  if (stats.books.totalReviews > 0) {
    container.append(
      el(
        "p",
        "",
        `Clube do livro: ${stats.books.uniqueBooks} livro(s) · ${stats.books.totalPagesRead} páginas acumuladas`,
      ),
    );
  }

  if (stats.sports.totalMatches > 0) {
    const mvp = stats.sports.mvpLeaderboard[0];
    container.append(
      el(
        "p",
        "",
        `Esportes/e-sports: ${stats.sports.totalMatches} jogo(s)${mvp ? ` · Líder MVP: ${mvp.name} (${mvp.count})` : ""}`,
      ),
    );
  }

  if (stats.eventChecklist.totalLists > 0) {
    container.append(
      el(
        "p",
        "",
        `Checklists: ${stats.eventChecklist.completedItems}/${stats.eventChecklist.totalItems} itens concluídos (${stats.eventChecklist.completionRate}%)`,
      ),
    );
  }
}
