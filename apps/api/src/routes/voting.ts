import {
  closeVotingSchema,
  createProposalSchema,
  redactPlaceForViewer,
  tallyPlaceVotes,
} from "@favo/shared";
import { Hono } from "hono";
import type { Pool } from "pg";
import { type AuthVariables, requireAuth } from "../auth/middleware.js";
import type { ApiConfig } from "../config.js";

interface MeetupAccessRow {
  meetup_id: string;
  group_id: string;
  group_status: string;
  member_role: string;
  created_by_user_id: string;
  meetup_status: string;
  voting_closes_at: Date | null;
}

async function getMeetupAccess(
  db: Pool,
  meetupId: string,
  userId: string,
): Promise<MeetupAccessRow | null> {
  const res = await db.query<MeetupAccessRow>(
    `SELECT
       m.id AS meetup_id,
       m.group_id,
       g.status AS group_status,
       gm.role AS member_role,
       m.created_by_user_id,
       m.status AS meetup_status,
       m.voting_closes_at
     FROM meetups m
     JOIN groups g ON g.id = m.group_id
     JOIN group_members gm ON gm.group_id = m.group_id
     WHERE m.id = $1 AND gm.user_id = $2 AND gm.status = 'active'
     LIMIT 1`,
    [meetupId, userId],
  );
  return res.rows[0] ?? null;
}

export function createVotingRoutes(
  db: Pool,
  config: ApiConfig,
): Hono<{ Variables: AuthVariables }> {
  const router = new Hono<{ Variables: AuthVariables }>();
  const authGuard = requireAuth(db, config);

  router.get("/v1/meetups/:meetupId/proposals", authGuard, async (c) => {
    const me = c.get("user");
    const meetupId = c.req.param("meetupId");
    const access = await getMeetupAccess(db, meetupId, me.id);
    if (!access) {
      return c.json({ error: "forbidden" }, 403);
    }

    const propRes = await db.query<{
      proposal_id: string;
      place_id: string;
      note: string;
      created_at: Date;
      proposed_by_user_id: string;
      place_name: string;
      place_privacy: "public" | "private";
      place_owner_group_id: string | null;
      place_provider: "manual" | "google_places" | "apple_maps" | "osm";
      place_provider_id: string | null;
      place_address: string;
      place_lat: number;
      place_lng: number;
      place_category: string;
      voter_ids: string[];
    }>(
      `SELECT
         pp.id AS proposal_id,
         pp.place_id,
         pp.note,
         pp.created_at,
         pp.proposed_by_user_id,
         p.name AS place_name,
         p.privacy AS place_privacy,
         p.owner_group_id AS place_owner_group_id,
         p.provider AS place_provider,
         p.provider_place_id AS place_provider_id,
         p.formatted_address AS place_address,
         p.latitude AS place_lat,
         p.longitude AS place_lng,
         p.category AS place_category,
         COALESCE(array_agg(pv.user_id) FILTER (WHERE pv.user_id IS NOT NULL), '{}') AS voter_ids
       FROM place_proposals pp
       JOIN places p ON p.id = pp.place_id
       LEFT JOIN place_votes pv ON pv.proposal_id = pp.id
       WHERE pp.meetup_id = $1
       GROUP BY pp.id, p.id
       ORDER BY pp.created_at ASC`,
      [meetupId],
    );

    const summary = tallyPlaceVotes(
      propRes.rows.map((row) => ({
        proposalId: row.proposal_id,
        placeId: row.place_id,
        voterUserIds: row.voter_ids,
        createdAtIso: row.created_at.toISOString(),
      })),
    );

    const proposals = propRes.rows.map((row) => ({
      id: row.proposal_id,
      note: row.note,
      proposedByUserId: row.proposed_by_user_id,
      votes: row.voter_ids.length,
      votedByMe: row.voter_ids.includes(me.id),
      place: redactPlaceForViewer(
        {
          id: row.place_id,
          name: row.place_name,
          privacy: row.place_privacy,
          ownerGroupId: row.place_owner_group_id,
          provider: row.place_provider,
          providerPlaceId: row.place_provider_id,
          formattedAddress: row.place_address,
          latitude: row.place_lat,
          longitude: row.place_lng,
          category: row.place_category,
        },
        true,
      ),
    }));

    return c.json({ proposals, summary }, 200);
  });

  router.post("/v1/meetups/:meetupId/proposals", authGuard, async (c) => {
    const me = c.get("user");
    const meetupId = c.req.param("meetupId");
    const access = await getMeetupAccess(db, meetupId, me.id);
    if (!access) {
      return c.json({ error: "forbidden" }, 403);
    }
    if (access.group_status !== "active") {
      return c.json({ error: "group_archived_readonly" }, 409);
    }

    const body = await c.req.json().catch(() => null);
    const parsed = createProposalSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const placeRes = await db.query<{ privacy: string; owner_group_id: string | null }>(
      "SELECT privacy, owner_group_id FROM places WHERE id = $1 LIMIT 1",
      [parsed.data.placeId],
    );
    const place = placeRes.rows[0];
    if (!place) {
      return c.json({ error: "place_not_found" }, 404);
    }
    if (place.privacy === "private" && place.owner_group_id !== access.group_id) {
      return c.json({ error: "private_place_forbidden" }, 403);
    }

    try {
      const inserted = await db.query<{ id: string }>(
        `INSERT INTO place_proposals (meetup_id, place_id, proposed_by_user_id, note)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [meetupId, parsed.data.placeId, me.id, parsed.data.note],
      );
      return c.json({ id: inserted.rows[0]?.id, placeId: parsed.data.placeId }, 201);
    } catch (err) {
      if ((err as { code?: string }).code === "23505") {
        return c.json({ error: "proposal_already_exists" }, 409);
      }
      throw err;
    }
  });

  router.post("/v1/meetups/:meetupId/proposals/:proposalId/vote", authGuard, async (c) => {
    const me = c.get("user");
    const meetupId = c.req.param("meetupId");
    const proposalId = c.req.param("proposalId");
    const access = await getMeetupAccess(db, meetupId, me.id);
    if (!access) {
      return c.json({ error: "forbidden" }, 403);
    }
    if (access.group_status !== "active") {
      return c.json({ error: "group_archived_readonly" }, 409);
    }
    if (access.voting_closes_at && access.voting_closes_at.getTime() <= Date.now()) {
      return c.json({ error: "voting_closed" }, 409);
    }

    const propCheck = await db.query(
      "SELECT 1 FROM place_proposals WHERE id = $1 AND meetup_id = $2",
      [proposalId, meetupId],
    );
    if (propCheck.rowCount === 0) {
      return c.json({ error: "proposal_not_found" }, 404);
    }

    await db.query(
      `INSERT INTO place_votes (proposal_id, user_id)
       VALUES ($1, $2)
       ON CONFLICT (proposal_id, user_id) DO NOTHING`,
      [proposalId, me.id],
    );
    return c.json({ proposalId, voted: true }, 200);
  });

  router.delete("/v1/meetups/:meetupId/proposals/:proposalId/vote", authGuard, async (c) => {
    const me = c.get("user");
    const meetupId = c.req.param("meetupId");
    const proposalId = c.req.param("proposalId");
    const access = await getMeetupAccess(db, meetupId, me.id);
    if (!access) {
      return c.json({ error: "forbidden" }, 403);
    }

    await db.query("DELETE FROM place_votes WHERE proposal_id = $1 AND user_id = $2", [
      proposalId,
      me.id,
    ]);
    return c.body(null, 204);
  });

  router.post("/v1/meetups/:meetupId/voting/close", authGuard, async (c) => {
    const me = c.get("user");
    const meetupId = c.req.param("meetupId");
    const access = await getMeetupAccess(db, meetupId, me.id);
    if (!access) {
      return c.json({ error: "forbidden" }, 403);
    }

    const canClose =
      access.created_by_user_id === me.id ||
      access.member_role === "owner" ||
      access.member_role === "admin";
    if (!canClose) {
      return c.json({ error: "only_organizer_can_close_voting" }, 403);
    }

    const rawBody = await c.req.json().catch(() => ({}));
    const parsed = closeVotingSchema.safeParse(rawBody ?? {});
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const propRes = await db.query<{
      proposal_id: string;
      place_id: string;
      created_at: Date;
      voter_ids: string[];
    }>(
      `SELECT
         pp.id AS proposal_id,
         pp.place_id,
         pp.created_at,
         COALESCE(array_agg(pv.user_id) FILTER (WHERE pv.user_id IS NOT NULL), '{}') AS voter_ids
       FROM place_proposals pp
       LEFT JOIN place_votes pv ON pv.proposal_id = pp.id
       WHERE pp.meetup_id = $1
       GROUP BY pp.id`,
      [meetupId],
    );

    const summary = tallyPlaceVotes(
      propRes.rows.map((r) => ({
        proposalId: r.proposal_id,
        placeId: r.place_id,
        voterUserIds: r.voter_ids,
        createdAtIso: r.created_at.toISOString(),
      })),
      parsed.data.tiebreakProposalId,
    );

    if (!summary.winnerProposalId) {
      return c.json(
        {
          error: summary.isTie ? "tie_requires_organizer_tiebreak" : "no_votes_cast",
          summary,
        },
        409,
      );
    }

    const winner = propRes.rows.find((r) => r.proposal_id === summary.winnerProposalId);
    if (!winner) {
      return c.json({ error: "internal_error" }, 500);
    }

    await db.query(
      `UPDATE meetups
       SET selected_place_id = $2,
           status = 'scheduled',
           voting_closes_at = COALESCE(voting_closes_at, now()),
           updated_at = now()
       WHERE id = $1`,
      [meetupId, winner.place_id],
    );

    return c.json(
      {
        meetupId,
        selectedPlaceId: winner.place_id,
        winnerProposalId: winner.proposal_id,
        summary,
      },
      200,
    );
  });

  return router;
}
