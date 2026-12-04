import { postMessageSchema, presignAttachmentSchema } from "@favo/shared";
import { Hono } from "hono";
import type { Pool } from "pg";
import { type AuthVariables, requireAuth } from "../auth/middleware.js";
import type { ApiConfig } from "../config.js";
import type { RealtimeHub } from "../realtime/hub.js";
import type { StoragePresigner } from "../storage/r2.js";

const MAX_COVER_BYTES = 5 * 1024 * 1024;
const ALLOWED_COVER_MIMES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

interface MembershipInfo {
  role: string;
  groupStatus: "active" | "archived_readonly";
}

async function getActiveMembership(
  db: Pool,
  groupId: string,
  userId: string,
): Promise<MembershipInfo | null> {
  const res = await db.query<{ role: string; status: "active" | "archived_readonly" }>(
    `SELECT gm.role, g.status
     FROM group_members gm
     JOIN groups g ON g.id = gm.group_id
     WHERE gm.group_id = $1 AND gm.user_id = $2 AND gm.status = 'active'
     LIMIT 1`,
    [groupId, userId],
  );
  const row = res.rows[0];
  return row ? { role: row.role, groupStatus: row.status } : null;
}

export function createChatRoutes(
  db: Pool,
  config: ApiConfig,
  storage: StoragePresigner,
  realtime: RealtimeHub,
): Hono<{ Variables: AuthVariables }> {
  const router = new Hono<{ Variables: AuthVariables }>();
  const authGuard = requireAuth(db, config);

  router.post("/v1/groups/:groupId/attachments/presign", authGuard, async (c) => {
    const me = c.get("user");
    const groupId = c.req.param("groupId");
    const member = await getActiveMembership(db, groupId, me.id);
    if (!member) {
      return c.json({ error: "forbidden" }, 403);
    }
    if (member.groupStatus !== "active") {
      return c.json({ error: "group_archived_readonly" }, 409);
    }

    const body = await c.req.json().catch(() => null);
    const parsed = presignAttachmentSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const { filename, mimeType, sizeBytes, purpose } = parsed.data;
    if (purpose === "group_cover") {
      if (sizeBytes > MAX_COVER_BYTES || !ALLOWED_COVER_MIMES.has(mimeType)) {
        return c.json({ error: "invalid_cover_file" }, 400);
      }
    }

    const presigned = await storage.presignUpload({
      groupId,
      purpose,
      filename,
      mimeType,
      sizeBytes,
    });

    const inserted = await db.query<{ id: string }>(
      `INSERT INTO attachments (group_id, uploaded_by_user_id, object_key, filename, mime_type, size_bytes, purpose)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [groupId, me.id, presigned.objectKey, filename, mimeType, sizeBytes, purpose],
    );

    return c.json(
      {
        attachmentId: inserted.rows[0]?.id,
        ...presigned,
      },
      201,
    );
  });

  router.post("/v1/groups/:groupId/attachments/:attachmentId/confirm", authGuard, async (c) => {
    const me = c.get("user");
    const groupId = c.req.param("groupId");
    const attachmentId = c.req.param("attachmentId");
    const member = await getActiveMembership(db, groupId, me.id);
    if (!member) {
      return c.json({ error: "forbidden" }, 403);
    }

    const updated = await db.query<{ id: string }>(
      `UPDATE attachments
       SET status = 'ready'
       WHERE id = $1 AND group_id = $2 AND uploaded_by_user_id = $3
       RETURNING id`,
      [attachmentId, groupId, me.id],
    );
    if (updated.rowCount === 0) {
      return c.json({ error: "not_found" }, 404);
    }
    return c.json({ attachmentId, status: "ready" }, 200);
  });

  router.get("/v1/groups/:groupId/messages", authGuard, async (c) => {
    const me = c.get("user");
    const groupId = c.req.param("groupId");
    const meetupId = c.req.query("meetupId") ?? null;
    const member = await getActiveMembership(db, groupId, me.id);
    if (!member) {
      return c.json({ error: "forbidden" }, 403);
    }

    const msgRes = await db.query<{
      id: string;
      meetup_id: string | null;
      author_user_id: string;
      author_handle: string;
      author_name: string;
      body: string;
      attachment_id: string | null;
      attachment_key: string | null;
      attachment_filename: string | null;
      attachment_mime: string | null;
      created_at: string;
      is_pinned: boolean;
    }>(
      `SELECT
         m.id,
         m.meetup_id,
         m.author_user_id,
         u.handle AS author_handle,
         u.display_name AS author_name,
         m.body,
         m.attachment_id,
         a.object_key AS attachment_key,
         a.filename AS attachment_filename,
         a.mime_type AS attachment_mime,
         m.created_at,
         (mp.message_id IS NOT NULL) AS is_pinned
       FROM messages m
       JOIN users u ON u.id = m.author_user_id
       LEFT JOIN attachments a ON a.id = m.attachment_id
       LEFT JOIN message_pins mp ON mp.message_id = m.id
       WHERE m.group_id = $1
         AND m.deleted_at IS NULL
         AND (($2::uuid IS NULL AND m.meetup_id IS NULL) OR m.meetup_id = $2::uuid)
       ORDER BY m.created_at ASC
       LIMIT 100`,
      [groupId, meetupId],
    );

    const publicBase = config.s3PublicBaseUrl.replace(/\/$/, "");
    const messages = msgRes.rows.map((row) => ({
      id: row.id,
      groupId,
      meetupId: row.meetup_id,
      author: {
        id: row.author_user_id,
        handle: row.author_handle,
        displayName: row.author_name,
      },
      body: row.body,
      attachment: row.attachment_id
        ? {
            id: row.attachment_id,
            filename: row.attachment_filename,
            mimeType: row.attachment_mime,
            url: row.attachment_key ? `${publicBase}/${row.attachment_key}` : null,
          }
        : null,
      isPinned: row.is_pinned,
      createdAt: row.created_at,
    }));

    const pinnedMessages = messages.filter((m) => m.isPinned);
    return c.json({ messages, pinnedMessages }, 200);
  });

  router.post("/v1/groups/:groupId/messages", authGuard, async (c) => {
    const me = c.get("user");
    const groupId = c.req.param("groupId");
    const member = await getActiveMembership(db, groupId, me.id);
    if (!member) {
      return c.json({ error: "forbidden" }, 403);
    }
    if (member.groupStatus !== "active") {
      return c.json({ error: "group_archived_readonly" }, 409);
    }

    const body = await c.req.json().catch(() => null);
    const parsed = postMessageSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const meetupId = parsed.data.meetupId ?? null;
    const attachmentId = parsed.data.attachmentId ?? null;

    if (meetupId) {
      const meetupCheck = await db.query<{ id: string }>(
        "SELECT id FROM meetups WHERE id = $1 AND group_id = $2 LIMIT 1",
        [meetupId, groupId],
      );
      if (meetupCheck.rowCount === 0) {
        return c.json({ error: "meetup_not_found" }, 404);
      }
    }

    if (attachmentId) {
      const attCheck = await db.query<{ id: string }>(
        "SELECT id FROM attachments WHERE id = $1 AND group_id = $2 AND status = 'ready' LIMIT 1",
        [attachmentId, groupId],
      );
      if (attCheck.rowCount === 0) {
        return c.json({ error: "attachment_not_ready" }, 400);
      }
    }

    const inserted = await db.query<{ id: string; created_at: string }>(
      `INSERT INTO messages (group_id, meetup_id, author_user_id, body, attachment_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, created_at`,
      [groupId, meetupId, me.id, parsed.data.body, attachmentId],
    );

    const row = inserted.rows[0];
    if (!row) {
      return c.json({ error: "internal_error" }, 500);
    }

    const payload = {
      id: row.id,
      groupId,
      meetupId,
      authorUserId: me.id,
      body: parsed.data.body,
      attachmentId,
      createdAt: row.created_at,
    };

    realtime.publish({
      type: "message.created",
      groupId,
      meetupId,
      payload,
    });

    return c.json(payload, 201);
  });

  router.post("/v1/groups/:groupId/messages/:messageId/pin", authGuard, async (c) => {
    const me = c.get("user");
    const groupId = c.req.param("groupId");
    const messageId = c.req.param("messageId");
    const member = await getActiveMembership(db, groupId, me.id);
    if (!member) {
      return c.json({ error: "forbidden" }, 403);
    }
    if (member.groupStatus !== "active") {
      return c.json({ error: "group_archived_readonly" }, 409);
    }

    const msgRes = await db.query<{ id: string; meetup_id: string | null }>(
      "SELECT id, meetup_id FROM messages WHERE id = $1 AND group_id = $2 AND deleted_at IS NULL",
      [messageId, groupId],
    );
    const msg = msgRes.rows[0];
    if (!msg) {
      return c.json({ error: "not_found" }, 404);
    }

    await db.query(
      `INSERT INTO message_pins (message_id, group_id, meetup_id, pinned_by_user_id)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (message_id) DO NOTHING`,
      [msg.id, groupId, msg.meetup_id, me.id],
    );

    realtime.publish({
      type: "message.pinned",
      groupId,
      meetupId: msg.meetup_id,
      payload: { messageId: msg.id, pinnedByUserId: me.id },
    });

    return c.json({ messageId: msg.id, pinned: true }, 200);
  });

  router.delete("/v1/groups/:groupId/messages/:messageId/pin", authGuard, async (c) => {
    const me = c.get("user");
    const groupId = c.req.param("groupId");
    const messageId = c.req.param("messageId");
    const member = await getActiveMembership(db, groupId, me.id);
    if (!member) {
      return c.json({ error: "forbidden" }, 403);
    }
    if (member.groupStatus !== "active") {
      return c.json({ error: "group_archived_readonly" }, 409);
    }

    const deleted = await db.query<{ meetup_id: string | null }>(
      "DELETE FROM message_pins WHERE message_id = $1 AND group_id = $2 RETURNING meetup_id",
      [messageId, groupId],
    );
    if (deleted.rowCount === 0) {
      return c.json({ error: "not_found" }, 404);
    }

    realtime.publish({
      type: "message.unpinned",
      groupId,
      meetupId: deleted.rows[0]?.meetup_id ?? null,
      payload: { messageId },
    });

    return c.body(null, 204);
  });

  return router;
}
