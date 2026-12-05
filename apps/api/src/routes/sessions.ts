import { upsertMinutesSchema, upsertSessionNoteSchema } from "@favo/shared";
import { Hono } from "hono";
import type { Pool } from "pg";
import { type AuthVariables, requireAuth } from "../auth/middleware.js";
import type { ApiConfig } from "../config.js";
import { canReadMeetupViaLineage, getGroupLineageIds } from "../groups/lineage.js";

export function createSessionRoutes(
  db: Pool,
  config: ApiConfig,
): Hono<{ Variables: AuthVariables }> {
  const router = new Hono<{ Variables: AuthVariables }>();
  const authGuard = requireAuth(db, config);

  router.put("/v1/meetups/:meetupId/minutes", authGuard, async (c) => {
    const me = c.get("user");
    const meetupId = c.req.param("meetupId");
    const access = await db.query<{ status: string }>(
      `SELECT g.status
       FROM meetups m
       JOIN groups g ON g.id = m.group_id
       JOIN group_members gm ON gm.group_id = m.group_id
       WHERE m.id = $1 AND gm.user_id = $2 AND gm.status = 'active'`,
      [meetupId, me.id],
    );
    const row = access.rows[0];
    if (!row) {
      return c.json({ error: "forbidden" }, 403);
    }
    if (row.status !== "active") {
      return c.json({ error: "group_archived_readonly" }, 409);
    }

    const body = await c.req.json().catch(() => null);
    const parsed = upsertMinutesSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const saved = await db.query<{ updated_at: string }>(
      `INSERT INTO session_minutes (meetup_id, body_markdown, last_edited_by_user_id, updated_at)
       VALUES ($1, $2, $3, now())
       ON CONFLICT (meetup_id)
       DO UPDATE SET body_markdown = EXCLUDED.body_markdown,
                     last_edited_by_user_id = EXCLUDED.last_edited_by_user_id,
                     updated_at = now()
       RETURNING updated_at`,
      [meetupId, parsed.data.bodyMarkdown, me.id],
    );

    return c.json(
      {
        meetupId,
        bodyMarkdown: parsed.data.bodyMarkdown,
        lastEditedByUserId: me.id,
        updatedAt: saved.rows[0]?.updated_at,
      },
      200,
    );
  });

  router.put("/v1/meetups/:meetupId/notes", authGuard, async (c) => {
    const me = c.get("user");
    const meetupId = c.req.param("meetupId");
    const access = await db.query<{ status: string }>(
      `SELECT g.status
       FROM meetups m
       JOIN groups g ON g.id = m.group_id
       JOIN group_members gm ON gm.group_id = m.group_id
       WHERE m.id = $1 AND gm.user_id = $2 AND gm.status = 'active'`,
      [meetupId, me.id],
    );
    const row = access.rows[0];
    if (!row) {
      return c.json({ error: "forbidden" }, 403);
    }
    if (row.status !== "active") {
      return c.json({ error: "group_archived_readonly" }, 409);
    }

    const body = await c.req.json().catch(() => null);
    const parsed = upsertSessionNoteSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const saved = await db.query<{ id: string; updated_at: string }>(
      `INSERT INTO session_notes (meetup_id, author_user_id, visibility, body, updated_at)
       VALUES ($1, $2, $3, $4, now())
       ON CONFLICT (meetup_id, author_user_id, visibility)
       DO UPDATE SET body = EXCLUDED.body, updated_at = now()
       RETURNING id, updated_at`,
      [meetupId, me.id, parsed.data.visibility, parsed.data.body],
    );

    return c.json(
      {
        id: saved.rows[0]?.id,
        meetupId,
        visibility: parsed.data.visibility,
        body: parsed.data.body,
        updatedAt: saved.rows[0]?.updated_at,
      },
      200,
    );
  });

  router.get("/v1/meetups/:meetupId/session", authGuard, async (c) => {
    const me = c.get("user");
    const meetupId = c.req.param("meetupId");
    const access = await canReadMeetupViaLineage(db, meetupId, me.id);
    if (!access || !access.allowed) {
      return c.json({ error: "forbidden" }, 403);
    }

    const minRes = await db.query<{
      body_markdown: string;
      last_edited_by_user_id: string;
      updated_at: string;
    }>(
      "SELECT body_markdown, last_edited_by_user_id, updated_at FROM session_minutes WHERE meetup_id = $1",
      [meetupId],
    );

    const notesRes = await db.query<{
      id: string;
      author_user_id: string;
      author_name: string;
      visibility: "group" | "private";
      body: string;
      updated_at: string;
    }>(
      `SELECT
         sn.id, sn.author_user_id, u.display_name AS author_name,
         sn.visibility, sn.body, sn.updated_at
       FROM session_notes sn
       JOIN users u ON u.id = sn.author_user_id
       WHERE sn.meetup_id = $1
         AND (sn.visibility = 'group' OR sn.author_user_id = $2)
       ORDER BY sn.updated_at DESC`,
      [meetupId, me.id],
    );

    const minutes = minRes.rows[0]
      ? {
          bodyMarkdown: minRes.rows[0].body_markdown,
          lastEditedByUserId: minRes.rows[0].last_edited_by_user_id,
          updatedAt: minRes.rows[0].updated_at,
        }
      : null;

    const groupNotes = notesRes.rows
      .filter((r) => r.visibility === "group")
      .map((r) => ({
        id: r.id,
        authorUserId: r.author_user_id,
        authorName: r.author_name,
        body: r.body,
        updatedAt: r.updated_at,
      }));
    const myPrivateNote =
      notesRes.rows.find((r) => r.visibility === "private" && r.author_user_id === me.id) ?? null;

    return c.json(
      {
        meetupId,
        minutes,
        groupNotes,
        myPrivateNote: myPrivateNote
          ? { id: myPrivateNote.id, body: myPrivateNote.body, updatedAt: myPrivateNote.updated_at }
          : null,
      },
      200,
    );
  });

  // Painel consolidado de atas e notas ao longo de TODAS as sessões do grupo (#10).
  router.get("/v1/groups/:groupId/history", authGuard, async (c) => {
    const me = c.get("user");
    const groupId = c.req.param("groupId");
    const member = await db.query(
      "SELECT 1 FROM group_members WHERE group_id = $1 AND user_id = $2 AND status = 'active'",
      [groupId, me.id],
    );
    if (member.rowCount === 0) {
      return c.json({ error: "forbidden" }, 403);
    }

    const lineageIds = await getGroupLineageIds(db, groupId);

    const res = await db.query<{
      meetup_id: string;
      origin_group_id: string;
      origin_group_name: string;
      title: string;
      starts_at: string;
      status: string;
      place_name: string | null;
      minutes_markdown: string | null;
      group_notes_count: string;
      has_my_private_note: boolean;
    }>(
      `SELECT
         m.id AS meetup_id,
         COALESCE(m.origin_group_id, m.group_id) AS origin_group_id,
         og.name AS origin_group_name,
         m.title,
         m.starts_at,
         m.status,
         p.name AS place_name,
         sm.body_markdown AS minutes_markdown,
         COUNT(sn.id) FILTER (WHERE sn.visibility = 'group')::text AS group_notes_count,
         BOOL_OR(sn.visibility = 'private' AND sn.author_user_id = $2) AS has_my_private_note
       FROM meetups m
       JOIN groups og ON og.id = COALESCE(m.origin_group_id, m.group_id)
       LEFT JOIN places p ON p.id = m.selected_place_id
       LEFT JOIN session_minutes sm ON sm.meetup_id = m.id
       LEFT JOIN session_notes sn ON sn.meetup_id = m.id
       WHERE m.group_id = ANY($1::uuid[])
       GROUP BY m.id, og.name, p.name, sm.body_markdown
       ORDER BY m.starts_at DESC
       LIMIT 100`,
      [lineageIds, me.id],
    );

    return c.json(
      {
        groupId,
        sessions: res.rows.map((r) => ({
          meetupId: r.meetup_id,
          originGroupId: r.origin_group_id,
          originGroupName: r.origin_group_name,
          title: r.title,
          startsAt: r.starts_at,
          status: r.status,
          placeName: r.place_name,
          minutesMarkdown: r.minutes_markdown,
          groupNotesCount: Number(r.group_notes_count),
          hasMyPrivateNote: Boolean(r.has_my_private_note),
        })),
      },
      200,
    );
  });

  return router;
}
