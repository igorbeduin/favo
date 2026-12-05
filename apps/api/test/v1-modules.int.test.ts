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

describe("v1 #13: modular architecture, per-group/per-meetup activation and cross-session stats", () => {
  it("lists catalog, updates group/meetup modules, validates entries and aggregates winners across sessions", async () => {
    const owner = await registerUser("mod_owner");
    const member = await registerUser("mod_member");

    // 1. Public module catalog
    const catalogRes = await app.request("/v1/modules/catalog");
    expect(catalogRes.status).toBe(200);
    const catalog = (await catalogRes.json()) as {
      modules: Array<{ key: string }>;
      presets: Array<{ key: string }>;
    };
    expect(catalog.modules.length).toBe(9);
    expect(catalog.presets.length).toBe(11);

    // 2. Create custom group (only minutes + notes by default)
    const group = (await (
      await app.request("/v1/groups", {
        method: "POST",
        headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          name: "Colmeia Modular",
          visibility: "closed",
          preset: "custom",
        }),
      })
    ).json()) as { id: string; enabledModules: string[] };
    expect(group.enabledModules).toEqual(["session_minutes", "session_notes"]);

    await app.request(`/v1/groups/${group.id}/members`, {
      method: "POST",
      headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
      body: JSON.stringify({ userId: member.user.id, role: "member" }),
    });

    // Non-admin cannot change group modules
    const forbiddenUpdate = await app.request(`/v1/groups/${group.id}/modules`, {
      method: "PATCH",
      headers: { authorization: `Bearer ${member.token}`, "content-type": "application/json" },
      body: JSON.stringify({ enabledModules: ["winners_board", "session_notes"] }),
    });
    expect(forbiddenUpdate.status).toBe(403);

    // Owner enables winners_board on the group
    const updatedGroup = await app.request(`/v1/groups/${group.id}/modules`, {
      method: "PATCH",
      headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
      body: JSON.stringify({ enabledModules: ["winners_board", "session_notes"] }),
    });
    expect(updatedGroup.status).toBe(200);

    // Create two meetups
    const m1 = (await (
      await app.request(`/v1/groups/${group.id}/meetups`, {
        method: "POST",
        headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          title: "Sessão 1",
          startsAt: "2026-12-06T20:00:00Z",
        }),
      })
    ).json()) as { id: string };

    const m2 = (await (
      await app.request(`/v1/groups/${group.id}/meetups`, {
        method: "POST",
        headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          title: "Sessão 2",
          startsAt: "2026-12-13T20:00:00Z",
        }),
      })
    ).json()) as { id: string };

    // Attempting to log a disabled module fails with 400 module_not_enabled
    const disabledAttempt = await app.request(`/v1/meetups/${m1.id}/module-entries`, {
      method: "POST",
      headers: { authorization: `Bearer ${member.token}`, "content-type": "application/json" },
      body: JSON.stringify({
        moduleKey: "movie_ratings",
        payload: { movieTitle: "Duna", rating: 9 },
      }),
    });
    expect(disabledAttempt.status).toBe(400);

    // Per-meetup override enables movie_ratings ONLY for meetup 2
    const overrideRes = await app.request(`/v1/meetups/${m2.id}/modules`, {
      method: "PATCH",
      headers: { authorization: `Bearer ${member.token}`, "content-type": "application/json" },
      body: JSON.stringify({ enabledModules: ["winners_board", "movie_ratings"] }),
    });
    expect(overrideRes.status).toBe(200);

    // Create entries across both sessions
    const e1Res = await app.request(`/v1/meetups/${m1.id}/module-entries`, {
      method: "POST",
      headers: { authorization: `Bearer ${member.token}`, "content-type": "application/json" },
      body: JSON.stringify({
        moduleKey: "winners_board",
        payload: { activity: "Azul", winnerName: "Igor", score: "74" },
      }),
    });
    expect(e1Res.status).toBe(201);
    const e1 = (await e1Res.json()) as { id: string };

    // Update entry payload
    const patchEntryRes = await app.request(`/v1/meetups/${m1.id}/module-entries/${e1.id}`, {
      method: "PATCH",
      headers: { authorization: `Bearer ${member.token}`, "content-type": "application/json" },
      body: JSON.stringify({
        payload: { activity: "Azul", winnerName: "Igor", score: "81" },
      }),
    });
    expect(patchEntryRes.status).toBe(200);

    expect(
      (
        await app.request(`/v1/meetups/${m2.id}/module-entries`, {
          method: "POST",
          headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
          body: JSON.stringify({
            moduleKey: "winners_board",
            payload: { activity: "Azul", winnerName: "Igor" },
          }),
        })
      ).status,
    ).toBe(201);

    const tempEntry = (await (
      await app.request(`/v1/meetups/${m2.id}/module-entries`, {
        method: "POST",
        headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          moduleKey: "winners_board",
          payload: { activity: "Erro", winnerName: "Remover" },
        }),
      })
    ).json()) as { id: string };

    expect(
      (
        await app.request(`/v1/meetups/${m2.id}/module-entries/${tempEntry.id}`, {
          method: "DELETE",
          headers: { authorization: `Bearer ${owner.token}` },
        })
      ).status,
    ).toBe(200);

    // Cross-session consolidated stats
    const statsRes = await app.request(`/v1/groups/${group.id}/stats`, {
      headers: { authorization: `Bearer ${member.token}` },
    });
    expect(statsRes.status).toBe(200);
    const statsBody = (await statsRes.json()) as {
      stats: {
        totalSessions: number;
        totalEntries: number;
        winnersBoard: Array<{ name: string; wins: number }>;
      };
    };
    expect(statsBody.stats.totalSessions).toBe(2);
    expect(statsBody.stats.totalEntries).toBe(2);
    expect(statsBody.stats.winnersBoard[0]).toMatchObject({ name: "Igor", wins: 2 });
  });
});
