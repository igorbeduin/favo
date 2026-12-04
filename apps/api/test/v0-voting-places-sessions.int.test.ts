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

describe("v0: multi-choice voting, frequent places/notes and session minutes/history (#8, #9, #10)", () => {
  it("runs multi-choice voting with tiebreak, ranks frequent places, isolates private notes and tracks history", async () => {
    const org = await registerUser("org");
    const friend = await registerUser("pal");

    const group = (await (
      await app.request("/v1/groups", {
        method: "POST",
        headers: { authorization: `Bearer ${org.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          name: "Turma do Bar & Livro",
          visibility: "closed",
          preset: "bars",
        }),
      })
    ).json()) as { id: string };

    await app.request(`/v1/groups/${group.id}/members`, {
      method: "POST",
      headers: { authorization: `Bearer ${org.token}`, "content-type": "application/json" },
      body: JSON.stringify({ userId: friend.user.id, role: "member" }),
    });

    const barA = (await (
      await app.request("/v1/places", {
        method: "POST",
        headers: { authorization: `Bearer ${org.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          name: "Bar do Drink Bom",
          privacy: "public",
          formattedAddress: "CLS 109, Brasília",
          latitude: -15.82,
          longitude: -47.9,
          category: "bar",
        }),
      })
    ).json()) as { id: string };

    const barB = (await (
      await app.request("/v1/places", {
        method: "POST",
        headers: { authorization: `Bearer ${org.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          name: "Bar Barulhento",
          privacy: "public",
          formattedAddress: "CLN 205, Brasília",
          latitude: -15.77,
          longitude: -47.88,
          category: "bar",
        }),
      })
    ).json()) as { id: string };

    // #9: Persistent place notes (group + personal private)
    expect(
      (
        await app.request(`/v1/places/${barA.id}/notes`, {
          method: "POST",
          headers: { authorization: `Bearer ${org.token}`, "content-type": "application/json" },
          body: JSON.stringify({
            scope: "group",
            groupId: group.id,
            sentiment: "positive",
            body: "Aqui é onde tem o Negroni defumado excelente",
          }),
        })
      ).status,
    ).toBe(201);

    expect(
      (
        await app.request(`/v1/places/${barB.id}/notes`, {
          method: "POST",
          headers: { authorization: `Bearer ${org.token}`, "content-type": "application/json" },
          body: JSON.stringify({
            scope: "personal",
            sentiment: "avoid",
            body: "Minha nota privada: música alta demais para conversar",
          }),
        })
      ).status,
    ).toBe(201);

    // Friend sees org's group note on barA, but NEVER org's personal note on barB
    const friendBarBNotes = (await (
      await app.request(`/v1/places/${barB.id}/notes?groupId=${group.id}`, {
        headers: { authorization: `Bearer ${friend.token}` },
      })
    ).json()) as { personalNotes: unknown[]; groupNotes: unknown[] };
    expect(friendBarBNotes.personalNotes).toHaveLength(0);

    // #8: Meetup open for multi-choice voting
    const meetup = (await (
      await app.request(`/v1/groups/${group.id}/meetups`, {
        method: "POST",
        headers: { authorization: `Bearer ${org.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          title: "Happy Hour de Quinta",
          startsAt: "2026-12-10T22:00:00.000Z",
        }),
      })
    ).json()) as { id: string; status: string };
    expect(meetup.status).toBe("voting");

    const propA = (await (
      await app.request(`/v1/meetups/${meetup.id}/proposals`, {
        method: "POST",
        headers: { authorization: `Bearer ${org.token}`, "content-type": "application/json" },
        body: JSON.stringify({ placeId: barA.id, note: "Drink excelente" }),
      })
    ).json()) as { id: string };

    const propB = (await (
      await app.request(`/v1/meetups/${meetup.id}/proposals`, {
        method: "POST",
        headers: { authorization: `Bearer ${friend.token}`, "content-type": "application/json" },
        body: JSON.stringify({ placeId: barB.id }),
      })
    ).json()) as { id: string };

    // Multi-choice voting creates a 1-1 tie (org votes both A and B? Wait: org votes A, friend votes B -> tie!)
    await app.request(`/v1/meetups/${meetup.id}/proposals/${propA.id}/vote`, {
      method: "POST",
      headers: { authorization: `Bearer ${org.token}` },
    });
    await app.request(`/v1/meetups/${meetup.id}/proposals/${propB.id}/vote`, {
      method: "POST",
      headers: { authorization: `Bearer ${friend.token}` },
    });

    // Closing without tiebreak fails with 409
    const tieClose = await app.request(`/v1/meetups/${meetup.id}/voting/close`, {
      method: "POST",
      headers: { authorization: `Bearer ${org.token}`, "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    expect(tieClose.status).toBe(409);

    // Non-organizer cannot close voting (403)
    const nonOrgClose = await app.request(`/v1/meetups/${meetup.id}/voting/close`, {
      method: "POST",
      headers: { authorization: `Bearer ${friend.token}`, "content-type": "application/json" },
      body: JSON.stringify({ tiebreakProposalId: propB.id }),
    });
    expect(nonOrgClose.status).toBe(403);

    // Organizer breaks tie in favor of barA
    const closed = await app.request(`/v1/meetups/${meetup.id}/voting/close`, {
      method: "POST",
      headers: { authorization: `Bearer ${org.token}`, "content-type": "application/json" },
      body: JSON.stringify({ tiebreakProposalId: propA.id }),
    });
    expect(closed.status).toBe(200);
    expect(((await closed.json()) as { selectedPlaceId: string }).selectedPlaceId).toBe(barA.id);

    // #9: Frequent places rankings (group and overall) now show barA with 1 visit
    const groupFrequent = (await (
      await app.request(`/v1/groups/${group.id}/places/frequent`, {
        headers: { authorization: `Bearer ${friend.token}` },
      })
    ).json()) as { places: Array<{ visitCount: number; place: { id: string } }> };
    expect(groupFrequent.places[0]?.place.id).toBe(barA.id);
    expect(groupFrequent.places[0]?.visitCount).toBe(1);

    const overallFrequent = (await (
      await app.request("/v1/places/frequent", {
        headers: { authorization: `Bearer ${org.token}` },
      })
    ).json()) as { places: Array<{ visitCount: number; place: { id: string } }> };
    expect(overallFrequent.places.some((p) => p.place.id === barA.id)).toBe(true);

    // #10: Collaborative minutes + private & group session notes + consolidated history
    expect(
      (
        await app.request(`/v1/meetups/${meetup.id}/minutes`, {
          method: "PUT",
          headers: { authorization: `Bearer ${friend.token}`, "content-type": "application/json" },
          body: JSON.stringify({ bodyMarkdown: "## Ata\n- Decidimos próximo livro: Duna." }),
        })
      ).status,
    ).toBe(200);

    await app.request(`/v1/meetups/${meetup.id}/notes`, {
      method: "PUT",
      headers: { authorization: `Bearer ${org.token}`, "content-type": "application/json" },
      body: JSON.stringify({ visibility: "private", body: "Nota só minha sobre o encontro" }),
    });
    await app.request(`/v1/meetups/${meetup.id}/notes`, {
      method: "PUT",
      headers: { authorization: `Bearer ${friend.token}`, "content-type": "application/json" },
      body: JSON.stringify({ visibility: "group", body: "Adorei a mesa na varanda!" }),
    });

    const friendSession = (await (
      await app.request(`/v1/meetups/${meetup.id}/session`, {
        headers: { authorization: `Bearer ${friend.token}` },
      })
    ).json()) as {
      minutes: { bodyMarkdown: string };
      groupNotes: Array<{ body: string }>;
      myPrivateNote: unknown;
    };
    expect(friendSession.minutes.bodyMarkdown).toContain("Duna");
    expect(friendSession.groupNotes).toHaveLength(1);
    expect(friendSession.myPrivateNote).toBeNull(); // org's private note is never leaked to friend

    const history = (await (
      await app.request(`/v1/groups/${group.id}/history`, {
        headers: { authorization: `Bearer ${org.token}` },
      })
    ).json()) as {
      sessions: Array<{
        meetupId: string;
        placeName: string;
        groupNotesCount: number;
        hasMyPrivateNote: boolean;
      }>;
    };
    expect(history.sessions[0]?.meetupId).toBe(meetup.id);
    expect(history.sessions[0]?.placeName).toBe("Bar do Drink Bom");
    expect(history.sessions[0]?.groupNotesCount).toBe(1);
    expect(history.sessions[0]?.hasMyPrivateNote).toBe(true);
  });
});
