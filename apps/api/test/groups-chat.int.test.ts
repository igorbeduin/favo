import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { runMigrations } from "../src/db/migrate.js";
import { createDbPool } from "../src/db/pool.js";
import { type RealtimeEvent, RealtimeHub } from "../src/realtime/hub.js";

const config = loadConfig();
const db = createDbPool(config.databaseUrl);
const realtime = new RealtimeHub();
const app = createApp({ db, config, realtime });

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
  return (await res.json()) as { token: string; user: { id: string; handle: string } };
}

beforeAll(async () => {
  await runMigrations(db);
});

afterAll(async () => {
  await db.end();
});

describe("groups open/closed & SEO public opt-in (#5)", () => {
  it("keeps closed groups private and exposes open opt-in groups safely", async () => {
    const owner = await registerUser("owner");
    const outsider = await registerUser("outsider");

    // Closed group
    const closedRes = await app.request("/v1/groups", {
      method: "POST",
      headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
      body: JSON.stringify({
        name: "Mesa Secreta Magic",
        visibility: "closed",
        preset: "magic",
      }),
    });
    expect(closedRes.status).toBe(201);
    const closed = (await closedRes.json()) as {
      id: string;
      slug: string;
      enabledModules: string[];
    };
    expect(closed.enabledModules).toContain("magic_matches");

    // Closed group never exposed on public SEO endpoint
    expect((await app.request(`/v1/public/groups/${closed.slug}`)).status).toBe(404);
    // Outsider cannot join closed group or read messages
    expect(
      (
        await app.request(`/v1/groups/${closed.id}/join`, {
          method: "POST",
          headers: { authorization: `Bearer ${outsider.token}` },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await app.request(`/v1/groups/${closed.id}/messages`, {
          headers: { authorization: `Bearer ${outsider.token}` },
        })
      ).status,
    ).toBe(403);

    // Open group with SEO opt-in + instant join
    const openRes = await app.request("/v1/groups", {
      method: "POST",
      headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
      body: JSON.stringify({
        name: "Clube do Livro Aberto",
        description: "Leitura mensal em cafés",
        visibility: "open",
        openJoinMode: "instant",
        isPublicListing: true,
        preset: "book_club",
      }),
    });
    expect(openRes.status).toBe(201);
    const open = (await openRes.json()) as { id: string; slug: string };

    const pubRes = await app.request(`/v1/public/groups/${open.slug}`);
    expect(pubRes.status).toBe(200);
    const pubJson = (await pubRes.json()) as { name: string; memberCount: number };
    expect(pubJson.name).toBe("Clube do Livro Aberto");
    expect(pubJson.memberCount).toBe(1);

    const joinRes = await app.request(`/v1/groups/${open.id}/join`, {
      method: "POST",
      headers: { authorization: `Bearer ${outsider.token}` },
    });
    expect(joinRes.status).toBe(200);
    expect(((await joinRes.json()) as { status: string }).status).toBe("active");
  });
});

describe("cover uploads, attachments, chat, multiple pins and realtime (#5)", () => {
  it("presigns R2 cover/chat files, posts messages, pins multiple messages and blocks archived writes", async () => {
    const owner = await registerUser("chatowner");
    const events: RealtimeEvent[] = [];
    const unsubscribe = realtime.onEvent((ev) => events.push(ev));

    const groupRes = await app.request("/v1/groups", {
      method: "POST",
      headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
      body: JSON.stringify({
        name: "Turma Board Games",
        visibility: "closed",
        preset: "board_games",
      }),
    });
    const group = (await groupRes.json()) as { id: string };

    // Reject oversized cover (> 5 MB)
    const bigCover = await app.request(`/v1/groups/${group.id}/attachments/presign`, {
      method: "POST",
      headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
      body: JSON.stringify({
        filename: "capa.png",
        mimeType: "image/png",
        sizeBytes: 6 * 1024 * 1024,
        purpose: "group_cover",
      }),
    });
    expect(bigCover.status).toBe(400);

    // Valid cover upload presign + confirm + bind cover
    const coverPresign = await app.request(`/v1/groups/${group.id}/attachments/presign`, {
      method: "POST",
      headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
      body: JSON.stringify({
        filename: "capa.webp",
        mimeType: "image/webp",
        sizeBytes: 120_000,
        purpose: "group_cover",
      }),
    });
    expect(coverPresign.status).toBe(201);
    const coverData = (await coverPresign.json()) as {
      attachmentId: string;
      uploadUrl: string;
      publicUrl: string;
    };
    expect(coverData.uploadUrl).toContain("X-Amz-Signature=");

    expect(
      (
        await app.request(`/v1/groups/${group.id}/attachments/${coverData.attachmentId}/confirm`, {
          method: "POST",
          headers: { authorization: `Bearer ${owner.token}` },
        })
      ).status,
    ).toBe(200);

    const setCover = await app.request(`/v1/groups/${group.id}/cover`, {
      method: "PATCH",
      headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
      body: JSON.stringify({ attachmentId: coverData.attachmentId }),
    });
    expect(setCover.status).toBe(200);

    // Chat attachment + 2 messages + pin both
    const pdfPresign = (await (
      await app.request(`/v1/groups/${group.id}/attachments/presign`, {
        method: "POST",
        headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          filename: "regras-brass.pdf",
          mimeType: "application/pdf",
          sizeBytes: 500_000,
          purpose: "chat_attachment",
        }),
      })
    ).json()) as { attachmentId: string };

    await app.request(`/v1/groups/${group.id}/attachments/${pdfPresign.attachmentId}/confirm`, {
      method: "POST",
      headers: { authorization: `Bearer ${owner.token}` },
    });

    const msg1 = (await (
      await app.request(`/v1/groups/${group.id}/messages`, {
        method: "POST",
        headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          body: "Manual do jogo de sexta",
          attachmentId: pdfPresign.attachmentId,
        }),
      })
    ).json()) as { id: string };

    const msg2 = (await (
      await app.request(`/v1/groups/${group.id}/messages`, {
        method: "POST",
        headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
        body: JSON.stringify({ body: "Trazer sleeves e petiscos" }),
      })
    ).json()) as { id: string };

    expect(
      (
        await app.request(`/v1/groups/${group.id}/messages/${msg1.id}/pin`, {
          method: "POST",
          headers: { authorization: `Bearer ${owner.token}` },
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await app.request(`/v1/groups/${group.id}/messages/${msg2.id}/pin`, {
          method: "POST",
          headers: { authorization: `Bearer ${owner.token}` },
        })
      ).status,
    ).toBe(200);

    const listRes = (await (
      await app.request(`/v1/groups/${group.id}/messages`, {
        headers: { authorization: `Bearer ${owner.token}` },
      })
    ).json()) as { messages: Array<{ id: string }>; pinnedMessages: Array<{ id: string }> };

    expect(listRes.messages).toHaveLength(2);
    expect(listRes.pinnedMessages).toHaveLength(2);
    expect(events.map((e) => e.type)).toEqual([
      "message.created",
      "message.created",
      "message.pinned",
      "message.pinned",
    ]);

    // Unpin one message
    expect(
      (
        await app.request(`/v1/groups/${group.id}/messages/${msg1.id}/pin`, {
          method: "DELETE",
          headers: { authorization: `Bearer ${owner.token}` },
        })
      ).status,
    ).toBe(204);

    // Archived read-only group rejects new messages with 409
    await db.query("UPDATE groups SET status = 'archived_readonly' WHERE id = $1", [group.id]);
    const blockedMsg = await app.request(`/v1/groups/${group.id}/messages`, {
      method: "POST",
      headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
      body: JSON.stringify({ body: "Tentativa após arquivamento" }),
    });
    expect(blockedMsg.status).toBe(409);

    unsubscribe();
  });
});
