import type { GroupPreset, ModuleKey } from "./schemas.js";

export interface PresetDefinition {
  key: GroupPreset;
  slug: string;
  defaultModules: readonly ModuleKey[];
  beeScene: string;
}

export const GROUP_PRESETS: Record<GroupPreset, PresetDefinition> = {
  custom: {
    key: "custom",
    slug: "personalizado",
    defaultModules: ["session_minutes", "session_notes"],
    beeScene: "sofa-hive",
  },
  magic: {
    key: "magic",
    slug: "magic-the-gathering",
    defaultModules: ["magic_matches", "winners_board", "session_notes"],
    beeScene: "magic-table",
  },
  board_games: {
    key: "board_games",
    slug: "jogos-de-tabuleiro",
    defaultModules: ["board_games", "winners_board", "session_notes"],
    beeScene: "boardgame-table",
  },
  sports: {
    key: "sports",
    slug: "esportes-presenciais",
    defaultModules: ["sports_scores", "winners_board", "session_notes"],
    beeScene: "sports-court",
  },
  esports: {
    key: "esports",
    slug: "e-sports",
    defaultModules: ["sports_scores", "winners_board", "session_notes"],
    beeScene: "esports-room",
  },
  cinema: {
    key: "cinema",
    slug: "cinema",
    defaultModules: ["movie_ratings", "session_notes"],
    beeScene: "cinema-couch",
  },
  book_club: {
    key: "book_club",
    slug: "clube-do-livro",
    defaultModules: ["book_club", "session_minutes", "session_notes"],
    beeScene: "reading-niche",
  },
  birthday_event: {
    key: "birthday_event",
    slug: "aniversarios-e-eventos",
    defaultModules: ["event_checklist", "session_notes"],
    beeScene: "party-niche",
  },
  bars: {
    key: "bars",
    slug: "bares",
    defaultModules: ["session_notes"],
    beeScene: "bar-counter",
  },
  picnic: {
    key: "picnic",
    slug: "piqueniques",
    defaultModules: ["event_checklist", "session_notes"],
    beeScene: "picnic-blanket",
  },
  meetings: {
    key: "meetings",
    slug: "reunioes",
    defaultModules: ["session_minutes", "session_notes"],
    beeScene: "meeting-table",
  },
};

export function resolveInitialModules(
  preset: GroupPreset,
  explicitModules?: readonly ModuleKey[],
): ModuleKey[] {
  if (explicitModules && explicitModules.length > 0) {
    return Array.from(new Set(explicitModules));
  }
  return [...GROUP_PRESETS[preset].defaultModules];
}

/**
 * Une os módulos ativos de dois grupos durante uma mesclagem (ADR 004),
 * preservando ordem determinística e sem duplicatas.
 */
export function mergeEnabledModules(
  modulesA: readonly ModuleKey[],
  modulesB: readonly ModuleKey[],
): ModuleKey[] {
  return Array.from(new Set([...modulesA, ...modulesB]));
}
