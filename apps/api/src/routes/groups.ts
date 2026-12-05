import { randomBytes } from "node:crypto";
import {
  addMemberSchema,
  createGroupSchema,
  resolveInitialModules,
  updateCoverSchema,
} from "@favo/shared";
import { Hono } from "hono";
import type { Pool } from "pg";
import { type AuthVariables, requireAuth } from "../auth/middleware.js";
import type { ApiConfig } from "../config.js";

function slugifyName(name: string): string {
  const base = name
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const suffix = randomBytes(3).toString("hex");
  return `${base || "favo"}-${suffix}`;
}

interface GroupRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  visibility: "closed" | "open";
  open_join_mode: "instant" | "approval";
  is_public_listing: boolean;
  status: "active" | "archived_readonly";
  cover_url: string | null;
  preset: string;
  enabled_modules: string[];
}

function toGroupView(row: GroupRow) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    visibility: row.visibility,
    openJoinMode: row.open_join_mode,
    isPublicListing: row.is_public_listing,
    status: row.status,
    coverUrl: row.cover_url,
    preset: row.preset,
    enabledModules: row.enabled_modules,
  };
}

export function createGroupRoutes(db: Pool, config: ApiConfig): Hono<{ Variables: AuthVariables }> {
  const router = new Hono<{ Variables: AuthVariables }>();
  const authGuard = requireAuth(db, config);

  // Diretório público opt-in para SEO (Invariante 3): só grupos abertos ativos com listagem pública.
  router.get("/v1/public/groups", async (c) => {
    const res = await db.query<{
      slug: string;
      name: string;
      description: string;
      cover_url: string | null;
      preset: string;
      enabled_modules: string[];
      member_count: string;
    }>(
      `SELECT
         g.slug,
         g.name,
         g.description,
         g.cover_url,
         g.preset,
         g.enabled_modules,
         COUNT(gm.user_id) FILTER (WHERE gm.status = 'active')::text AS member_count
       FROM groups g
       LEFT JOIN group_members gm ON gm.group_id = g.id
       WHERE g.visibility = 'open'
         AND g.is_public_listing = TRUE
         AND g.status = 'active'
       GROUP BY g.id
       ORDER BY COUNT(gm.user_id) FILTER (WHERE gm.status = 'active') DESC, g.updated_at DESC
       LIMIT 50`,
    );

    c.header("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    return c.json(
      {
        groups: res.rows.map((row) => ({
          slug: row.slug,
          name: row.name,
          description: row.description,
          coverUrl: row.cover_url,
          preset: row.preset,
          enabledModules: row.enabled_modules,
          memberCount: Number(row.member_count),
        })),
      },
      200,
    );
  });

  // Rota pública opt-in para SEO (Invariante 3): só grupos abertos com is_public_listing = true.
  router.get("/v1/public/groups/:slug", async (c) => {
    const slug = c.req.param("slug");
    const res = await db.query<{
      slug: string;
      name: string;
      description: string;
      cover_url: string | null;
      preset: string;
      enabled_modules: string[];
      member_count: string;
    }>(
      `SELECT
         g.slug,
         g.name,
         g.description,
         g.cover_url,
         g.preset,
         g.enabled_modules,
         COUNT(gm.user_id) FILTER (WHERE gm.status = 'active')::text AS member_count
       FROM groups g
       LEFT JOIN group_members gm ON gm.group_id = g.id
       WHERE g.slug = $1
         AND g.visibility = 'open'
         AND g.is_public_listing = TRUE
         AND g.status = 'active'
       GROUP BY g.id
       LIMIT 1`,
      [slug],
    );

    const row = res.rows[0];
    if (!row) {
      return c.json({ error: "not_found" }, 404);
    }

    c.header("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    return c.json(
      {
        slug: row.slug,
        name: row.name,
        description: row.description,
        coverUrl: row.cover_url,
        preset: row.preset,
        enabledModules: row.enabled_modules,
        memberCount: Number(row.member_count),
      },
      200,
    );
  });

  router.get("/v1/groups", authGuard, async (c) => {
    const me = c.get("user");
    const res = await db.query<GroupRow & { member_role: string }>(
      `SELECT
         g.id, g.slug, g.name, g.description, g.visibility, g.open_join_mode,
         g.is_public_listing, g.status, g.cover_url, g.preset, g.enabled_modules,
         gm.role AS member_role
       FROM groups g
       JOIN group_members gm ON gm.group_id = g.id
       WHERE gm.user_id = $1 AND gm.status = 'active'
       ORDER BY g.updated_at DESC`,
      [me.id],
    );

    return c.json(
      {
        groups: res.rows.map((row) => ({
          ...toGroupView(row),
          myRole: row.member_role,
        })),
      },
      200,
    );
  });

  router.post("/v1/groups", authGuard, async (c) => {
    const me = c.get("user");
    const body = await c.req.json().catch(() => null);
    const parsed = createGroupSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const { name, description, visibility, openJoinMode, isPublicListing, preset, enabledModules } =
      parsed.data;
    const modules = resolveInitialModules(preset, enabledModules);
    const slug = slugifyName(name);

    const client = await db.connect();
    try {
      await client.query("BEGIN");
      const groupRes = await client.query<GroupRow>(
        `INSERT INTO groups (
           slug, name, description, visibility, open_join_mode,
           is_public_listing, preset, enabled_modules, created_by_user_id
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id, slug, name, description, visibility, open_join_mode,
                   is_public_listing, status, cover_url, preset, enabled_modules`,
        [
          slug,
          name,
          description,
          visibility,
          openJoinMode,
          isPublicListing,
          preset,
          modules,
          me.id,
        ],
      );
      const group = groupRes.rows[0];
      if (!group) {
        await client.query("ROLLBACK");
        return c.json({ error: "internal_error" }, 500);
      }

      await client.query(
        `INSERT INTO group_members (group_id, user_id, role, status)
         VALUES ($1, $2, 'owner', 'active')`,
        [group.id, me.id],
      );
      await client.query("COMMIT");

      return c.json(toGroupView(group), 201);
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  });

  router.post("/v1/groups/:groupId/join", authGuard, async (c) => {
    const me = c.get("user");
    const groupId = c.req.param("groupId");
    const groupRes = await db.query<{
      id: string;
      visibility: string;
      open_join_mode: string;
      status: string;
    }>("SELECT id, visibility, open_join_mode, status FROM groups WHERE id = $1 LIMIT 1", [
      groupId,
    ]);
    const group = groupRes.rows[0];
    if (!group) {
      return c.json({ error: "not_found" }, 404);
    }
    if (group.status !== "active") {
      return c.json({ error: "group_archived_readonly" }, 409);
    }
    if (group.visibility !== "open") {
      return c.json({ error: "group_closed" }, 403);
    }

    const memberStatus = group.open_join_mode === "instant" ? "active" : "pending";
    await db.query(
      `INSERT INTO group_members (group_id, user_id, role, status)
       VALUES ($1, $2, 'member', $3)
       ON CONFLICT (group_id, user_id)
       DO UPDATE SET status = CASE WHEN group_members.status = 'active' THEN 'active' ELSE EXCLUDED.status END`,
      [group.id, me.id, memberStatus],
    );

    return c.json({ groupId: group.id, status: memberStatus }, 200);
  });

  router.post("/v1/groups/:groupId/members", authGuard, async (c) => {
    const me = c.get("user");
    const groupId = c.req.param("groupId");
    const body = await c.req.json().catch(() => null);
    const parsed = addMemberSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const check = await db.query<{ status: string; role: string }>(
      `SELECT g.status, gm.role
       FROM groups g
       JOIN group_members gm ON gm.group_id = g.id
       WHERE g.id = $1 AND gm.user_id = $2 AND gm.status = 'active'`,
      [groupId, me.id],
    );
    const actor = check.rows[0];
    if (!actor || (actor.role !== "owner" && actor.role !== "admin")) {
      return c.json({ error: "forbidden" }, 403);
    }
    if (actor.status !== "active") {
      return c.json({ error: "group_archived_readonly" }, 409);
    }

    await db.query(
      `INSERT INTO group_members (group_id, user_id, role, status)
       VALUES ($1, $2, $3, 'active')
       ON CONFLICT (group_id, user_id)
       DO UPDATE SET status = 'active', role = EXCLUDED.role`,
      [groupId, parsed.data.userId, parsed.data.role],
    );

    return c.json(
      { groupId, userId: parsed.data.userId, role: parsed.data.role, status: "active" },
      200,
    );
  });

  router.patch("/v1/groups/:groupId/cover", authGuard, async (c) => {
    const me = c.get("user");
    const groupId = c.req.param("groupId");
    const body = await c.req.json().catch(() => null);
    const parsed = updateCoverSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const actorRes = await db.query<{ status: string; role: string }>(
      `SELECT g.status, gm.role
       FROM groups g
       JOIN group_members gm ON gm.group_id = g.id
       WHERE g.id = $1 AND gm.user_id = $2 AND gm.status = 'active'`,
      [groupId, me.id],
    );
    const actor = actorRes.rows[0];
    if (!actor || (actor.role !== "owner" && actor.role !== "admin")) {
      return c.json({ error: "forbidden" }, 403);
    }
    if (actor.status !== "active") {
      return c.json({ error: "group_archived_readonly" }, 409);
    }

    const attRes = await db.query<{ object_key: string; purpose: string; status: string }>(
      `SELECT object_key, purpose, status
       FROM attachments
       WHERE id = $1 AND group_id = $2`,
      [parsed.data.attachmentId, groupId],
    );
    const att = attRes.rows[0];
    if (!att || att.purpose !== "group_cover" || att.status !== "ready") {
      return c.json({ error: "invalid_cover_attachment" }, 400);
    }

    const publicBase = config.s3PublicBaseUrl.replace(/\/$/, "");
    const coverUrl = `${publicBase}/${att.object_key}`;
    await db.query(
      "UPDATE groups SET cover_object_key = $2, cover_url = $3, updated_at = now() WHERE id = $1",
      [groupId, att.object_key, coverUrl],
    );

    return c.json({ groupId, coverUrl }, 200);
  });

  return router;
}
