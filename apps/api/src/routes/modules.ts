import {
  GROUP_PRESETS,
  MODULE_CATALOG,
  type ModuleKey,
  consolidateGroupStats,
  createModuleEntrySchema,
  resolveMeetupEffectiveModules,
  updateGroupModulesSchema,
  updateMeetupModulesSchema,
  validateModulePayload,
} from "@favo/shared";
import { Hono } from "hono";
import type { Pool } from "pg";
import { type AuthVariables, requireAuth } from "../auth/middleware.js";
import type { ApiConfig } from "../config.js";

interface ModuleEntryRow {
  id: string;
  meetup_id: string;
  module_key: string;
  payload: unknown;
  created_by_user_id: string;
  author_name: string;
  created_at: string;
  updated_at: string;
}

export function createModuleRoutes(
  db: Pool,
  config: ApiConfig,
): Hono<{ Variables: AuthVariables }> {
  const router = new Hono<{ Variables: AuthVariables }>();
  const authGuard = requireAuth(db, config);

  router.get("/v1/modules/catalog", (c) => {
    return c.json(
      {
        modules: Object.values(MODULE_CATALOG),
        presets: Object.values(GROUP_PRESETS),
      },
      200,
    );
  });

  router.patch("/v1/groups/:groupId/modules", authGuard, async (c) => {
    const me = c.get("user");
    const groupId = c.req.param("groupId");
    const body = await c.req.json().catch(() => null);
    const parsed = updateGroupModulesSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const actorRes = await db.query<{ status: string; role: string; preset: string }>(
      `SELECT g.status, g.preset, gm.role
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

    const uniqueModules = Array.from(new Set(parsed.data.enabledModules));
    const nextPreset = parsed.data.preset ?? actor.preset;
    await db.query(
      `UPDATE groups
       SET enabled_modules = $2, preset = $3, updated_at = now()
       WHERE id = $1`,
      [groupId, uniqueModules, nextPreset],
    );

    return c.json(
      {
        groupId,
        preset: nextPreset,
        enabledModules: uniqueModules,
      },
      200,
    );
  });

  router.patch("/v1/meetups/:meetupId/modules", authGuard, async (c) => {
    const me = c.get("user");
    const meetupId = c.req.param("meetupId");
    const body = await c.req.json().catch(() => null);
    const parsed = updateMeetupModulesSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const access = await db.query<{ status: string; group_modules: ModuleKey[] }>(
      `SELECT g.status, g.enabled_modules AS group_modules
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

    const nextOverride = parsed.data.enabledModules
      ? Array.from(new Set(parsed.data.enabledModules))
      : null;

    await db.query(
      `UPDATE meetups
       SET enabled_modules = $2, updated_at = now()
       WHERE id = $1`,
      [meetupId, nextOverride],
    );

    return c.json(
      {
        meetupId,
        enabledModules: nextOverride,
        effectiveModules: resolveMeetupEffectiveModules(row.group_modules, nextOverride),
      },
      200,
    );
  });

  router.get("/v1/meetups/:meetupId/module-entries", authGuard, async (c) => {
    const me = c.get("user");
    const meetupId = c.req.param("meetupId");
    const moduleKeyFilter = c.req.query("moduleKey") ?? null;

    const access = await db.query<{
      group_modules: ModuleKey[];
      meetup_modules: ModuleKey[] | null;
    }>(
      `SELECT g.enabled_modules AS group_modules, m.enabled_modules AS meetup_modules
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

    const res = await db.query<ModuleEntryRow>(
      `SELECT
         e.id, e.meetup_id, e.module_key, e.payload, e.created_by_user_id,
         u.display_name AS author_name, e.created_at, e.updated_at
       FROM meetup_module_entries e
       JOIN users u ON u.id = e.created_by_user_id
       WHERE e.meetup_id = $1
         AND ($2::text IS NULL OR e.module_key = $2::text)
       ORDER BY e.created_at DESC`,
      [meetupId, moduleKeyFilter],
    );

    return c.json(
      {
        meetupId,
        effectiveModules: resolveMeetupEffectiveModules(row.group_modules, row.meetup_modules),
        entries: res.rows.map((entry) => ({
          id: entry.id,
          meetupId: entry.meetup_id,
          moduleKey: entry.module_key,
          payload: entry.payload,
          createdByUserId: entry.created_by_user_id,
          authorName: entry.author_name,
          createdAt: entry.created_at,
          updatedAt: entry.updated_at,
        })),
      },
      200,
    );
  });

  router.post("/v1/meetups/:meetupId/module-entries", authGuard, async (c) => {
    const me = c.get("user");
    const meetupId = c.req.param("meetupId");
    const body = await c.req.json().catch(() => null);
    const parsed = createModuleEntrySchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const access = await db.query<{
      status: string;
      group_modules: ModuleKey[];
      meetup_modules: ModuleKey[] | null;
    }>(
      `SELECT g.status, g.enabled_modules AS group_modules, m.enabled_modules AS meetup_modules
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

    const effective = resolveMeetupEffectiveModules(row.group_modules, row.meetup_modules);
    if (!effective.includes(parsed.data.moduleKey)) {
      return c.json(
        {
          error: "module_not_enabled",
          moduleKey: parsed.data.moduleKey,
          effectiveModules: effective,
        },
        400,
      );
    }

    const inserted = await db.query<{ id: string; created_at: string; updated_at: string }>(
      `INSERT INTO meetup_module_entries (meetup_id, module_key, payload, created_by_user_id)
       VALUES ($1, $2, $3::jsonb, $4)
       RETURNING id, created_at, updated_at`,
      [meetupId, parsed.data.moduleKey, JSON.stringify(parsed.data.payload), me.id],
    );

    const saved = inserted.rows[0];
    return c.json(
      {
        id: saved?.id,
        meetupId,
        moduleKey: parsed.data.moduleKey,
        payload: parsed.data.payload,
        createdByUserId: me.id,
        authorName: me.displayName,
        createdAt: saved?.created_at,
        updatedAt: saved?.updated_at,
      },
      201,
    );
  });

  router.patch("/v1/meetups/:meetupId/module-entries/:entryId", authGuard, async (c) => {
    const me = c.get("user");
    const meetupId = c.req.param("meetupId");
    const entryId = c.req.param("entryId");
    const body = (await c.req.json().catch(() => null)) as { payload?: unknown } | null;

    const access = await db.query<{
      status: string;
      role: string;
      module_key: string;
      created_by_user_id: string;
    }>(
      `SELECT g.status, gm.role, e.module_key, e.created_by_user_id
       FROM meetup_module_entries e
       JOIN meetups m ON m.id = e.meetup_id
       JOIN groups g ON g.id = m.group_id
       JOIN group_members gm ON gm.group_id = m.group_id
       WHERE e.id = $1 AND e.meetup_id = $2 AND gm.user_id = $3 AND gm.status = 'active'`,
      [entryId, meetupId, me.id],
    );
    const row = access.rows[0];
    if (!row) {
      return c.json({ error: "not_found" }, 404);
    }
    if (row.status !== "active") {
      return c.json({ error: "group_archived_readonly" }, 409);
    }
    if (row.created_by_user_id !== me.id && row.role !== "owner" && row.role !== "admin") {
      return c.json({ error: "forbidden" }, 403);
    }

    const parsed = validateModulePayload(row.module_key, body?.payload);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const updated = await db.query<{ updated_at: string }>(
      `UPDATE meetup_module_entries
       SET payload = $2::jsonb, updated_at = now()
       WHERE id = $1
       RETURNING updated_at`,
      [entryId, JSON.stringify(parsed.data.payload)],
    );

    return c.json(
      {
        id: entryId,
        meetupId,
        moduleKey: row.module_key,
        payload: parsed.data.payload,
        updatedAt: updated.rows[0]?.updated_at,
      },
      200,
    );
  });

  router.delete("/v1/meetups/:meetupId/module-entries/:entryId", authGuard, async (c) => {
    const me = c.get("user");
    const meetupId = c.req.param("meetupId");
    const entryId = c.req.param("entryId");

    const access = await db.query<{
      status: string;
      role: string;
      created_by_user_id: string;
    }>(
      `SELECT g.status, gm.role, e.created_by_user_id
       FROM meetup_module_entries e
       JOIN meetups m ON m.id = e.meetup_id
       JOIN groups g ON g.id = m.group_id
       JOIN group_members gm ON gm.group_id = m.group_id
       WHERE e.id = $1 AND e.meetup_id = $2 AND gm.user_id = $3 AND gm.status = 'active'`,
      [entryId, meetupId, me.id],
    );
    const row = access.rows[0];
    if (!row) {
      return c.json({ error: "not_found" }, 404);
    }
    if (row.status !== "active") {
      return c.json({ error: "group_archived_readonly" }, 409);
    }
    if (row.created_by_user_id !== me.id && row.role !== "owner" && row.role !== "admin") {
      return c.json({ error: "forbidden" }, 403);
    }

    await db.query("DELETE FROM meetup_module_entries WHERE id = $1", [entryId]);
    return c.json({ deleted: true, id: entryId }, 200);
  });

  // Consolidação de estatísticas e vencedores entre TODAS as sessões do grupo (#13).
  router.get("/v1/groups/:groupId/stats", authGuard, async (c) => {
    const me = c.get("user");
    const groupId = c.req.param("groupId");
    const member = await db.query(
      "SELECT 1 FROM group_members WHERE group_id = $1 AND user_id = $2 AND status = 'active'",
      [groupId, me.id],
    );
    if (member.rowCount === 0) {
      return c.json({ error: "forbidden" }, 403);
    }

    const sessionsRes = await db.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count
       FROM meetups
       WHERE group_id = $1 AND status <> 'cancelled'`,
      [groupId],
    );
    const totalSessions = Number(sessionsRes.rows[0]?.count ?? 0);

    const entriesRes = await db.query<{
      id: string;
      meetup_id: string;
      module_key: string;
      payload: unknown;
      created_at: string;
    }>(
      `SELECT e.id, e.meetup_id, e.module_key, e.payload, e.created_at
       FROM meetup_module_entries e
       JOIN meetups m ON m.id = e.meetup_id
       WHERE m.group_id = $1 AND m.status <> 'cancelled'
       ORDER BY e.created_at ASC`,
      [groupId],
    );

    const stats = consolidateGroupStats(
      entriesRes.rows.map((r) => ({
        id: r.id,
        meetupId: r.meetup_id,
        moduleKey: r.module_key,
        payload: r.payload,
        createdAt: r.created_at,
      })),
      totalSessions,
    );

    return c.json({ groupId, stats }, 200);
  });

  return router;
}
