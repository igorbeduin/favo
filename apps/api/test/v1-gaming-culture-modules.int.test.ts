import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { runMigrations } from "../src/db/migrate.js";
import { createDbPool } from "../src/db/pool.js";

const config = loadConfig();
const db = createDbPool(config.databaseUrl);
const app = createApp({ db, config });

async function registerUser(prefix: string) {
  const suffix = randomUUID().slice(0, 8);
  const res = await app.request("/v1/auth/register", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email: `${prefix}.${suffix}@favo.test`,
      handle: `${prefix}_${suffix}`,
      displayName: `Usuário ${prefix}`,
      password: "super-secret-password",
    }),
  });
  expect(res.status).toBe(201);
  return (await res.json()) as { token: string; user: { id: string } };
}

beforeAll(async () => {
  await runMigrations(db);
});

afterAll(async () => {
  await db.end();
});

describe("v1 #14 & #15: gaming, culture, sports, events modules and external catalog autocomplete", () => {
  it("supports Scryfall/BGG/TMDB/Open Library autocomplete and end-to-end entries + stats for all domain modules", async () => {
    const owner = await registerUser("allmod_owner");
    const friend = await registerUser("allmod_friend");

    // External catalog autocomplete (stub mode deterministic + graceful validation)
    for (const [source, query] of [
      ["scryfall", "Atraxa"],
      ["bgg", "Wingspan"],
      ["tmdb", "Parasita"],
      ["open_library", "Dom Casmurro"],
    ] as const) {
      const catRes = await app.request(
        `/v1/catalog/search?source=${source}&q=${encodeURIComponent(query)}`,
        { headers: { authorization: `Bearer ${owner.token}` } },
      );
      expect(catRes.status).toBe(200);
      const body = (await catRes.json()) as {
        source: string;
        items: Array<{ title: string; externalId: string }>;
      };
      expect(body.source).toBe(source);
      expect(body.items.length).toBeGreaterThanOrEqual(1);
    }

    const badSource = await app.request("/v1/catalog/search?source=unknown&q=test", {
      headers: { authorization: `Bearer ${owner.token}` },
    });
    expect(badSource.status).toBe(400);

    // Group with ALL domain modules enabled (testing combinability!)
    const group = (await (
      await app.request("/v1/groups", {
        method: "POST",
        headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          name: "Super Colmeia Multiuso",
          visibility: "closed",
          preset: "magic",
          enabledModules: [
            "magic_matches",
            "board_games",
            "movie_ratings",
            "book_club",
            "sports_scores",
            "event_checklist",
            "winners_board",
            "session_notes",
          ],
        }),
      })
    ).json()) as { id: string };

    await app.request(`/v1/groups/${group.id}/members`, {
      method: "POST",
      headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
      body: JSON.stringify({ userId: friend.user.id, role: "member" }),
    });

    const meetup = (await (
      await app.request(`/v1/groups/${group.id}/meetups`, {
        method: "POST",
        headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          title: "Maratona de Sábado",
          startsAt: "2026-12-12T18:00:00Z",
        }),
      })
    ).json()) as { id: string };

    // #14 Magic: The Gathering match
    expect(
      (
        await app.request(`/v1/meetups/${meetup.id}/module-entries`, {
          method: "POST",
          headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
          body: JSON.stringify({
            moduleKey: "magic_matches",
            payload: {
              format: "commander",
              winnerName: "Igor",
              durationMinutes: 65,
              participants: [
                {
                  playerName: "Igor",
                  deckName: "Atraxa Superfriends",
                  commander: "Atraxa, Praetors' Voice",
                  colors: ["W", "U", "B", "G"],
                },
                {
                  playerName: "Gabi",
                  deckName: "Krenko Goblins",
                  commander: "Krenko, Mob Boss",
                  colors: ["R"],
                },
              ],
            },
          }),
        })
      ).status,
    ).toBe(201);

    // #14 Board game session
    expect(
      (
        await app.request(`/v1/meetups/${meetup.id}/module-entries`, {
          method: "POST",
          headers: { authorization: `Bearer ${friend.token}`, "content-type": "application/json" },
          body: JSON.stringify({
            moduleKey: "board_games",
            payload: {
              gameTitle: "CATAN",
              expansions: ["Navegadores"],
              durationMinutes: 90,
              players: [
                { playerName: "Gabi", score: 10, isWinner: true },
                { playerName: "Igor", score: 8, isWinner: false },
              ],
            },
          }),
        })
      ).status,
    ).toBe(201);

    // #15 Cinema ratings from 2 members
    expect(
      (
        await app.request(`/v1/meetups/${meetup.id}/module-entries`, {
          method: "POST",
          headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
          body: JSON.stringify({
            moduleKey: "movie_ratings",
            payload: {
              movieTitle: "Duna",
              releaseYear: 2021,
              rating: 9,
              containsSpoilers: false,
              wouldRewatch: true,
            },
          }),
        })
      ).status,
    ).toBe(201);

    expect(
      (
        await app.request(`/v1/meetups/${meetup.id}/module-entries`, {
          method: "POST",
          headers: { authorization: `Bearer ${friend.token}`, "content-type": "application/json" },
          body: JSON.stringify({
            moduleKey: "movie_ratings",
            payload: {
              movieTitle: "Duna",
              releaseYear: 2021,
              rating: 8,
              containsSpoilers: true,
              review: "Trilha sonora absurda.",
            },
          }),
        })
      ).status,
    ).toBe(201);

    // #15 Book club entry
    expect(
      (
        await app.request(`/v1/meetups/${meetup.id}/module-entries`, {
          method: "POST",
          headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
          body: JSON.stringify({
            moduleKey: "book_club",
            payload: {
              bookTitle: "Dom Casmurro",
              author: "Machado de Assis",
              pages: 256,
              rating: 9.5,
              favoriteQuote: "Capitu era Capitu.",
              discussionPrompts: ["O narrador é confiável?"],
            },
          }),
        })
      ).status,
    ).toBe(201);

    // #15 Sports & e-sports score
    expect(
      (
        await app.request(`/v1/meetups/${meetup.id}/module-entries`, {
          method: "POST",
          headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
          body: JSON.stringify({
            moduleKey: "sports_scores",
            payload: {
              kind: "in_person",
              discipline: "Vôlei de praia",
              teamAName: "Dupla Mel",
              teamBName: "Dupla Pólen",
              teamAScore: 21,
              teamBScore: 18,
              teamAPlayers: ["Igor", "Gabi"],
              teamBPlayers: ["Léo", "Bia"],
              mvpName: "Gabi",
            },
          }),
        })
      ).status,
    ).toBe(201);

    // #15 Event checklist + live toggle update
    const checklistCreated = (await (
      await app.request(`/v1/meetups/${meetup.id}/module-entries`, {
        method: "POST",
        headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          moduleKey: "event_checklist",
          payload: {
            eventKind: "bar",
            title: "Comes e bebes da maratona",
            participantsCount: 4,
            items: [
              {
                id: "c1",
                label: "Pizza",
                category: "food",
                estimatedCostCents: 12000,
                done: false,
              },
              { id: "c2", label: "Refri", category: "drink", estimatedCostCents: 4000, done: true },
            ],
          },
        }),
      })
    ).json()) as { id: string };

    expect(
      (
        await app.request(`/v1/meetups/${meetup.id}/module-entries/${checklistCreated.id}`, {
          method: "PATCH",
          headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
          body: JSON.stringify({
            payload: {
              eventKind: "bar",
              title: "Comes e bebes da maratona",
              participantsCount: 4,
              items: [
                {
                  id: "c1",
                  label: "Pizza",
                  category: "food",
                  estimatedCostCents: 12000,
                  done: true,
                },
                {
                  id: "c2",
                  label: "Refri",
                  category: "drink",
                  estimatedCostCents: 4000,
                  done: true,
                },
              ],
            },
          }),
        })
      ).status,
    ).toBe(200);

    // Verify consolidated stats across all modules
    const statsRes = await app.request(`/v1/groups/${group.id}/stats`, {
      headers: { authorization: `Bearer ${friend.token}` },
    });
    expect(statsRes.status).toBe(200);
    const { stats } = (await statsRes.json()) as {
      stats: {
        totalEntries: number;
        magic: { totalMatches: number; topDecks: Array<{ deckName: string; winRate: number }> };
        boardGames: { totalPlays: number; games: Array<{ gameTitle: string; topWinner: string }> };
        movies: { ranking: Array<{ movieTitle: string; avgRating: number; reviewsCount: number }> };
        books: { totalPagesRead: number };
        sports: { byKind: { in_person: number }; mvpLeaderboard: Array<{ name: string }> };
        eventChecklist: { completionRate: number; totalEstimatedCostCents: number };
      };
    };

    expect(stats.totalEntries).toBe(7);
    expect(stats.magic.totalMatches).toBe(1);
    expect(stats.magic.topDecks[0]).toMatchObject({
      deckName: "Atraxa Superfriends",
      winRate: 100,
    });
    expect(stats.boardGames.games[0]).toMatchObject({ gameTitle: "CATAN", topWinner: "Gabi" });
    expect(stats.movies.ranking[0]).toMatchObject({
      movieTitle: "Duna",
      avgRating: 8.5,
      reviewsCount: 2,
    });
    expect(stats.books.totalPagesRead).toBe(256);
    expect(stats.sports.byKind.in_person).toBe(1);
    expect(stats.sports.mvpLeaderboard[0]?.name).toBe("Gabi");
    expect(stats.eventChecklist).toMatchObject({
      completionRate: 100,
      totalEstimatedCostCents: 16000,
    });
  });
});
