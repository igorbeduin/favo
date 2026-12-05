import type { GroupPreset, ModuleKey } from "./schemas.js";

export type CatalogSource = "scryfall" | "bgg" | "tmdb" | "open_library";

export const ENTRY_MODULE_KEYS: readonly ModuleKey[] = [
  "winners_board",
  "magic_matches",
  "board_games",
  "movie_ratings",
  "book_club",
  "sports_scores",
  "event_checklist",
];

export interface ModuleDefinition {
  key: ModuleKey;
  category: "core" | "gaming" | "culture" | "sports" | "events";
  namePtBr: string;
  nameEn: string;
  descriptionPtBr: string;
  supportsEntries: boolean;
  externalCatalog: CatalogSource | null;
}

export const MODULE_CATALOG: Record<ModuleKey, ModuleDefinition> = {
  session_minutes: {
    key: "session_minutes",
    category: "core",
    namePtBr: "Ata colaborativa da sessão",
    nameEn: "Collaborative session minutes",
    descriptionPtBr: "Registro coletivo em Markdown das decisões, destaques e pauta do encontro.",
    supportsEntries: false,
    externalCatalog: null,
  },
  session_notes: {
    key: "session_notes",
    category: "core",
    namePtBr: "Notas da sessão (grupo e privada)",
    nameEn: "Session notes (group & private)",
    descriptionPtBr: "Anotações individuais visíveis ao grupo ou privadas para cada participante.",
    supportsEntries: false,
    externalCatalog: null,
  },
  winners_board: {
    key: "winners_board",
    category: "core",
    namePtBr: "Placar de vencedores",
    nameEn: "Winners board",
    descriptionPtBr: "Ranking consolidado de vencedores ao longo de todas as sessões do grupo.",
    supportsEntries: true,
    externalCatalog: null,
  },
  magic_matches: {
    key: "magic_matches",
    category: "gaming",
    namePtBr: "Magic: The Gathering",
    nameEn: "Magic: The Gathering",
    descriptionPtBr: "Partidas, formatos, decks/comandantes, tempos e histórico de confrontos.",
    supportsEntries: true,
    externalCatalog: "scryfall",
  },
  board_games: {
    key: "board_games",
    category: "gaming",
    namePtBr: "Jogos de tabuleiro",
    nameEn: "Board games",
    descriptionPtBr: "Jogos jogados na sessão, pontuações, expansões, tempo e vencedores.",
    supportsEntries: true,
    externalCatalog: "bgg",
  },
  movie_ratings: {
    key: "movie_ratings",
    category: "culture",
    namePtBr: "Cinema e avaliações de filmes",
    nameEn: "Cinema & movie ratings",
    descriptionPtBr: "Notas de 0 a 10, resenhas com alerta de spoiler e filmografia do grupo.",
    supportsEntries: true,
    externalCatalog: "tmdb",
  },
  book_club: {
    key: "book_club",
    category: "culture",
    namePtBr: "Clube do livro",
    nameEn: "Book club",
    descriptionPtBr: "Livro da sessão, páginas, nota, citações favoritas e tópicos de debate.",
    supportsEntries: true,
    externalCatalog: "open_library",
  },
  sports_scores: {
    key: "sports_scores",
    category: "sports",
    namePtBr: "Esportes e e-sports",
    nameEn: "Sports & e-sports",
    descriptionPtBr: "Times, placares, presença dos jogadores, MVP e histórico por modalidade.",
    supportsEntries: true,
    externalCatalog: null,
  },
  event_checklist: {
    key: "event_checklist",
    category: "events",
    namePtBr: "Checklist e divisão de itens",
    nameEn: "Event checklist & split",
    descriptionPtBr:
      "Lista de quem leva o quê e divisão de custos para aniversários, bares e piqueniques.",
    supportsEntries: true,
    externalCatalog: null,
  },
};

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
    defaultModules: ["event_checklist", "session_notes"],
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
 * Resolve os módulos efetivos de um encontro: se o encontro tiver override próprio, usa-o;
 * caso contrário herda os módulos ativos do grupo.
 */
export function resolveMeetupEffectiveModules(
  groupModules: readonly ModuleKey[],
  meetupOverride?: readonly ModuleKey[] | null,
): ModuleKey[] {
  if (meetupOverride && meetupOverride.length > 0) {
    return Array.from(new Set(meetupOverride));
  }
  return Array.from(new Set(groupModules));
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
