import { createMeetupSchema, redactPlaceForViewer, upsertRsvpSchema } from "@favo/shared";
import { Hono } from "hono";
import type { Pool } from "pg";
import { type AuthVariables, requireAuth } from "../auth/middleware.js";
import type { ApiConfig } from "../config.js";
import { getGroupLineageIds } from "../groups/lineage.js";

interface MeetupRow {
  id: string;
  group_id: string;
  origin_group_id: string | null;
  origin_group_name: string;
  title: string;
  description: string;
  starts_at: string;
  ends_at: string | null;
  status: string;
  selected_place_id: string | null;
  voting_closes_at: string | null;
  enabled_modules: string[] | null;
  place_name: string | null;
  place_privacy: "public" | "private" | null;
  place_owner_group_id: string | null;
  place_provider: "manual" | "google_places" | "apple_maps" | "osm" | null;
  place_provider_id: string | null;
  place_address: string | null;
  place_lat: number | null;
  place_lng: number | null;
  place_category: string | null;
  going_count: string;
  maybe_count: string;
  not_going_count: string;
  my_rsvp: string | null;
}

export function createMeetupRoutes(
  db: Pool,
  config: ApiConfig,
): Hono<{ Variables: AuthVariables }> {
  const router = new Hono<{ Variables: AuthVariables }>();
  const authGuard = requireAuth(db, config);

  router.get("/v1/groups/:groupId/meetups", authGuard, async (c) => {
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

    const res = await db.query<MeetupRow>(
      `SELECT
         m.id, m.group_id, m.origin_group_id, og.name AS origin_group_name,
         m.title, m.description, m.starts_at, m.ends_at,
         m.status, m.selected_place_id, m.voting_closes_at, m.enabled_modules,
         p.name AS place_name, p.privacy AS place_privacy,
         p.owner_group_id AS place_owner_group_id,
         p.provider AS place_provider, p.provider_place_id AS place_provider_id,
         p.formatted_address AS place_address,
         p.latitude AS place_lat, p.longitude AS place_lng, p.category AS place_category,
         COUNT(r.user_id) FILTER (WHERE r.status = 'going')::text AS going_count,
         COUNT(r.user_id) FILTER (WHERE r.status = 'maybe')::text AS maybe_count,
         COUNT(r.user_id) FILTER (WHERE r.status = 'not_going')::text AS not_going_count,
         MAX(r.status) FILTER (WHERE r.user_id = $2) AS my_rsvp
       FROM meetups m
       JOIN groups og ON og.id = COALESCE(m.origin_group_id, m.group_id)
       LEFT JOIN places p ON p.id = m.selected_place_id
       LEFT JOIN meetup_rsvps r ON r.meetup_id = m.id
       WHERE m.group_id = ANY($1::uuid[])
       GROUP BY m.id, p.id, og.name
       ORDER BY m.starts_at DESC`,
      [lineageIds, me.id],
    );

    const meetups = res.rows.map((row) => ({
      id: row.id,
      groupId: row.group_id,
      originGroupId: row.origin_group_id ?? row.group_id,
      originGroupName: row.origin_group_name,
      title: row.title,
      description: row.description,
      startsAt: row.starts_at,
      endsAt: row.ends_at,
      status: row.status,
      votingClosesAt: row.voting_closes_at,
      enabledModules: row.enabled_modules,
      rsvpCounts: {
        going: Number(row.going_count),
        maybe: Number(row.maybe_count),
        notGoing: Number(row.not_going_count),
      },
      myRsvp: row.my_rsvp,
      place:
        row.selected_place_id &&
        row.place_name &&
        row.place_privacy &&
        row.place_provider &&
        row.place_lat !== null &&
        row.place_lng !== null
          ? redactPlaceForViewer(
              {
                id: row.selected_place_id,
                name: row.place_name,
                privacy: row.place_privacy,
                ownerGroupId: row.place_owner_group_id,
                provider: row.place_provider,
                providerPlaceId: row.place_provider_id,
                formattedAddress: row.place_address ?? "",
                latitude: row.place_lat,
                longitude: row.place_lng,
                category: row.place_category ?? "other",
              },
              true,
            )
          : null,
    }));

    return c.json({ meetups }, 200);
  });

  router.post("/v1/groups/:groupId/meetups", authGuard, async (c) => {
    const me = c.get("user");
    const groupId = c.req.param("groupId");

    const memberRes = await db.query<{ status: string }>(
      `SELECT g.status
       FROM group_members gm
       JOIN groups g ON g.id = gm.group_id
       WHERE gm.group_id = $1 AND gm.user_id = $2 AND gm.status = 'active'`,
      [groupId, me.id],
    );
    const group = memberRes.rows[0];
    if (!group) {
      return c.json({ error: "forbidden" }, 403);
    }
    if (group.status !== "active") {
      return c.json({ error: "group_archived_readonly" }, 409);
    }

    const body = await c.req.json().catch(() => null);
    const parsed = createMeetupSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const data = parsed.data;
    if (data.selectedPlaceId) {
      const placeRes = await db.query<{ privacy: string; owner_group_id: string | null }>(
        "SELECT privacy, owner_group_id FROM places WHERE id = $1 LIMIT 1",
        [data.selectedPlaceId],
      );
      const place = placeRes.rows[0];
      if (!place) {
        return c.json({ error: "place_not_found" }, 404);
      }
      if (place.privacy === "private") {
        const lineageIds = await getGroupLineageIds(db, groupId);
        if (!place.owner_group_id || !lineageIds.includes(place.owner_group_id)) {
          return c.json({ error: "private_place_forbidden" }, 403);
        }
      }
    }

    const initialStatus = data.selectedPlaceId ? "scheduled" : "voting";
    const client = await db.connect();
    try {
      await client.query("BEGIN");
      const inserted = await client.query<{
        id: string;
        status: string;
        starts_at: string;
      }>(
        `INSERT INTO meetups (
           group_id, origin_group_id, title, description, starts_at, ends_at,
           status, selected_place_id, voting_closes_at, enabled_modules, created_by_user_id
         )
         VALUES ($1, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING id, status, starts_at`,
        [
          groupId,
          data.title,
          data.description,
          data.startsAt,
          data.endsAt ?? null,
          initialStatus,
          data.selectedPlaceId ?? null,
          data.votingClosesAt ?? null,
          data.enabledModules ?? null,
          me.id,
        ],
      );
      const meetup = inserted.rows[0];
      if (!meetup) {
        await client.query("ROLLBACK");
        return c.json({ error: "internal_error" }, 500);
      }

      await client.query(
        `INSERT INTO meetup_rsvps (meetup_id, user_id, status)
         VALUES ($1, $2, 'going')`,
        [meetup.id, me.id],
      );
      await client.query("COMMIT");

      return c.json(
        {
          id: meetup.id,
          groupId,
          title: data.title,
          status: meetup.status,
          startsAt: meetup.starts_at,
          selectedPlaceId: data.selectedPlaceId ?? null,
        },
        201,
      );
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  });

  router.put("/v1/meetups/:meetupId/rsvp", authGuard, async (c) => {
    const me = c.get("user");
    const meetupId = c.req.param("meetupId");
    const body = await c.req.json().catch(() => null);
    const parsed = upsertRsvpSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const access = await db.query<{ group_id: string; group_status: string }>(
      `SELECT m.group_id, g.status AS group_status
       FROM meetups m
       JOIN groups g ON g.id = m.group_id
       JOIN group_members gm ON gm.group_id = m.group_id
       WHERE m.id = $1 AND gm.user_id = $2 AND gm.status = 'active'
       LIMIT 1`,
      [meetupId, me.id],
    );
    const row = access.rows[0];
    if (!row) {
      return c.json({ error: "forbidden" }, 403);
    }
    if (row.group_status !== "active") {
      return c.json({ error: "group_archived_readonly" }, 409);
    }

    await db.query(
      `INSERT INTO meetup_rsvps (meetup_id, user_id, status, updated_at)
       VALUES ($1, $2, $3, now())
       ON CONFLICT (meetup_id, user_id)
       DO UPDATE SET status = EXCLUDED.status, updated_at = now()`,
      [meetupId, me.id, parsed.data.status],
    );

    return c.json({ meetupId, status: parsed.data.status }, 200);
  });

  return router;
}
