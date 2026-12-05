import { z } from "zod";

export const localeSchema = z.enum(["pt-BR", "en"]);
export type Locale = z.infer<typeof localeSchema>;

export const themePreferenceSchema = z.enum(["system", "light", "dark"]);
export type ThemePreference = z.infer<typeof themePreferenceSchema>;

export const handleSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(30)
  .regex(
    /^[a-z0-9][a-z0-9._-]*[a-z0-9]$/,
    "Handle deve usar letras minúsculas, números, ., _ ou -",
  );

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  handle: handleSchema,
  displayName: z.string().trim().min(2).max(80),
  password: z.string().min(8).max(128),
  locale: localeSchema.default("pt-BR"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(128),
});

export const updateProfileSchema = z
  .object({
    displayName: z.string().trim().min(2).max(80).optional(),
    locale: localeSchema.optional(),
    themePreference: themePreferenceSchema.optional(),
  })
  .refine(
    (data) =>
      data.displayName !== undefined ||
      data.locale !== undefined ||
      data.themePreference !== undefined,
    { message: "Informe ao menos um campo para atualizar" },
  );

export const friendRequestSchema = z.object({
  targetHandle: handleSchema,
});

export const friendRespondSchema = z.object({
  action: z.enum(["accept", "decline", "block"]),
});

export const createFriendInviteSchema = z.object({
  maxUses: z.number().int().min(1).max(100).default(10),
  expiresInHours: z
    .number()
    .int()
    .min(1)
    .max(24 * 30)
    .default(24 * 7),
});

export const groupVisibilitySchema = z.enum(["closed", "open"]);
export const openJoinModeSchema = z.enum(["instant", "approval"]);
export const moduleKeySchema = z.enum([
  "session_minutes",
  "session_notes",
  "winners_board",
  "magic_matches",
  "board_games",
  "movie_ratings",
  "book_club",
  "sports_scores",
  "event_checklist",
]);
export type ModuleKey = z.infer<typeof moduleKeySchema>;

export const groupPresetSchema = z.enum([
  "custom",
  "magic",
  "board_games",
  "sports",
  "esports",
  "cinema",
  "book_club",
  "birthday_event",
  "bars",
  "picnic",
  "meetings",
]);
export type GroupPreset = z.infer<typeof groupPresetSchema>;

export const createGroupSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    description: z.string().trim().max(500).default(""),
    visibility: groupVisibilitySchema,
    openJoinMode: openJoinModeSchema.default("approval"),
    isPublicListing: z.boolean().default(false),
    preset: groupPresetSchema.default("custom"),
    enabledModules: z.array(moduleKeySchema).optional(),
  })
  .refine((data) => data.visibility === "open" || !data.isPublicListing, {
    message: "Apenas grupos abertos podem ativar listagem pública para SEO",
    path: ["isPublicListing"],
  });

export const presignAttachmentSchema = z.object({
  filename: z.string().trim().min(1).max(180),
  mimeType: z.enum([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/avif",
    "application/pdf",
    "text/plain",
  ]),
  sizeBytes: z
    .number()
    .int()
    .min(1)
    .max(20 * 1024 * 1024),
  purpose: z.enum(["group_cover", "chat_attachment", "meetup_memory"]),
});

export const postMessageSchema = z
  .object({
    meetupId: z.string().uuid().nullable().optional(),
    body: z.string().trim().max(4000).default(""),
    attachmentId: z.string().uuid().nullable().optional(),
  })
  .refine((data) => data.body.length > 0 || Boolean(data.attachmentId), {
    message: "A mensagem precisa de texto ou anexo",
  });

export const createPlaceSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    privacy: z.enum(["public", "private"]),
    ownerGroupId: z.string().uuid().nullable().optional(),
    provider: z.enum(["manual", "google_places", "apple_maps", "osm"]).default("manual"),
    providerPlaceId: z.string().trim().max(200).nullable().optional(),
    formattedAddress: z.string().trim().max(300).default(""),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    category: z.string().trim().max(60).default("other"),
  })
  .refine((data) => data.privacy === "public" || Boolean(data.ownerGroupId), {
    message: "Locais privados precisam pertencer a um grupo (ownerGroupId)",
    path: ["ownerGroupId"],
  });

export const createMeetupSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).default(""),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime().nullable().optional(),
  selectedPlaceId: z.string().uuid().nullable().optional(),
  votingClosesAt: z.string().datetime().nullable().optional(),
  enabledModules: z.array(moduleKeySchema).nullable().optional(),
});

export const upsertRsvpSchema = z.object({
  status: z.enum(["going", "maybe", "not_going"]),
});

export const addMemberSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(["admin", "member"]).default("member"),
});

export const updateCoverSchema = z.object({
  attachmentId: z.string().uuid(),
});

export const createProposalSchema = z.object({
  placeId: z.string().uuid(),
  note: z.string().trim().max(300).default(""),
});

export const closeVotingSchema = z.object({
  tiebreakProposalId: z.string().uuid().nullable().optional(),
});

export const createPlaceNoteSchema = z
  .object({
    scope: z.enum(["group", "personal"]),
    groupId: z.string().uuid().nullable().optional(),
    sentiment: z.enum(["positive", "neutral", "warning", "avoid"]).nullable().optional(),
    body: z.string().trim().min(1).max(2000),
  })
  .refine((data) => (data.scope === "group" ? Boolean(data.groupId) : !data.groupId), {
    message: "Notas de grupo exigem groupId; notas pessoais não podem informar groupId",
  });

export const upsertMinutesSchema = z.object({
  bodyMarkdown: z.string().max(20_000),
});

export const upsertSessionNoteSchema = z.object({
  visibility: z.enum(["group", "private"]),
  body: z.string().trim().min(1).max(5000),
});

export const createGroupMergeProposalSchema = z
  .object({
    sourceGroupAId: z.string().uuid(),
    sourceGroupBId: z.string().uuid(),
    newName: z.string().trim().min(2).max(80),
    newDescription: z.string().trim().max(500).default(""),
    newVisibility: groupVisibilitySchema.default("closed"),
    newOpenJoinMode: openJoinModeSchema.default("approval"),
    newIsPublicListing: z.boolean().default(false),
    newPreset: groupPresetSchema.default("custom"),
    newEnabledModules: z.array(moduleKeySchema).min(1).max(20).optional(),
    coverSource: z.enum(["none", "group_a", "group_b"]).default("none"),
    executeImmediately: z.boolean().default(true),
  })
  .refine((data) => data.sourceGroupAId !== data.sourceGroupBId, {
    message: "Não é possível mesclar um grupo com ele mesmo",
    path: ["sourceGroupBId"],
  })
  .refine((data) => data.newVisibility === "open" || !data.newIsPublicListing, {
    message: "Apenas grupos abertos podem ativar listagem pública para SEO",
    path: ["newIsPublicListing"],
  });

export const respondGroupMergeProposalSchema = z.object({
  action: z.enum(["approve", "reject", "cancel"]),
});
