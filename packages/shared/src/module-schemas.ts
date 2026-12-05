import { z } from "zod";
import { groupPresetSchema, moduleKeySchema } from "./schemas.js";

export const updateGroupModulesSchema = z.object({
  preset: groupPresetSchema.optional(),
  enabledModules: z.array(moduleKeySchema).min(1).max(20),
});

export const updateMeetupModulesSchema = z.object({
  enabledModules: z.array(moduleKeySchema).min(1).max(20).nullable(),
});

export const winnersBoardPayloadSchema = z.object({
  activity: z.string().trim().min(1).max(120),
  winnerName: z.string().trim().min(1).max(80),
  winnerUserId: z.string().uuid().nullable().optional(),
  score: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const magicColorSchema = z.enum(["W", "U", "B", "R", "G", "C"]);

export const magicParticipantSchema = z.object({
  playerName: z.string().trim().min(1).max(80),
  userId: z.string().uuid().nullable().optional(),
  deckName: z.string().trim().min(1).max(120),
  commander: z.string().trim().max(120).optional(),
  colors: z.array(magicColorSchema).max(6).optional(),
  externalCardId: z.string().trim().max(120).optional(),
  placement: z.number().int().min(1).max(16).optional(),
});

export const magicMatchPayloadSchema = z.object({
  format: z.enum([
    "commander",
    "standard",
    "modern",
    "pauper",
    "draft",
    "sealed",
    "pioneer",
    "legacy",
    "kitchen_table",
  ]),
  winnerName: z.string().trim().min(1).max(80),
  winnerUserId: z.string().uuid().nullable().optional(),
  durationMinutes: z.number().int().min(1).max(1440).optional(),
  participants: z.array(magicParticipantSchema).min(2).max(16),
  notes: z.string().trim().max(2000).optional(),
});

export const boardGamePlayerSchema = z.object({
  playerName: z.string().trim().min(1).max(80),
  userId: z.string().uuid().nullable().optional(),
  score: z.number().min(-100000).max(1000000).optional(),
  isWinner: z.boolean().default(false),
});

export const boardGamePayloadSchema = z.object({
  gameTitle: z.string().trim().min(1).max(140),
  externalGameId: z.string().trim().max(120).optional(),
  expansions: z.array(z.string().trim().min(1).max(120)).max(10).optional(),
  durationMinutes: z.number().int().min(1).max(1440).optional(),
  cooperative: z.boolean().default(false),
  cooperativeWon: z.boolean().optional(),
  players: z.array(boardGamePlayerSchema).min(1).max(20),
  notes: z.string().trim().max(2000).optional(),
});

export const movieRatingPayloadSchema = z.object({
  movieTitle: z.string().trim().min(1).max(180),
  releaseYear: z.number().int().min(1888).max(2100).optional(),
  director: z.string().trim().max(120).optional(),
  externalMovieId: z.string().trim().max(120).optional(),
  rating: z.number().min(0).max(10),
  review: z.string().trim().max(3000).optional(),
  containsSpoilers: z.boolean().default(false),
  wouldRewatch: z.boolean().optional(),
});

export const bookClubPayloadSchema = z.object({
  bookTitle: z.string().trim().min(1).max(200),
  author: z.string().trim().min(1).max(140),
  externalBookId: z.string().trim().max(120).optional(),
  pages: z.number().int().min(1).max(20000).optional(),
  chaptersDiscussed: z.string().trim().max(120).optional(),
  rating: z.number().min(0).max(10),
  review: z.string().trim().max(3000).optional(),
  favoriteQuote: z.string().trim().max(1000).optional(),
  discussionPrompts: z.array(z.string().trim().min(1).max(240)).max(10).optional(),
});

export const sportsScorePayloadSchema = z.object({
  kind: z.enum(["in_person", "esports"]),
  discipline: z.string().trim().min(1).max(100),
  teamAName: z.string().trim().min(1).max(80),
  teamBName: z.string().trim().min(1).max(80),
  teamAScore: z.number().int().min(0).max(9999),
  teamBScore: z.number().int().min(0).max(9999),
  teamAPlayers: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
  teamBPlayers: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
  mvpName: z.string().trim().max(80).optional(),
  durationMinutes: z.number().int().min(1).max(1440).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const eventChecklistItemSchema = z.object({
  id: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(160),
  category: z.enum(["food", "drink", "gear", "task", "other"]).default("other"),
  assignedToName: z.string().trim().max(80).optional(),
  estimatedCostCents: z.number().int().min(0).max(100_000_000).optional(),
  done: z.boolean().default(false),
});

export const eventChecklistPayloadSchema = z.object({
  eventKind: z.enum(["birthday", "bar", "picnic", "meeting", "other"]),
  title: z.string().trim().min(1).max(140),
  participantsCount: z.number().int().min(1).max(500).optional(),
  items: z.array(eventChecklistItemSchema).min(1).max(100),
  highlights: z.string().trim().max(2000).optional(),
});

export const createModuleEntrySchema = z.discriminatedUnion("moduleKey", [
  z.object({ moduleKey: z.literal("winners_board"), payload: winnersBoardPayloadSchema }),
  z.object({ moduleKey: z.literal("magic_matches"), payload: magicMatchPayloadSchema }),
  z.object({ moduleKey: z.literal("board_games"), payload: boardGamePayloadSchema }),
  z.object({ moduleKey: z.literal("movie_ratings"), payload: movieRatingPayloadSchema }),
  z.object({ moduleKey: z.literal("book_club"), payload: bookClubPayloadSchema }),
  z.object({ moduleKey: z.literal("sports_scores"), payload: sportsScorePayloadSchema }),
  z.object({ moduleKey: z.literal("event_checklist"), payload: eventChecklistPayloadSchema }),
]);

export type EntryModuleKey = z.infer<typeof createModuleEntrySchema>["moduleKey"];
export type CreateModuleEntryInput = z.infer<typeof createModuleEntrySchema>;
export type WinnersBoardPayload = z.infer<typeof winnersBoardPayloadSchema>;
export type MagicMatchPayload = z.infer<typeof magicMatchPayloadSchema>;
export type BoardGamePayload = z.infer<typeof boardGamePayloadSchema>;
export type MovieRatingPayload = z.infer<typeof movieRatingPayloadSchema>;
export type BookClubPayload = z.infer<typeof bookClubPayloadSchema>;
export type SportsScorePayload = z.infer<typeof sportsScorePayloadSchema>;
export type EventChecklistPayload = z.infer<typeof eventChecklistPayloadSchema>;

export const ENTRY_MODULE_KEYS: readonly EntryModuleKey[] = [
  "winners_board",
  "magic_matches",
  "board_games",
  "movie_ratings",
  "book_club",
  "sports_scores",
  "event_checklist",
];

export function validateModulePayload(moduleKey: string, payload: unknown) {
  return createModuleEntrySchema.safeParse({ moduleKey, payload });
}
