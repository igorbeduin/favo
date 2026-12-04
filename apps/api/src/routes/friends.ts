import { createFriendInviteSchema, friendRequestSchema, friendRespondSchema } from "@favo/shared";
import { Hono } from "hono";
import type { Pool } from "pg";
import { generateInviteCode } from "../auth/crypto.js";
import { type AuthVariables, requireAuth } from "../auth/middleware.js";
import type { ApiConfig } from "../config.js";

function orderPair(id1: string, id2: string): [string, string] {
  return id1 < id2 ? [id1, id2] : [id2, id1];
}

interface FriendRow {
  friendship_id: string;
  status: "pending" | "accepted" | "declined" | "blocked";
  requested_by_id: string;
  friend_id: string;
  handle: string;
  display_name: string;
  avatar_url: string | null;
  updated_at: string;
}

export function createFriendRoutes(
  db: Pool,
  config: ApiConfig,
): Hono<{ Variables: AuthVariables }> {
  const router = new Hono<{ Variables: AuthVariables }>();
  const authGuard = requireAuth(db, config);

  router.use("/v1/friends/*", authGuard);
  router.use("/v1/friends", authGuard);

  router.get("/v1/friends", async (c) => {
    const me = c.get("user");
    const res = await db.query<FriendRow>(
      `SELECT
         f.id AS friendship_id,
         f.status,
         f.requested_by_id,
         u.id AS friend_id,
         u.handle,
         u.display_name,
         u.avatar_url,
         f.updated_at
       FROM friendships f
       JOIN users u
         ON u.id = CASE WHEN f.user_a_id = $1 THEN f.user_b_id ELSE f.user_a_id END
       WHERE (f.user_a_id = $1 OR f.user_b_id = $1)
         AND f.status IN ('accepted', 'pending')
       ORDER BY u.display_name ASC`,
      [me.id],
    );

    const accepted = [];
    const incomingPending = [];
    const outgoingPending = [];

    for (const row of res.rows) {
      const entry = {
        friendshipId: row.friendship_id,
        userId: row.friend_id,
        handle: row.handle,
        displayName: row.display_name,
        avatarUrl: row.avatar_url,
        updatedAt: row.updated_at,
      };
      if (row.status === "accepted") {
        accepted.push(entry);
      } else if (row.requested_by_id === me.id) {
        outgoingPending.push(entry);
      } else {
        incomingPending.push(entry);
      }
    }

    return c.json({ accepted, incomingPending, outgoingPending }, 200);
  });

  router.post("/v1/friends/requests", async (c) => {
    const me = c.get("user");
    const body = await c.req.json().catch(() => null);
    const parsed = friendRequestSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const targetRes = await db.query<{ id: string }>(
      "SELECT id FROM users WHERE lower(handle) = lower($1) LIMIT 1",
      [parsed.data.targetHandle],
    );
    const target = targetRes.rows[0];
    if (!target) {
      return c.json({ error: "user_not_found" }, 404);
    }
    if (target.id === me.id) {
      return c.json({ error: "cannot_friend_self" }, 400);
    }

    const [userA, userB] = orderPair(me.id, target.id);
    const existing = await db.query<{ id: string; status: string }>(
      "SELECT id, status FROM friendships WHERE user_a_id = $1 AND user_b_id = $2",
      [userA, userB],
    );

    const row = existing.rows[0];
    if (row) {
      if (row.status === "blocked") {
        return c.json({ error: "friendship_blocked" }, 403);
      }
      if (row.status === "accepted" || row.status === "pending") {
        return c.json({ friendshipId: row.id, status: row.status }, 200);
      }
      const reopened = await db.query<{ id: string; status: string }>(
        `UPDATE friendships
         SET status = 'pending', requested_by_id = $2, updated_at = now()
         WHERE id = $1
         RETURNING id, status`,
        [row.id, me.id],
      );
      return c.json({ friendshipId: reopened.rows[0]?.id, status: reopened.rows[0]?.status }, 201);
    }

    const inserted = await db.query<{ id: string; status: string }>(
      `INSERT INTO friendships (user_a_id, user_b_id, requested_by_id, status)
       VALUES ($1, $2, $3, 'pending')
       RETURNING id, status`,
      [userA, userB, me.id],
    );
    return c.json({ friendshipId: inserted.rows[0]?.id, status: inserted.rows[0]?.status }, 201);
  });

  router.post("/v1/friends/requests/:friendshipId/respond", async (c) => {
    const me = c.get("user");
    const friendshipId = c.req.param("friendshipId");
    const body = await c.req.json().catch(() => null);
    const parsed = friendRespondSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const existingRes = await db.query<{
      id: string;
      user_a_id: string;
      user_b_id: string;
      requested_by_id: string;
      status: string;
    }>(
      `SELECT id, user_a_id, user_b_id, requested_by_id, status
       FROM friendships
       WHERE id = $1 AND (user_a_id = $2 OR user_b_id = $2)
       LIMIT 1`,
      [friendshipId, me.id],
    );
    const friendship = existingRes.rows[0];
    if (!friendship) {
      return c.json({ error: "not_found" }, 404);
    }

    const { action } = parsed.data;
    if (action === "accept" || action === "decline") {
      if (friendship.status !== "pending") {
        return c.json({ error: "invalid_state" }, 409);
      }
      if (friendship.requested_by_id === me.id) {
        return c.json({ error: "cannot_respond_own_request" }, 403);
      }
    }

    const nextStatus =
      action === "accept" ? "accepted" : action === "decline" ? "declined" : "blocked";
    await db.query("UPDATE friendships SET status = $2, updated_at = now() WHERE id = $1", [
      friendship.id,
      nextStatus,
    ]);

    return c.json({ friendshipId: friendship.id, status: nextStatus }, 200);
  });

  router.post("/v1/friends/invites", async (c) => {
    const me = c.get("user");
    const rawBody = await c.req.json().catch(() => ({}));
    const parsed = createFriendInviteSchema.safeParse(rawBody ?? {});
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const code = generateInviteCode();
    const { maxUses, expiresInHours } = parsed.data;
    const inserted = await db.query<{
      code: string;
      max_uses: number;
      expires_at: string;
    }>(
      `INSERT INTO friend_invites (creator_user_id, code, max_uses, expires_at)
       VALUES ($1, $2, $3, now() + ($4 || ' hours')::interval)
       RETURNING code, max_uses, expires_at`,
      [me.id, code, maxUses, expiresInHours],
    );

    const invite = inserted.rows[0];
    if (!invite) {
      return c.json({ error: "internal_error" }, 500);
    }

    const baseUrl = config.publicWebUrl.replace(/\/$/, "");
    return c.json(
      {
        code: invite.code,
        inviteUrl: `${baseUrl}/convite/${invite.code}`,
        maxUses: invite.max_uses,
        expiresAt: invite.expires_at,
      },
      201,
    );
  });

  router.post("/v1/friends/invites/:code/redeem", async (c) => {
    const me = c.get("user");
    const code = c.req.param("code");
    const client = await db.connect();

    try {
      await client.query("BEGIN");
      const inviteRes = await client.query<{
        id: string;
        creator_user_id: string;
        max_uses: number;
        uses_count: number;
        expires_at: Date;
        revoked_at: Date | null;
      }>(
        `SELECT id, creator_user_id, max_uses, uses_count, expires_at, revoked_at
         FROM friend_invites
         WHERE code = $1
         FOR UPDATE`,
        [code],
      );
      const invite = inviteRes.rows[0];
      if (!invite) {
        await client.query("ROLLBACK");
        return c.json({ error: "invite_not_found" }, 404);
      }
      if (
        invite.revoked_at !== null ||
        invite.expires_at.getTime() <= Date.now() ||
        invite.uses_count >= invite.max_uses
      ) {
        await client.query("ROLLBACK");
        return c.json({ error: "invite_unavailable" }, 410);
      }
      if (invite.creator_user_id === me.id) {
        await client.query("ROLLBACK");
        return c.json({ error: "cannot_redeem_own_invite" }, 400);
      }

      const [userA, userB] = orderPair(me.id, invite.creator_user_id);
      const existing = await client.query<{ id: string; status: string }>(
        "SELECT id, status FROM friendships WHERE user_a_id = $1 AND user_b_id = $2",
        [userA, userB],
      );
      if (existing.rows[0]?.status === "blocked") {
        await client.query("ROLLBACK");
        return c.json({ error: "friendship_blocked" }, 403);
      }

      let friendshipId: string;
      if (existing.rows[0]) {
        friendshipId = existing.rows[0].id;
        await client.query(
          "UPDATE friendships SET status = 'accepted', updated_at = now() WHERE id = $1",
          [friendshipId],
        );
      } else {
        const created = await client.query<{ id: string }>(
          `INSERT INTO friendships (user_a_id, user_b_id, requested_by_id, status)
           VALUES ($1, $2, $3, 'accepted')
           RETURNING id`,
          [userA, userB, invite.creator_user_id],
        );
        friendshipId = created.rows[0]?.id ?? "";
      }

      await client.query("UPDATE friend_invites SET uses_count = uses_count + 1 WHERE id = $1", [
        invite.id,
      ]);
      await client.query("COMMIT");

      return c.json({ friendshipId, status: "accepted" }, 200);
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  });

  return router;
}
