import { type PlaceRecord, createPlaceSchema, redactPlaceForViewer } from "@favo/shared";
import { Hono } from "hono";
import type { Pool } from "pg";
import { type AuthVariables, requireAuth } from "../auth/middleware.js";
import type { ApiConfig } from "../config.js";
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
      const authz = await db.query<{ allowed: boolean }>(
        `SELECT EXISTS (
           SELECT 1 FROM group_members
           WHERE group_id = $1 AND user_id = $2 AND status = 'active'
         ) OR EXISTS (
           SELECT 1 FROM meetup_rsvps r
           JOIN meetups m ON m.id = r.meetup_id
           WHERE m.selected_place_id = $3 AND r.user_id = $2 AND r.status = 'going'
         ) AS allowed`,
        [row.owner_group_id, me.id, row.id],
      );
      canSeePrivate = Boolean(authz.rows[0]?.allowed);
    }

    return c.json(redactPlaceForViewer(toPlaceRecord(row), canSeePrivate), 200);
  });

  return router;
}
