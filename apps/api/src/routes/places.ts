import {
  type PlaceRecord,
  createPlaceNoteSchema,
  createPlaceSchema,
  redactPlaceForViewer,
} from "@favo/shared";
import { Hono } from "hono";
import type { Pool } from "pg";
import { type AuthVariables, requireAuth } from "../auth/middleware.js";
import type { ApiConfig } from "../config.js";
import { getGroupLineageIds, getUserAccessibleGroupIds } from "../groups/lineage.js";
import type { MapProvider } from "../maps/provider.js";

interface PlaceDbRow {
  id: string;
  name: string;
  privacy: "public" | "private";
  owner_group_id: string | null;
  provider: "manual" | "google_places" | "apple_maps" | "osm";
  provider_place_id: string | null;
  formatted_address: string;
  latitude: number;
  longitude: number;
  category: string;
}

interface FrequentPlaceRow extends PlaceDbRow {
  visit_count: string;
  last_visited_at: string;
}

function toPlaceRecord(row: PlaceDbRow): PlaceRecord {
  return {
    id: row.id,
    name: row.name,
    privacy: row.privacy,
    ownerGroupId: row.owner_group_id,
    provider: row.provider,
    providerPlaceId: row.provider_place_id,
    formattedAddress: row.formatted_address,
    latitude: row.latitude,
    longitude: row.longitude,
    category: row.category,
  };
}

export function createPlaceRoutes(
  db: Pool,
  config: ApiConfig,
  mapProvider: MapProvider,
): Hono<{ Variables: AuthVariables }> {
  const router = new Hono<{ Variables: AuthVariables }>();
  const authGuard = requireAuth(db, config);

  router.get("/v1/maps/search", authGuard, async (c) => {
    const q = c.req.query("q")?.trim();
    if (!q || q.length < 2) {
      return c.json({ error: "query_too_short" }, 400);
    }

    const latRaw = c.req.query("lat");
    const lngRaw = c.req.query("lng");
    const latitude = latRaw !== undefined ? Number(latRaw) : undefined;
    const longitude = lngRaw !== undefined ? Number(lngRaw) : undefined;

    if (
      (latitude !== undefined && Number.isNaN(latitude)) ||
      (longitude !== undefined && Number.isNaN(longitude))
    ) {
      return c.json({ error: "invalid_coordinates" }, 400);
    }

    const results = await mapProvider.searchPlaces({ query: q, latitude, longitude });
    return c.json({ results }, 200);
  });

  // Ranking geral de lugares mais frequentados pelo usuário (entre todos os seus grupos) (#9).
  router.get("/v1/places/frequent", authGuard, async (c) => {
    const me = c.get("user");
    const res = await db.query<FrequentPlaceRow>(
      `SELECT
         p.id, p.name, p.privacy, p.owner_group_id, p.provider, p.provider_place_id,
         p.formatted_address, p.latitude, p.longitude, p.category,
         COUNT(DISTINCT m.id)::text AS visit_count,
         MAX(m.starts_at)::text AS last_visited_at
       FROM meetups m
       JOIN group_members gm ON gm.group_id = m.group_id AND gm.user_id = $1 AND gm.status = 'active'
       JOIN places p ON p.id = m.selected_place_id
       WHERE m.status <> 'cancelled'
       GROUP BY p.id
       ORDER BY COUNT(DISTINCT m.id) DESC, MAX(m.starts_at) DESC
       LIMIT 50`,
      [me.id],
    );

    return c.json(
      {
        places: res.rows.map((row) => ({
          visitCount: Number(row.visit_count),
          lastVisitedAt: row.last_visited_at,
          place: redactPlaceForViewer(toPlaceRecord(row), true),
        })),
      },
      200,
    );
  });

  // Ranking de lugares mais frequentados de um grupo específico (inclui ancestrais mesclados) (#9, #16).
  router.get("/v1/groups/:groupId/places/frequent", authGuard, async (c) => {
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
    const res = await db.query<FrequentPlaceRow>(
      `SELECT
         p.id, p.name, p.privacy, p.owner_group_id, p.provider, p.provider_place_id,
         p.formatted_address, p.latitude, p.longitude, p.category,
         COUNT(DISTINCT m.id)::text AS visit_count,
         MAX(m.starts_at)::text AS last_visited_at
       FROM meetups m
       JOIN places p ON p.id = m.selected_place_id
       WHERE m.group_id = ANY($1::uuid[]) AND m.status <> 'cancelled'
       GROUP BY p.id
       ORDER BY COUNT(DISTINCT m.id) DESC, MAX(m.starts_at) DESC
       LIMIT 50`,
      [lineageIds],
    );

    return c.json(
      {
        groupId,
        places: res.rows.map((row) => ({
          visitCount: Number(row.visit_count),
          lastVisitedAt: row.last_visited_at,
          place: redactPlaceForViewer(toPlaceRecord(row), true),
        })),
      },
      200,
    );
  });

  // Lista locais conhecidos acessíveis ao usuário (públicos + privados dos seus grupos ativos e linhagem mesclada).
  router.get("/v1/places", authGuard, async (c) => {
    const me = c.get("user");
    const groupId = c.req.query("groupId") ?? null;
    const accessibleGroupIds = await getUserAccessibleGroupIds(db, me.id);
    const filterGroupIds = groupId ? await getGroupLineageIds(db, groupId) : null;

    const res = await db.query<PlaceDbRow>(
      `SELECT DISTINCT
         p.id, p.name, p.privacy, p.owner_group_id, p.provider, p.provider_place_id,
         p.formatted_address, p.latitude, p.longitude, p.category
       FROM places p
       WHERE (
         p.privacy = 'public'
         OR (p.privacy = 'private' AND p.owner_group_id = ANY($1::uuid[]))
       )
       AND ($2::uuid[] IS NULL OR p.privacy = 'public' OR p.owner_group_id = ANY($2::uuid[]))
       ORDER BY p.name ASC
       LIMIT 100`,
      [accessibleGroupIds, filterGroupIds],
    );

    return c.json(
      {
        places: res.rows.map((row) => redactPlaceForViewer(toPlaceRecord(row), true)),
      },
      200,
    );
  });

  router.post("/v1/places", authGuard, async (c) => {
    const me = c.get("user");
    const body = await c.req.json().catch(() => null);
    const parsed = createPlaceSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const data = parsed.data;
    if (data.privacy === "private" && data.ownerGroupId) {
      const memberCheck = await db.query<{ status: string }>(
        `SELECT g.status
         FROM group_members gm
         JOIN groups g ON g.id = gm.group_id
         WHERE gm.group_id = $1 AND gm.user_id = $2 AND gm.status = 'active'`,
        [data.ownerGroupId, me.id],
      );
      const group = memberCheck.rows[0];
      if (!group) {
        return c.json({ error: "forbidden" }, 403);
      }
      if (group.status !== "active") {
        return c.json({ error: "group_archived_readonly" }, 409);
      }
    }

    const inserted = await db.query<PlaceDbRow>(
      `INSERT INTO places (
         name, privacy, owner_group_id, created_by_user_id,
         provider, provider_place_id, formatted_address, latitude, longitude, category
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, name, privacy, owner_group_id, provider, provider_place_id,
                 formatted_address, latitude, longitude, category`,
      [
        data.name,
        data.privacy,
        data.ownerGroupId ?? null,
        me.id,
        data.provider,
        data.providerPlaceId ?? null,
        data.formattedAddress,
        data.latitude,
        data.longitude,
        data.category,
      ],
    );

    const row = inserted.rows[0];
    if (!row) {
      return c.json({ error: "internal_error" }, 500);
    }

    return c.json(redactPlaceForViewer(toPlaceRecord(row), true), 201);
  });

  router.get("/v1/places/:placeId", authGuard, async (c) => {
    const me = c.get("user");
    const placeId = c.req.param("placeId");

    const res = await db.query<PlaceDbRow>(
      `SELECT id, name, privacy, owner_group_id, provider, provider_place_id,
              formatted_address, latitude, longitude, category
       FROM places
       WHERE id = $1
       LIMIT 1`,
      [placeId],
    );
    const row = res.rows[0];
    if (!row) {
      return c.json({ error: "not_found" }, 404);
    }

    let canSeePrivate = row.privacy === "public";
    if (!canSeePrivate && row.owner_group_id) {
      const accessibleGroupIds = await getUserAccessibleGroupIds(db, me.id);
      if (accessibleGroupIds.includes(row.owner_group_id)) {
        canSeePrivate = true;
      } else {
        const authz = await db.query<{ allowed: boolean }>(
          `SELECT EXISTS (
             SELECT 1 FROM meetup_rsvps r
             JOIN meetups m ON m.id = r.meetup_id
             WHERE m.selected_place_id = $2 AND r.user_id = $1 AND r.status = 'going'
           ) AS allowed`,
          [me.id, row.id],
        );
        canSeePrivate = Boolean(authz.rows[0]?.allowed);
      }
    }

    return c.json(redactPlaceForViewer(toPlaceRecord(row), canSeePrivate), 200);
  });

  // Notas persistentes sobre um local (escopo de grupo + escopo pessoal privado) (#9).
  router.post("/v1/places/:placeId/notes", authGuard, async (c) => {
    const me = c.get("user");
    const placeId = c.req.param("placeId");
    const body = await c.req.json().catch(() => null);
    const parsed = createPlaceNoteSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const placeExists = await db.query("SELECT 1 FROM places WHERE id = $1", [placeId]);
    if (placeExists.rowCount === 0) {
      return c.json({ error: "place_not_found" }, 404);
    }

    if (parsed.data.scope === "group" && parsed.data.groupId) {
      const member = await db.query<{ status: string }>(
        `SELECT g.status
         FROM group_members gm
         JOIN groups g ON g.id = gm.group_id
         WHERE gm.group_id = $1 AND gm.user_id = $2 AND gm.status = 'active'`,
        [parsed.data.groupId, me.id],
      );
      if (member.rowCount === 0) {
        return c.json({ error: "forbidden" }, 403);
      }
      if (member.rows[0]?.status !== "active") {
        return c.json({ error: "group_archived_readonly" }, 409);
      }
    }

    const inserted = await db.query<{ id: string; created_at: string }>(
      `INSERT INTO place_notes (place_id, scope, group_id, author_user_id, sentiment, body)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, created_at`,
      [
        placeId,
        parsed.data.scope,
        parsed.data.groupId ?? null,
        me.id,
        parsed.data.sentiment ?? null,
        parsed.data.body,
      ],
    );

    return c.json(
      {
        id: inserted.rows[0]?.id,
        placeId,
        scope: parsed.data.scope,
        groupId: parsed.data.groupId ?? null,
        sentiment: parsed.data.sentiment ?? null,
        body: parsed.data.body,
        createdAt: inserted.rows[0]?.created_at,
      },
      201,
    );
  });

  router.get("/v1/places/:placeId/notes", authGuard, async (c) => {
    const me = c.get("user");
    const placeId = c.req.param("placeId");
    const groupId = c.req.query("groupId") ?? null;

    let noteGroupIds: string[] | null = null;
    if (groupId) {
      const member = await db.query(
        "SELECT 1 FROM group_members WHERE group_id = $1 AND user_id = $2 AND status = 'active'",
        [groupId, me.id],
      );
      if (member.rowCount === 0) {
        return c.json({ error: "forbidden" }, 403);
      }
      noteGroupIds = await getGroupLineageIds(db, groupId);
    }

    const res = await db.query<{
      id: string;
      scope: "group" | "personal";
      group_id: string | null;
      author_user_id: string;
      author_name: string;
      sentiment: string | null;
      body: string;
      created_at: string;
    }>(
      `SELECT
         pn.id, pn.scope, pn.group_id, pn.author_user_id,
         u.display_name AS author_name, pn.sentiment, pn.body, pn.created_at
       FROM place_notes pn
       JOIN users u ON u.id = pn.author_user_id
       WHERE pn.place_id = $1
         AND (
           (pn.scope = 'personal' AND pn.author_user_id = $2)
           OR ($3::uuid[] IS NOT NULL AND pn.scope = 'group' AND pn.group_id = ANY($3::uuid[]))
         )
       ORDER BY pn.created_at DESC`,
      [placeId, me.id, noteGroupIds],
    );

    const personalNotes = res.rows
      .filter((r) => r.scope === "personal")
      .map((r) => ({
        id: r.id,
        sentiment: r.sentiment,
        body: r.body,
        createdAt: r.created_at,
      }));
    const groupNotes = res.rows
      .filter((r) => r.scope === "group")
      .map((r) => ({
        id: r.id,
        authorName: r.author_name,
        sentiment: r.sentiment,
        body: r.body,
        createdAt: r.created_at,
      }));

    return c.json({ personalNotes, groupNotes }, 200);
  });

  return router;
}
