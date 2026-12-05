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

describe("v1 #16: non-destructive 3rd-group merge, dual-admin governance and unified lineage", () => {
  it("runs two-admin approval, creates a 3rd group, archives A & B as readonly and unifies history/places/stats", async () => {
    const adminA = await registerUser("merge_a");
    const adminB = await registerUser("merge_b");
    const memberOnlyB = await registerUser("merge_mb");

    // Group A (Magic)
    const groupA = (await (
      await app.request("/v1/groups", {
        method: "POST",
        headers: { authorization: `Bearer ${adminA.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          name: "Mesa de Magic Norte",
          visibility: "closed",
          preset: "magic",
        }),
      })
    ).json()) as { id: string };

    // Group B (Board games)
    const groupB = (await (
      await app.request("/v1/groups", {
        method: "POST",
        headers: { authorization: `Bearer ${adminB.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          name: "Tabuleiro Sul",
          visibility: "closed",
          preset: "board_games",
        }),
      })
    ).json()) as { id: string };

    await app.request(`/v1/groups/${groupB.id}/members`, {
      method: "POST",
      headers: { authorization: `Bearer ${adminB.token}`, "content-type": "application/json" },
      body: JSON.stringify({ userId: memberOnlyB.user.id, role: "member" }),
    });

    // Private home owned by Group A + group place note
    const homeA = (await (
      await app.request("/v1/places", {
        method: "POST",
        headers: { authorization: `Bearer ${adminA.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          name: "Casa do Admin A",
          privacy: "private",
          ownerGroupId: groupA.id,
          formattedAddress: "SQN 102 Bloco B, Brasília",
          latitude: -15.76,
          longitude: -47.88,
          category: "home",
        }),
      })
    ).json()) as { id: string };

    await app.request(`/v1/places/${homeA.id}/notes`, {
      method: "POST",
      headers: { authorization: `Bearer ${adminA.token}`, "content-type": "application/json" },
      body: JSON.stringify({
        scope: "group",
        groupId: groupA.id,
        sentiment: "positive",
        body: "Mesa grande para 4 pods de Commander.",
      }),
    });

    // Public cafe used by Group B
    const cafeB = (await (
      await app.request("/v1/places", {
        method: "POST",
        headers: { authorization: `Bearer ${adminB.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          name: "Luderia Central",
          privacy: "public",
          formattedAddress: "CLS 405, Brasília",
          latitude: -15.81,
          longitude: -47.9,
          category: "cafe",
        }),
      })
    ).json()) as { id: string };

    // Meetup + Magic match + minutes in Group A
    const meetupA = (await (
      await app.request(`/v1/groups/${groupA.id}/meetups`, {
        method: "POST",
        headers: { authorization: `Bearer ${adminA.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          title: "Commander na Casa A",
          startsAt: "2026-12-01T20:00:00Z",
          selectedPlaceId: homeA.id,
        }),
      })
    ).json()) as { id: string };

    await app.request(`/v1/meetups/${meetupA.id}/minutes`, {
      method: "PUT",
      headers: { authorization: `Bearer ${adminA.token}`, "content-type": "application/json" },
      body: JSON.stringify({ bodyMarkdown: "Noite épica de Commander." }),
    });

    await app.request(`/v1/meetups/${meetupA.id}/module-entries`, {
      method: "POST",
      headers: { authorization: `Bearer ${adminA.token}`, "content-type": "application/json" },
      body: JSON.stringify({
        moduleKey: "magic_matches",
        payload: {
          format: "commander",
          winnerName: "Igor",
          durationMinutes: 60,
          participants: [
            { playerName: "Igor", deckName: "Atraxa" },
            { playerName: "Léo", deckName: "Krenko" },
          ],
        },
      }),
    });

    // Meetup + Board game in Group B
    const meetupB = (await (
      await app.request(`/v1/groups/${groupB.id}/meetups`, {
        method: "POST",
        headers: { authorization: `Bearer ${adminB.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          title: "Catan na Luderia",
          startsAt: "2026-12-02T20:00:00Z",
          selectedPlaceId: cafeB.id,
        }),
      })
    ).json()) as { id: string };

    await app.request(`/v1/meetups/${meetupB.id}/module-entries`, {
      method: "POST",
      headers: { authorization: `Bearer ${adminB.token}`, "content-type": "application/json" },
      body: JSON.stringify({
        moduleKey: "board_games",
        payload: {
          gameTitle: "CATAN",
          durationMinutes: 80,
          players: [
            { playerName: "Igor", score: 10, isWinner: true },
            { playerName: "Gabi", score: 9, isWinner: false },
          ],
        },
      }),
    });

    // Before merge: memberOnlyB CANNOT see private homeA address
    const hiddenBefore = (await (
      await app.request(`/v1/places/${homeA.id}`, {
        headers: { authorization: `Bearer ${memberOnlyB.token}` },
      })
    ).json()) as { addressHidden: boolean };
    expect(hiddenBefore.addressHidden).toBe(true);

    // Step 1: Admin A proposes merging A + B -> 202 pending (needs Admin B approval)
    const propRes = await app.request("/v1/groups/merge-proposals", {
      method: "POST",
      headers: { authorization: `Bearer ${adminA.token}`, "content-type": "application/json" },
      body: JSON.stringify({
        sourceGroupAId: groupA.id,
        sourceGroupBId: groupB.id,
        newName: "Colmeia Unificada de Jogatina",
        newVisibility: "closed",
        newPreset: "magic",
      }),
    });
    expect(propRes.status).toBe(202);
    const prop = (await propRes.json()) as {
      proposalId: string;
      status: string;
      newEnabledModules: string[];
    };
    expect(prop.status).toBe("pending");
    expect(prop.newEnabledModules).toEqual(
      expect.arrayContaining(["magic_matches", "board_games", "winners_board", "session_notes"]),
    );

    // Non-admin of B cannot approve
    expect(
      (
        await app.request(`/v1/groups/merge-proposals/${prop.proposalId}/respond`, {
          method: "POST",
          headers: {
            authorization: `Bearer ${memberOnlyB.token}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({ action: "approve" }),
        })
      ).status,
    ).toBe(403);

    // Step 2: Admin B approves -> 200 approved, 3rd group created, A & B archived_readonly
    const approveRes = await app.request(`/v1/groups/merge-proposals/${prop.proposalId}/respond`, {
      method: "POST",
      headers: { authorization: `Bearer ${adminB.token}`, "content-type": "application/json" },
      body: JSON.stringify({ action: "approve" }),
    });
    expect(approveRes.status).toBe(200);
    const approved = (await approveRes.json()) as {
      status: string;
      newGroup: { id: string; name: string; status: string; enabledModules: string[] };
      archivedGroupIds: string[];
    };
    expect(approved.status).toBe("approved");
    expect(approved.newGroup.id).not.toBe(groupA.id);
    expect(approved.newGroup.id).not.toBe(groupB.id);
    expect(approved.newGroup.status).toBe("active");
    expect(approved.archivedGroupIds).toEqual([groupA.id, groupB.id]);

    const groupCId = approved.newGroup.id;

    // Both original groups block new writes (409 group_archived_readonly)
    expect(
      (
        await app.request(`/v1/groups/${groupA.id}/meetups`, {
          method: "POST",
          headers: { authorization: `Bearer ${adminA.token}`, "content-type": "application/json" },
          body: JSON.stringify({ title: "Bloqueado", startsAt: "2026-12-20T20:00:00Z" }),
        })
      ).status,
    ).toBe(409);

    expect(
      (
        await app.request(`/v1/groups/${groupB.id}/messages`, {
          method: "POST",
          headers: { authorization: `Bearer ${adminB.token}`, "content-type": "application/json" },
          body: JSON.stringify({ body: "Mensagem bloqueada" }),
        })
      ).status,
    ).toBe(409);

    // Re-merging an archived group is rejected (409)
    expect(
      (
        await app.request("/v1/groups/merge-proposals", {
          method: "POST",
          headers: { authorization: `Bearer ${adminA.token}`, "content-type": "application/json" },
          body: JSON.stringify({
            sourceGroupAId: groupA.id,
            sourceGroupBId: groupCId,
            newName: "Tentativa Inválida",
            newVisibility: "closed",
          }),
        })
      ).status,
    ).toBe(409);

    // Lineage audit on C and on archived A
    const lineageC = (await (
      await app.request(`/v1/groups/${groupCId}/lineage`, {
        headers: { authorization: `Bearer ${memberOnlyB.token}` },
      })
    ).json()) as {
      mergedFrom: { sourceGroupA: { id: string }; sourceGroupB: { id: string } };
      ancestorGroupIds: string[];
    };
    expect(lineageC.mergedFrom.sourceGroupA.id).toBe(groupA.id);
    expect(lineageC.mergedFrom.sourceGroupB.id).toBe(groupB.id);
    expect(lineageC.ancestorGroupIds).toEqual(expect.arrayContaining([groupA.id, groupB.id]));

    const lineageA = (await (
      await app.request(`/v1/groups/${groupA.id}/lineage`, {
        headers: { authorization: `Bearer ${adminA.token}` },
      })
    ).json()) as { mergedInto: { id: string } };
    expect(lineageA.mergedInto.id).toBe(groupCId);

    // MemberOnlyB (unified into Group C) now sees:
    // 1. Unified meetups from A + B with originGroupName
    const meetupsC = (await (
      await app.request(`/v1/groups/${groupCId}/meetups`, {
        headers: { authorization: `Bearer ${memberOnlyB.token}` },
      })
    ).json()) as { meetups: Array<{ title: string; originGroupName: string }> };
    expect(meetupsC.meetups).toHaveLength(2);
    expect(meetupsC.meetups.map((m) => m.originGroupName)).toEqual(
      expect.arrayContaining(["Mesa de Magic Norte", "Tabuleiro Sul"]),
    );

    // 2. Unified frequent places from A + B
    const freqC = (await (
      await app.request(`/v1/groups/${groupCId}/places/frequent`, {
        headers: { authorization: `Bearer ${memberOnlyB.token}` },
      })
    ).json()) as { places: Array<{ place: { name: string } }> };
    expect(freqC.places.map((p) => p.place.name)).toEqual(
      expect.arrayContaining(["Casa do Admin A", "Luderia Central"]),
    );

    // 3. Private place owned by Group A + group place notes are now accessible via Group C
    const visibleAfter = (await (
      await app.request(`/v1/places/${homeA.id}`, {
        headers: { authorization: `Bearer ${memberOnlyB.token}` },
      })
    ).json()) as { addressHidden: boolean; formattedAddress: string | null };
    expect(visibleAfter.addressHidden).toBe(false);
    expect(visibleAfter.formattedAddress).toContain("SQN 102");

    const notesAfter = (await (
      await app.request(`/v1/places/${homeA.id}/notes?groupId=${groupCId}`, {
        headers: { authorization: `Bearer ${memberOnlyB.token}` },
      })
    ).json()) as { groupNotes: Array<{ body: string }> };
    expect(notesAfter.groupNotes[0]?.body).toContain("Commander");

    // 4. Unified consolidated stats (Magic + Board Games + Winners Board combined across A + B!)
    const statsC = (await (
      await app.request(`/v1/groups/${groupCId}/stats`, {
        headers: { authorization: `Bearer ${memberOnlyB.token}` },
      })
    ).json()) as {
      stats: {
        totalSessions: number;
        totalEntries: number;
        winnersBoard: Array<{ name: string; wins: number }>;
        magic: { totalMatches: number };
        boardGames: { totalPlays: number };
      };
    };
    expect(statsC.stats.totalSessions).toBe(2);
    expect(statsC.stats.totalEntries).toBe(2);
    expect(statsC.stats.magic.totalMatches).toBe(1);
    expect(statsC.stats.boardGames.totalPlays).toBe(1);
    expect(statsC.stats.winnersBoard[0]).toMatchObject({ name: "Igor", wins: 2 });

    // 5. Original Group A history remains 100% intact and isolated to A
    const historyA = (await (
      await app.request(`/v1/groups/${groupA.id}/history`, {
        headers: { authorization: `Bearer ${adminA.token}` },
      })
    ).json()) as { sessions: Array<{ title: string }> };
    expect(historyA.sessions).toHaveLength(1);
    expect(historyA.sessions[0]?.title).toBe("Commander na Casa A");
  });

  it("supports immediate merge when caller is admin of both groups, and leaves groups active on rejection", async () => {
    const owner = await registerUser("solo_merge");
    const other = await registerUser("other_merge");

    const g1 = (await (
      await app.request("/v1/groups", {
        method: "POST",
        headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
        body: JSON.stringify({ name: "Cinema 1", visibility: "closed", preset: "cinema" }),
      })
    ).json()) as { id: string };

    const g2 = (await (
      await app.request("/v1/groups", {
        method: "POST",
        headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
        body: JSON.stringify({ name: "Livro 2", visibility: "closed", preset: "book_club" }),
      })
    ).json()) as { id: string };

    const g3 = (await (
      await app.request("/v1/groups", {
        method: "POST",
        headers: { authorization: `Bearer ${other.token}`, "content-type": "application/json" },
        body: JSON.stringify({ name: "Bar 3", visibility: "closed", preset: "bars" }),
      })
    ).json()) as { id: string };

    // Rejection leaves groups active
    const rejProp = (await (
      await app.request("/v1/groups/merge-proposals", {
        method: "POST",
        headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          sourceGroupAId: g1.id,
          sourceGroupBId: g3.id,
          newName: "Cinema + Bar",
          newVisibility: "closed",
        }),
      })
    ).json()) as { proposalId: string };

    const rejected = await app.request(`/v1/groups/merge-proposals/${rejProp.proposalId}/respond`, {
      method: "POST",
      headers: { authorization: `Bearer ${other.token}`, "content-type": "application/json" },
      body: JSON.stringify({ action: "reject" }),
    });
    expect(rejected.status).toBe(200);

    // Immediate merge when caller is owner of both g1 and g2 -> 201
    const immediate = await app.request("/v1/groups/merge-proposals", {
      method: "POST",
      headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
      body: JSON.stringify({
        sourceGroupAId: g1.id,
        sourceGroupBId: g2.id,
        newName: "Clube Cultura Completo",
        newVisibility: "open",
        newIsPublicListing: true,
        newPreset: "cinema",
      }),
    });
    expect(immediate.status).toBe(201);
    const body = (await immediate.json()) as {
      status: string;
      newGroup: { enabledModules: string[]; isPublicListing: boolean };
    };
    expect(body.status).toBe("approved");
    expect(body.newGroup.isPublicListing).toBe(true);
    expect(body.newGroup.enabledModules).toEqual(
      expect.arrayContaining(["movie_ratings", "book_club", "session_minutes", "session_notes"]),
    );
  });
});
