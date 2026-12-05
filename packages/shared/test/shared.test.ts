import { describe, expect, it } from "vitest";
import {
  GROUP_PRESETS,
  MODULE_CATALOG,
  SITE_DICTIONARY,
  buildNavigationLinks,
  computeChecklistSplit,
  consolidateGroupStats,
  createGroupSchema,
  createPlaceSchema,
  mergeEnabledModules,
  redactPlaceForViewer,
  resolveInitialModules,
  resolveMeetupEffectiveModules,
  tallyPlaceVotes,
  validateModulePayload,
} from "../src/index.js";

describe("maps & place privacy (ADR 002)", () => {
  it("builds navigation deep links for Google Maps, Apple Maps and Waze", () => {
    const links = buildNavigationLinks(
      { latitude: -15.793889, longitude: -47.882778 },
      "Bar Central",
    );
    expect(links.googleMaps).toContain("-15.793889,-47.882778");
    expect(links.appleMaps).toContain("ll=-15.793889,-47.882778");
    expect(links.appleMaps).toContain("q=Bar%20Central");
    expect(links.waze).toBe("https://waze.com/ul?ll=-15.793889,-47.882778&navigate=yes");
  });

  it("hides address, coordinates and navigation for private places when viewer is unauthorized", () => {
    const privateHome = {
      id: "11111111-1111-1111-1111-111111111111",
      name: "Casa do João",
      privacy: "private" as const,
      ownerGroupId: "22222222-2222-2222-2222-222222222222",
      provider: "manual" as const,
      providerPlaceId: null,
      formattedAddress: "SQN 308 Bloco A, Brasília",
      latitude: -15.76,
      longitude: -47.88,
      category: "home",
    };

    const hidden = redactPlaceForViewer(privateHome, false);
    expect(hidden.addressHidden).toBe(true);
    expect(hidden.formattedAddress).toBeNull();
    expect(hidden.latitude).toBeNull();
    expect(hidden.longitude).toBeNull();
    expect(hidden.navigation).toBeNull();

    const visible = redactPlaceForViewer(privateHome, true);
    expect(visible.addressHidden).toBe(false);
    expect(visible.formattedAddress).toBe("SQN 308 Bloco A, Brasília");
    expect(visible.navigation?.waze).toContain("-15.760000,-47.880000");
  });

  it("rejects private places without ownerGroupId", () => {
    const result = createPlaceSchema.safeParse({
      name: "Casa sem grupo",
      privacy: "private",
      latitude: -15.79,
      longitude: -47.88,
    });
    expect(result.success).toBe(false);
  });
});

describe("multi-choice voting tally", () => {
  it("counts unique votes per proposal and detects clear winner", () => {
    const summary = tallyPlaceVotes([
      {
        proposalId: "p1",
        placeId: "place-1",
        voterUserIds: ["u1", "u2", "u2"],
        createdAtIso: "2026-12-04T18:00:00Z",
      },
      {
        proposalId: "p2",
        placeId: "place-2",
        voterUserIds: ["u1", "u2", "u3"],
        createdAtIso: "2026-12-04T18:05:00Z",
      },
    ]);

    expect(summary.isTie).toBe(false);
    expect(summary.winnerProposalId).toBe("p2");
    expect(summary.tallies[0]?.votes).toBe(3);
    expect(summary.tallies[1]?.votes).toBe(2);
  });

  it("signals tie and respects organizer tiebreak only among tied leaders", () => {
    const proposals = [
      {
        proposalId: "p1",
        placeId: "pl1",
        voterUserIds: ["u1", "u2"],
        createdAtIso: "2026-12-04T18:00:00Z",
      },
      {
        proposalId: "p2",
        placeId: "pl2",
        voterUserIds: ["u2", "u3"],
        createdAtIso: "2026-12-04T18:01:00Z",
      },
      {
        proposalId: "p3",
        placeId: "pl3",
        voterUserIds: ["u4"],
        createdAtIso: "2026-12-04T18:02:00Z",
      },
    ];

    const unresolved = tallyPlaceVotes(proposals);
    expect(unresolved.isTie).toBe(true);
    expect(unresolved.winnerProposalId).toBeNull();

    const invalidTiebreak = tallyPlaceVotes(proposals, "p3");
    expect(invalidTiebreak.winnerProposalId).toBeNull();

    const resolved = tallyPlaceVotes(proposals, "p2");
    expect(resolved.isTie).toBe(true);
    expect(resolved.winnerProposalId).toBe("p2");
  });
});

describe("group presets, schemas and module merging", () => {
  it("prevents closed groups from enabling public SEO listing", () => {
    const result = createGroupSchema.safeParse({
      name: "Mesa Secreta",
      visibility: "closed",
      isPublicListing: true,
    });
    expect(result.success).toBe(false);
  });

  it("resolves preset modules and unions modules on group merge", () => {
    const magicModules = resolveInitialModules("magic");
    const bookModules = resolveInitialModules("book_club");
    expect(magicModules).toContain("magic_matches");
    expect(GROUP_PRESETS.book_club.defaultModules).toContain("book_club");

    const merged = mergeEnabledModules(magicModules, bookModules);
    expect(merged).toEqual(
      expect.arrayContaining([
        "magic_matches",
        "winners_board",
        "book_club",
        "session_minutes",
        "session_notes",
      ]),
    );
    expect(new Set(merged).size).toBe(merged.length);
  });

  it("ships complete pt-BR and en i18n dictionaries", () => {
    expect(SITE_DICTIONARY["pt-BR"].useCases.length).toBeGreaterThanOrEqual(6);
    expect(SITE_DICTIONARY.en.brandName).toBe("Favo");
  });

  it("exposes full module catalog, resolves per-meetup overrides and consolidates cross-session stats (#13)", () => {
    expect(Object.keys(MODULE_CATALOG)).toHaveLength(9);
    expect(resolveMeetupEffectiveModules(["magic_matches", "winners_board"], null)).toEqual([
      "magic_matches",
      "winners_board",
    ]);
    expect(
      resolveMeetupEffectiveModules(["magic_matches"], ["movie_ratings", "session_notes"]),
    ).toEqual(["movie_ratings", "session_notes"]);

    const invalid = validateModulePayload("magic_matches", { format: "commander", winnerName: "" });
    expect(invalid.success).toBe(false);

    const stats = consolidateGroupStats(
      [
        {
          id: "e1",
          meetupId: "m1",
          moduleKey: "winners_board",
          payload: { activity: "Catan", winnerName: "Igor", score: "10 pts" },
          createdAt: "2026-12-05T00:00:00Z",
        },
        {
          id: "e2",
          meetupId: "m2",
          moduleKey: "winners_board",
          payload: { activity: "Truco", winnerName: "Igor" },
          createdAt: "2026-12-05T01:00:00Z",
        },
        {
          id: "e3",
          meetupId: "m2",
          moduleKey: "winners_board",
          payload: { activity: "Catan", winnerName: "Gabi" },
          createdAt: "2026-12-05T02:00:00Z",
        },
      ],
      2,
    );

    expect(stats.totalSessions).toBe(2);
    expect(stats.totalEntries).toBe(3);
    expect(stats.winnersBoard[0]).toEqual({
      name: "Igor",
      wins: 2,
      sources: ["Catan", "Truco"],
    });
    expect(stats.winnersBoard[1]?.name).toBe("Gabi");
  });

  it("aggregates Magic, board games, cinema, book club, sports/e-sports and event checklists (#14, #15)", () => {
    const split = computeChecklistSplit({
      eventKind: "picnic",
      title: "Piquenique no Parque da Cidade",
      participantsCount: 4,
      items: [
        {
          id: "i1",
          label: "Frutas e queijos",
          category: "food",
          estimatedCostCents: 12000,
          done: true,
        },
        { id: "i2", label: "Sucos", category: "drink", estimatedCostCents: 4000, done: false },
      ],
    });
    expect(split).toEqual({ totalCents: 16000, participantsCount: 4, perPersonCents: 4000 });

    const stats = consolidateGroupStats(
      [
        {
          id: "m1",
          meetupId: "mt1",
          moduleKey: "magic_matches",
          payload: {
            format: "commander",
            winnerName: "Igor",
            durationMinutes: 75,
            participants: [
              { playerName: "Igor", deckName: "Atraxa Superfriends", commander: "Atraxa" },
              { playerName: "Léo", deckName: "Krenko Goblins", commander: "Krenko" },
            ],
          },
          createdAt: "2026-12-05T20:00:00Z",
        },
        {
          id: "b1",
          meetupId: "mt1",
          moduleKey: "board_games",
          payload: {
            gameTitle: "Wingspan",
            durationMinutes: 60,
            players: [
              { playerName: "Gabi", score: 88, isWinner: true },
              { playerName: "Igor", score: 74, isWinner: false },
            ],
          },
          createdAt: "2026-12-05T21:00:00Z",
        },
        {
          id: "mv1",
          meetupId: "mt2",
          moduleKey: "movie_ratings",
          payload: { movieTitle: "Parasita", releaseYear: 2019, rating: 9.5, wouldRewatch: true },
          createdAt: "2026-12-06T20:00:00Z",
        },
        {
          id: "mv2",
          meetupId: "mt2",
          moduleKey: "movie_ratings",
          payload: { movieTitle: "Parasita", releaseYear: 2019, rating: 8.5, wouldRewatch: true },
          createdAt: "2026-12-06T20:05:00Z",
        },
        {
          id: "bk1",
          meetupId: "mt3",
          moduleKey: "book_club",
          payload: {
            bookTitle: "Dom Casmurro",
            author: "Machado de Assis",
            pages: 256,
            rating: 9,
            favoriteQuote: "Olhos de cigana oblíqua e dissimulada.",
          },
          createdAt: "2026-12-07T20:00:00Z",
        },
        {
          id: "sp1",
          meetupId: "mt4",
          moduleKey: "sports_scores",
          payload: {
            kind: "esports",
            discipline: "Rocket League",
            teamAName: "Abelhas Azuis",
            teamBName: "Vespas",
            teamAScore: 4,
            teamBScore: 2,
            teamAPlayers: ["Igor", "Caio"],
            teamBPlayers: ["Rafa", "Bia"],
            mvpName: "Igor",
          },
          createdAt: "2026-12-08T20:00:00Z",
        },
        {
          id: "ev1",
          meetupId: "mt5",
          moduleKey: "event_checklist",
          payload: {
            eventKind: "birthday",
            title: "Niver da Gabi",
            participantsCount: 5,
            items: [
              { id: "1", label: "Bolo", category: "food", estimatedCostCents: 15000, done: true },
              { id: "2", label: "Velas", category: "gear", estimatedCostCents: 2000, done: false },
            ],
          },
          createdAt: "2026-12-09T20:00:00Z",
        },
      ],
      5,
    );

    expect(stats.magic.totalMatches).toBe(1);
    expect(stats.magic.topDecks[0]).toEqual({
      deckName: "Atraxa Superfriends",
      plays: 1,
      wins: 1,
      winRate: 100,
    });
    expect(stats.magic.matchups[0]?.decks).toHaveLength(2);
    expect(stats.boardGames.games[0]).toMatchObject({
      gameTitle: "Wingspan",
      avgScore: 81,
      highScore: 88,
      topWinner: "Gabi",
    });
    expect(stats.movies.ranking[0]).toMatchObject({
      movieTitle: "Parasita",
      avgRating: 9,
      reviewsCount: 2,
      rewatchYesCount: 2,
    });
    expect(stats.books.totalPagesRead).toBe(256);
    expect(stats.books.readingList[0]?.quotesCount).toBe(1);
    expect(stats.sports.byKind.esports).toBe(1);
    expect(stats.sports.teamRecords[0]).toMatchObject({ teamName: "Abelhas Azuis", wins: 1 });
    expect(stats.sports.mvpLeaderboard[0]).toEqual({ name: "Igor", count: 1 });
    expect(stats.eventChecklist).toMatchObject({
      totalLists: 1,
      totalItems: 2,
      completedItems: 1,
      completionRate: 50,
      totalEstimatedCostCents: 17000,
    });
  });
});
