import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { runMigrations } from "../src/db/migrate.js";
import { createDbPool } from "../src/db/pool.js";

const config = loadConfig();
const db = createDbPool(config.databaseUrl);
const app = createApp({ db, config });

async function registerTestUser(prefix: string) {
  const suffix = randomUUID().slice(0, 8);
  const email = `${prefix}.${suffix}@favo.test`;
  const handle = `${prefix}_${suffix}`;
  const res = await app.request("/v1/auth/register", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email,
      handle,
      displayName: `Usuário ${prefix}`,
      password: "super-secret-password",
    }),
  });
  expect(res.status).toBe(201);
  return (await res.json()) as {
    token: string;
    user: { id: string; handle: string; email: string };
  };
}

beforeAll(async () => {
  await runMigrations(db);
});

afterAll(async () => {
  await db.end();
});

describe("auth, profiles and fail-closed sessions (#4)", () => {
  it("fails closed on private endpoints without or with revoked token", async () => {
    expect((await app.request("/v1/me")).status).toBe(401);
    expect(
      (await app.request("/v1/friends", { headers: { authorization: "Bearer bogus" } })).status,
    ).toBe(401);

    const alice = await registerTestUser("alice");
    const meOk = await app.request("/v1/me", {
      headers: { authorization: `Bearer ${alice.token}` },
    });
    expect(meOk.status).toBe(200);

    const logout = await app.request("/v1/auth/logout", {
      method: "POST",
      headers: { authorization: `Bearer ${alice.token}` },
    });
    expect(logout.status).toBe(204);

    const afterLogout = await app.request("/v1/me", {
      headers: { authorization: `Bearer ${alice.token}` },
    });
    expect(afterLogout.status).toBe(401);
  });

  it("handles duplicate conflicts, login validation and profile updates", async () => {
    const bob = await registerTestUser("bob");

    const dup = await app.request("/v1/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: bob.user.email,
        handle: "other_handle",
        displayName: "Outro",
        password: "super-secret-password",
      }),
    });
    expect(dup.status).toBe(409);

    const badLogin = await app.request("/v1/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: bob.user.email, password: "wrong-password" }),
    });
    expect(badLogin.status).toBe(401);

    const goodLogin = await app.request("/v1/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: bob.user.email, password: "super-secret-password" }),
    });
    expect(goodLogin.status).toBe(200);

    const patch = await app.request("/v1/me", {
      method: "PATCH",
      headers: {
        authorization: `Bearer ${bob.token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        displayName: "Bob Atualizado",
        locale: "en",
        themePreference: "dark",
      }),
    });
    expect(patch.status).toBe(200);
    const updated = (await patch.json()) as {
      displayName: string;
      locale: string;
      themePreference: string;
    };
    expect(updated.displayName).toBe("Bob Atualizado");
    expect(updated.locale).toBe("en");
    expect(updated.themePreference).toBe("dark");
  });
});

describe("friends list, mutual requests, invite codes and blocks (#4)", () => {
  it("runs mutual friend request flow and prevents requester self-approval", async () => {
    const ana = await registerTestUser("ana");
    const bruno = await registerTestUser("bruno");

    const reqRes = await app.request("/v1/friends/requests", {
      method: "POST",
      headers: {
        authorization: `Bearer ${ana.token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ targetHandle: bruno.user.handle }),
    });
    expect(reqRes.status).toBe(201);
    const { friendshipId } = (await reqRes.json()) as { friendshipId: string };

    // Ana cannot accept her own outgoing request
    const selfAccept = await app.request(`/v1/friends/requests/${friendshipId}/respond`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${ana.token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ action: "accept" }),
    });
    expect(selfAccept.status).toBe(403);

    // Bruno sees incomingPending and accepts
    const brunoListBefore = (await (
      await app.request("/v1/friends", { headers: { authorization: `Bearer ${bruno.token}` } })
    ).json()) as { incomingPending: Array<{ handle: string }> };
    expect(brunoListBefore.incomingPending.map((f) => f.handle)).toContain(ana.user.handle);

    const acceptRes = await app.request(`/v1/friends/requests/${friendshipId}/respond`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${bruno.token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ action: "accept" }),
    });
    expect(acceptRes.status).toBe(200);

    const anaListAfter = (await (
      await app.request("/v1/friends", { headers: { authorization: `Bearer ${ana.token}` } })
    ).json()) as { accepted: Array<{ handle: string }> };
    expect(anaListAfter.accepted.map((f) => f.handle)).toContain(bruno.user.handle);
  });

  it("creates invite code/link, redeems immediately and enforces maxUses and blocks", async () => {
    const carol = await registerTestUser("carol");
    const dave = await registerTestUser("dave");
    const eve = await registerTestUser("eve");

    const inviteRes = await app.request("/v1/friends/invites", {
      method: "POST",
      headers: {
        authorization: `Bearer ${carol.token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ maxUses: 1, expiresInHours: 24 }),
    });
    expect(inviteRes.status).toBe(201);
    const invite = (await inviteRes.json()) as { code: string; inviteUrl: string };
    expect(invite.inviteUrl).toContain(`/convite/${invite.code}`);

    const redeemDave = await app.request(`/v1/friends/invites/${invite.code}/redeem`, {
      method: "POST",
      headers: { authorization: `Bearer ${dave.token}` },
    });
    expect(redeemDave.status).toBe(200);
    const { friendshipId } = (await redeemDave.json()) as { friendshipId: string };

    // Second redeem exceeds maxUses=1 -> 410
    const redeemEve = await app.request(`/v1/friends/invites/${invite.code}/redeem`, {
      method: "POST",
      headers: { authorization: `Bearer ${eve.token}` },
    });
    expect(redeemEve.status).toBe(410);

    // Blocking stops future requests
    const blockRes = await app.request(`/v1/friends/requests/${friendshipId}/respond`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${carol.token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ action: "block" }),
    });
    expect(blockRes.status).toBe(200);

    const retryAfterBlock = await app.request("/v1/friends/requests", {
      method: "POST",
      headers: {
        authorization: `Bearer ${dave.token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ targetHandle: carol.user.handle }),
    });
    expect(retryAfterBlock.status).toBe(403);
  });
});
