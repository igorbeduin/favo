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

describe("map search, private place redaction and meetups (#6)", () => {
  it("searches normalized map venues with Google/Apple/Waze navigation links", async () => {
    const user = await registerUser("mapuser");
    const res = await app.request("/v1/maps/search?q=Taverna", {
      headers: { authorization: `Bearer ${user.token}` },
    });
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      results: Array<{
        name: string;
        navigation: { googleMaps: string; appleMaps: string; waze: string };
      }>;
    };
    expect(data.results.length).toBeGreaterThan(0);
    expect(data.results[0]?.name).toContain("Taverna");
    expect(data.results[0]?.navigation.waze).toContain("waze.com/ul");
  });

  it("enforces private place address privacy (Invariant 2) and handles meetups + RSVP + meetup chat", async () => {
    const host = await registerUser("host");
    const friend = await registerUser("friend");
    const stranger = await registerUser("stranger");

    const group = (await (
      await app.request("/v1/groups", {
        method: "POST",
        headers: { authorization: `Bearer ${host.token}`, "content-type": "application/json" },
        body: JSON.stringify({ name: "Commander Sexta", visibility: "closed", preset: "magic" }),
      })
    ).json()) as { id: string };

    // Add friend to the group
    await app.request(`/v1/groups/${group.id}/members`, {
      method: "POST",
      headers: { authorization: `Bearer ${host.token}`, "content-type": "application/json" },
      body: JSON.stringify({ userId: friend.user.id, role: "member" }),
    });

    // Save private home place owned by group
    const placeRes = await app.request("/v1/places", {
      method: "POST",
      headers: { authorization: `Bearer ${host.token}`, "content-type": "application/json" },
      body: JSON.stringify({
        name: "Casa do Host",
        privacy: "private",
        ownerGroupId: group.id,
        formattedAddress: "SQN 204 Bloco D, Brasília",
        latitude: -15.7745,
        longitude: -47.8812,
        category: "home",
      }),
    });
    expect(placeRes.status).toBe(201);
    const home = (await placeRes.json()) as { id: string; addressHidden: boolean };
    expect(home.addressHidden).toBe(false);

    // Stranger sees redacted place (Invariant 2!)
    const strangerView = (await (
      await app.request(`/v1/places/${home.id}`, {
        headers: { authorization: `Bearer ${stranger.token}` },
      })
    ).json()) as { addressHidden: boolean; formattedAddress: string | null; navigation: unknown };
    expect(strangerView.addressHidden).toBe(true);
    expect(strangerView.formattedAddress).toBeNull();
    expect(strangerView.navigation).toBeNull();

    // Group member sees full address and Waze link
    const friendView = (await (
      await app.request(`/v1/places/${home.id}`, {
        headers: { authorization: `Bearer ${friend.token}` },
      })
    ).json()) as { addressHidden: boolean; formattedAddress: string; navigation: { waze: string } };
    expect(friendView.addressHidden).toBe(false);
    expect(friendView.formattedAddress).toBe("SQN 204 Bloco D, Brasília");
    expect(friendView.navigation.waze).toContain("-15.774500,-47.881200");

    // Create meetup at the private home
    const meetupRes = await app.request(`/v1/groups/${group.id}/meetups`, {
      method: "POST",
      headers: { authorization: `Bearer ${host.token}`, "content-type": "application/json" },
      body: JSON.stringify({
        title: "Commander na Casa do Host",
        startsAt: "2026-12-11T22:00:00.000Z",
        selectedPlaceId: home.id,
      }),
    });
    expect(meetupRes.status).toBe(201);
    const meetup = (await meetupRes.json()) as { id: string; status: string };
    expect(meetup.status).toBe("scheduled");

    // Friend RSVPs maybe, then updates to going
    expect(
      (
        await app.request(`/v1/meetups/${meetup.id}/rsvp`, {
          method: "PUT",
          headers: { authorization: `Bearer ${friend.token}`, "content-type": "application/json" },
          body: JSON.stringify({ status: "maybe" }),
        })
      ).status,
    ).toBe(200);

    // Meetup-scoped chat is isolated from group-level chat
    const meetupChat = await app.request(`/v1/groups/${group.id}/messages`, {
      method: "POST",
      headers: { authorization: `Bearer ${friend.token}`, "content-type": "application/json" },
      body: JSON.stringify({ meetupId: meetup.id, body: "Vou levar deck de Edgar Markov" }),
    });
    expect(meetupChat.status).toBe(201);

    const groupOnlyMsgs = (await (
      await app.request(`/v1/groups/${group.id}/messages`, {
        headers: { authorization: `Bearer ${host.token}` },
      })
    ).json()) as { messages: unknown[] };
    expect(groupOnlyMsgs.messages).toHaveLength(0);

    const meetupOnlyMsgs = (await (
      await app.request(`/v1/groups/${group.id}/messages?meetupId=${meetup.id}`, {
        headers: { authorization: `Bearer ${host.token}` },
      })
    ).json()) as { messages: Array<{ body: string }> };
    expect(meetupOnlyMsgs.messages).toHaveLength(1);
    expect(meetupOnlyMsgs.messages[0]?.body).toContain("Edgar Markov");

    // List meetups reflects RSVP counts and navigation links
    const listed = (await (
      await app.request(`/v1/groups/${group.id}/meetups`, {
        headers: { authorization: `Bearer ${friend.token}` },
      })
    ).json()) as {
      meetups: Array<{
        rsvpCounts: { going: number; maybe: number };
        myRsvp: string;
        place: { navigation: { googleMaps: string } };
      }>;
    };
    expect(listed.meetups[0]?.rsvpCounts).toEqual({ going: 1, maybe: 1, notGoing: 0 });
    expect(listed.meetups[0]?.myRsvp).toBe("maybe");
    expect(listed.meetups[0]?.place.navigation.googleMaps).toContain("-15.774500,-47.881200");

    // GET /v1/places lists private place for member, hides it from stranger
    const memberPlaces = (await (
      await app.request(`/v1/places?groupId=${group.id}`, {
        headers: { authorization: `Bearer ${friend.token}` },
      })
    ).json()) as { places: Array<{ id: string }> };
    expect(memberPlaces.places.some((p) => p.id === home.id)).toBe(true);

    const strangerPlaces = (await (
      await app.request("/v1/places", {
        headers: { authorization: `Bearer ${stranger.token}` },
      })
    ).json()) as { places: Array<{ id: string }> };
    expect(strangerPlaces.places.some((p) => p.id === home.id)).toBe(false);
  });
});
