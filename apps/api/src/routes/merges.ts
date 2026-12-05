import { randomBytes } from "node:crypto";
import {
  type ModuleKey,
  createGroupMergeProposalSchema,
  mergeEnabledModules,
  respondGroupMergeProposalSchema,
} from "@favo/shared";
import { Hono } from "hono";
import type { Pool, PoolClient } from "pg";
import { type AuthVariables, requireAuth } from "../auth/middleware.js";
import type { ApiConfig } from "../config.js";
import { getGroupLineageIds } from "../groups/lineage.js";

function slugifyMergeName(name: string): string {
  const base = name
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `${base || "favo"}-${randomBytes(3).toString("hex")}`;
}

interface SourceGroupRow {
  id: string;
  slug: string;
  name: string;
  status: "active" | "archived_readonly";
  cover_object_key: string | null;
  cover_url: string | null;
  enabled_modules: ModuleKey[];
}

interface ExecuteMergeParams {
  sourceGroupAId: string;
  sourceGroupBId: string;
  approvedByAUserId: string;
  approvedByBUserId: string;
  newName: string;
  newDescription: string;
  newVisibility: "closed" | "open";
  newOpenJoinMode: "instant" | "approval";
  newIsPublicListing: boolean;
  newPreset: string;
  newEnabledModules: ModuleKey[];
  coverSource: "none" | "group_a" | "group_b";
}

async function executeAtomicMerge(client: PoolClient, params: ExecuteMergeParams) {
  // Trava determinística por ordem de UUID evita deadlock em mesclagens concorrentes.
  const [firstId, secondId] =
    params.sourceGroupAId < params.sourceGroupBId
      ? [params.sourceGroupAId, params.sourceGroupBId]
      : [params.sourceGroupBId, params.sourceGroupAId];

  const locked = await client.query<SourceGroupRow>(
    `SELECT id, slug, name, status, cover_object_key, cover_url, enabled_modules
     FROM groups
     WHERE id IN ($1, $2)
     ORDER BY id ASC
     FOR UPDATE`,
    [firstId, secondId],
  );

  const groupA = locked.rows.find((r) => r.id === params.sourceGroupAId);
  const groupB = locked.rows.find((r) => r.id === params.sourceGroupBId);
  if (!groupA || !groupB) {
    throw new Error("group_not_found");
  }
  if (groupA.status !== "active" || groupB.status !== "active") {
    throw new Error("group_archived_readonly");
  }

  let coverObjectKey: string | null = null;
  let coverUrl: string | null = null;
  if (params.coverSource === "group_a") {
    coverObjectKey = groupA.cover_object_key;
    coverUrl = groupA.cover_url;
  } else if (params.coverSource === "group_b") {
    coverObjectKey = groupB.cover_object_key;
    coverUrl = groupB.cover_url;
  }

  const slug = slugifyMergeName(params.newName);
  const createdRes = await client.query<{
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
  }>(
    `INSERT INTO groups (
       slug, name, description, visibility, open_join_mode,
       is_public_listing, cover_object_key, cover_url, preset, enabled_modules, created_by_user_id
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING id, slug, name, description, visibility, open_join_mode,
               is_public_listing, status, cover_url, preset, enabled_modules`,
    [
      slug,
      params.newName,
      params.newDescription,
      params.newVisibility,
      params.newOpenJoinMode,
      params.newIsPublicListing,
      coverObjectKey,
      coverUrl,
      params.newPreset,
      params.newEnabledModules,
      params.approvedByAUserId,
    ],
  );

  const newGroup = createdRes.rows[0];
  if (!newGroup) {
    throw new Error("merge_group_creation_failed");
  }

  // Unifica membros ativos de ambos os grupos sem duplicação, preservando o papel mais alto.
  await client.query(
    `INSERT INTO group_members (group_id, user_id, role, status)
     SELECT
       $1::uuid AS group_id,
       gm.user_id,
       CASE
         WHEN gm.user_id = $4::uuid OR gm.user_id = $5::uuid THEN 'owner'
         WHEN BOOL_OR(gm.role IN ('owner', 'admin')) THEN 'admin'
         ELSE 'member'
       END AS role,
       'active' AS status
     FROM group_members gm
     WHERE gm.group_id IN ($2::uuid, $3::uuid) AND gm.status = 'active'
     GROUP BY gm.user_id`,
    [
      newGroup.id,
      params.sourceGroupAId,
      params.sourceGroupBId,
      params.approvedByAUserId,
      params.approvedByBUserId,
    ],
  );

  // Registro imutável da linhagem (ADR 004).
  const mergeRec = await client.query<{ id: string; merged_at: string }>(
    `INSERT INTO group_merges (
       new_group_id, source_group_a_id, source_group_b_id,
       approved_by_a_user_id, approved_by_b_user_id
     )
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, merged_at`,
    [
      newGroup.id,
      params.sourceGroupAId,
      params.sourceGroupBId,
      params.approvedByAUserId,
      params.approvedByBUserId,
    ],
  );

  // Arquiva os dois grupos originais em modo só-leitura (preservando todo o histórico intacto).
  await client.query(
    `UPDATE groups
     SET status = 'archived_readonly', is_public_listing = FALSE, updated_at = now()
     WHERE id IN ($1, $2)`,
    [params.sourceGroupAId, params.sourceGroupBId],
  );

  // Cancela eventuais outras propostas pendentes que envolvam A ou B.
  await client.query(
    `UPDATE group_merge_proposals
     SET status = 'cancelled', resolved_at = now()
     WHERE status = 'pending'
       AND (
         source_group_a_id IN ($1, $2)
         OR source_group_b_id IN ($1, $2)
       )`,
    [params.sourceGroupAId, params.sourceGroupBId],
  );

  return {
    mergeId: mergeRec.rows[0]?.id,
    mergedAt: mergeRec.rows[0]?.merged_at,
    newGroup: {
      id: newGroup.id,
      slug: newGroup.slug,
      name: newGroup.name,
      description: newGroup.description,
      visibility: newGroup.visibility,
      openJoinMode: newGroup.open_join_mode,
      isPublicListing: newGroup.is_public_listing,
      status: newGroup.status,
      coverUrl: newGroup.cover_url,
      preset: newGroup.preset,
      enabledModules: newGroup.enabled_modules,
    },
    archivedGroupIds: [params.sourceGroupAId, params.sourceGroupBId],
  };
}

export function createMergeRoutes(db: Pool, config: ApiConfig): Hono<{ Variables: AuthVariables }> {
  const router = new Hono<{ Variables: AuthVariables }>();
  const authGuard = requireAuth(db, config);

  router.get("/v1/groups/merge-proposals", authGuard, async (c) => {
    const me = c.get("user");
    const res = await db.query<{
      id: string;
      source_group_a_id: string;
      source_group_a_name: string;
      source_group_b_id: string;
      source_group_b_name: string;
      proposed_by_user_id: string;
      proposed_by_name: string;
      new_name: string;
      new_description: string;
      new_visibility: "closed" | "open";
      new_preset: string;
      new_enabled_modules: string[];
      cover_source: string;
      status: string;
      resulting_group_id: string | null;
      created_at: string;
      resolved_at: string | null;
      can_approve: boolean;
    }>(
      `SELECT
         p.id, p.source_group_a_id, ga.name AS source_group_a_name,
         p.source_group_b_id, gb.name AS source_group_b_name,
         p.proposed_by_user_id, u.display_name AS proposed_by_name,
         p.new_name, p.new_description, p.new_visibility, p.new_preset,
         p.new_enabled_modules, p.cover_source, p.status, p.resulting_group_id,
         p.created_at, p.resolved_at,
         EXISTS (
           SELECT 1 FROM group_members gm
           WHERE gm.group_id = p.source_group_b_id
             AND gm.user_id = $1
             AND gm.status = 'active'
             AND gm.role IN ('owner', 'admin')
         ) AND p.status = 'pending' AS can_approve
       FROM group_merge_proposals p
       JOIN groups ga ON ga.id = p.source_group_a_id
       JOIN groups gb ON gb.id = p.source_group_b_id
       JOIN users u ON u.id = p.proposed_by_user_id
       WHERE EXISTS (
         SELECT 1 FROM group_members gm
         WHERE gm.user_id = $1
           AND gm.status = 'active'
           AND gm.group_id IN (p.source_group_a_id, p.source_group_b_id)
       )
       ORDER BY p.created_at DESC
       LIMIT 50`,
      [me.id],
    );

    return c.json(
      {
        proposals: res.rows.map((r) => ({
          id: r.id,
          sourceGroupAId: r.source_group_a_id,
          sourceGroupAName: r.source_group_a_name,
          sourceGroupBId: r.source_group_b_id,
          sourceGroupBName: r.source_group_b_name,
          proposedByUserId: r.proposed_by_user_id,
          proposedByName: r.proposed_by_name,
          newName: r.new_name,
          newDescription: r.new_description,
          newVisibility: r.new_visibility,
          newPreset: r.new_preset,
          newEnabledModules: r.new_enabled_modules,
          coverSource: r.cover_source,
          status: r.status,
          resultingGroupId: r.resulting_group_id,
          createdAt: r.created_at,
          resolvedAt: r.resolved_at,
          canApprove: r.can_approve,
        })),
      },
      200,
    );
  });

  router.post("/v1/groups/merge-proposals", authGuard, async (c) => {
    const me = c.get("user");
    const body = await c.req.json().catch(() => null);
    const parsed = createGroupMergeProposalSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const data = parsed.data;
    const groupsRes = await db.query<{
      id: string;
      status: string;
      enabled_modules: ModuleKey[];
      my_role: string | null;
    }>(
      `SELECT g.id, g.status, g.enabled_modules, gm.role AS my_role
       FROM groups g
       LEFT JOIN group_members gm
         ON gm.group_id = g.id AND gm.user_id = $3 AND gm.status = 'active'
       WHERE g.id IN ($1, $2)`,
      [data.sourceGroupAId, data.sourceGroupBId, me.id],
    );

    const groupA = groupsRes.rows.find((r) => r.id === data.sourceGroupAId);
    const groupB = groupsRes.rows.find((r) => r.id === data.sourceGroupBId);
    if (!groupA || !groupB) {
      return c.json({ error: "group_not_found" }, 404);
    }
    if (groupA.status !== "active" || groupB.status !== "active") {
      return c.json({ error: "group_archived_readonly" }, 409);
    }
    if (groupA.my_role !== "owner" && groupA.my_role !== "admin") {
      return c.json({ error: "forbidden_source_group_a" }, 403);
    }

    const resolvedModules = data.newEnabledModules
      ? Array.from(new Set(data.newEnabledModules))
      : mergeEnabledModules(groupA.enabled_modules, groupB.enabled_modules);

    const isAdminOfB = groupB.my_role === "owner" || groupB.my_role === "admin";

    if (isAdminOfB && data.executeImmediately) {
      const client = await db.connect();
      try {
        await client.query("BEGIN");
        const result = await executeAtomicMerge(client, {
          sourceGroupAId: data.sourceGroupAId,
          sourceGroupBId: data.sourceGroupBId,
          approvedByAUserId: me.id,
          approvedByBUserId: me.id,
          newName: data.newName,
          newDescription: data.newDescription,
          newVisibility: data.newVisibility,
          newOpenJoinMode: data.newOpenJoinMode,
          newIsPublicListing: data.newIsPublicListing,
          newPreset: data.newPreset,
          newEnabledModules: resolvedModules,
          coverSource: data.coverSource,
        });

        const propRes = await client.query<{ id: string }>(
          `INSERT INTO group_merge_proposals (
             source_group_a_id, source_group_b_id, proposed_by_user_id,
             new_name, new_description, new_visibility, new_open_join_mode,
             new_is_public_listing, new_preset, new_enabled_modules, cover_source,
             status, reviewed_by_user_id, resulting_group_id, resolved_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'approved', $3, $12, now())
           RETURNING id`,
          [
            data.sourceGroupAId,
            data.sourceGroupBId,
            me.id,
            data.newName,
            data.newDescription,
            data.newVisibility,
            data.newOpenJoinMode,
            data.newIsPublicListing,
            data.newPreset,
            resolvedModules,
            data.coverSource,
            result.newGroup.id,
          ],
        );

        await client.query("COMMIT");
        return c.json(
          {
            status: "approved",
            proposalId: propRes.rows[0]?.id,
            ...result,
          },
          201,
        );
      } catch (err) {
        await client.query("ROLLBACK");
        if (err instanceof Error && err.message === "group_archived_readonly") {
          return c.json({ error: "group_archived_readonly" }, 409);
        }
        throw err;
      } finally {
        client.release();
      }
    }

    // Governança em duas etapas: cria proposta pendente aguardando admin do grupo B.
    const pendingRes = await db.query<{ id: string; created_at: string }>(
      `INSERT INTO group_merge_proposals (
         source_group_a_id, source_group_b_id, proposed_by_user_id,
         new_name, new_description, new_visibility, new_open_join_mode,
         new_is_public_listing, new_preset, new_enabled_modules, cover_source
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING id, created_at`,
      [
        data.sourceGroupAId,
        data.sourceGroupBId,
        me.id,
        data.newName,
        data.newDescription,
        data.newVisibility,
        data.newOpenJoinMode,
        data.newIsPublicListing,
        data.newPreset,
        resolvedModules,
        data.coverSource,
      ],
    );

    return c.json(
      {
        status: "pending",
        proposalId: pendingRes.rows[0]?.id,
        sourceGroupAId: data.sourceGroupAId,
        sourceGroupBId: data.sourceGroupBId,
        newName: data.newName,
        newEnabledModules: resolvedModules,
        createdAt: pendingRes.rows[0]?.created_at,
      },
      202,
    );
  });

  router.post("/v1/groups/merge-proposals/:proposalId/respond", authGuard, async (c) => {
    const me = c.get("user");
    const proposalId = c.req.param("proposalId");
    const body = await c.req.json().catch(() => null);
    const parsed = respondGroupMergeProposalSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const propRes = await db.query<{
      id: string;
      source_group_a_id: string;
      source_group_b_id: string;
      proposed_by_user_id: string;
      new_name: string;
      new_description: string;
      new_visibility: "closed" | "open";
      new_open_join_mode: "instant" | "approval";
      new_is_public_listing: boolean;
      new_preset: string;
      new_enabled_modules: ModuleKey[];
      cover_source: "none" | "group_a" | "group_b";
      status: string;
    }>("SELECT * FROM group_merge_proposals WHERE id = $1 LIMIT 1", [proposalId]);

    const proposal = propRes.rows[0];
    if (!proposal) {
      return c.json({ error: "not_found" }, 404);
    }
    if (proposal.status !== "pending") {
      return c.json({ error: "proposal_already_resolved" }, 409);
    }

    if (parsed.data.action === "cancel") {
      const adminA = await db.query(
        `SELECT 1 FROM group_members
         WHERE group_id = $1 AND user_id = $2 AND status = 'active' AND role IN ('owner', 'admin')`,
        [proposal.source_group_a_id, me.id],
      );
      if (proposal.proposed_by_user_id !== me.id && adminA.rowCount === 0) {
        return c.json({ error: "forbidden" }, 403);
      }
      await db.query(
        `UPDATE group_merge_proposals
         SET status = 'cancelled', reviewed_by_user_id = $2, resolved_at = now()
         WHERE id = $1`,
        [proposalId, me.id],
      );
      return c.json({ proposalId, status: "cancelled" }, 200);
    }

    // Aprovar ou rejeitar requer admin/owner do grupo B.
    const adminB = await db.query(
      `SELECT 1 FROM group_members
       WHERE group_id = $1 AND user_id = $2 AND status = 'active' AND role IN ('owner', 'admin')`,
      [proposal.source_group_b_id, me.id],
    );
    if (adminB.rowCount === 0) {
      return c.json({ error: "forbidden_source_group_b" }, 403);
    }

    if (parsed.data.action === "reject") {
      await db.query(
        `UPDATE group_merge_proposals
         SET status = 'rejected', reviewed_by_user_id = $2, resolved_at = now()
         WHERE id = $1`,
        [proposalId, me.id],
      );
      return c.json({ proposalId, status: "rejected" }, 200);
    }

    // Approve: executa a transação atômica de mesclagem criando o 3º grupo.
    const client = await db.connect();
    try {
      await client.query("BEGIN");
      const result = await executeAtomicMerge(client, {
        sourceGroupAId: proposal.source_group_a_id,
        sourceGroupBId: proposal.source_group_b_id,
        approvedByAUserId: proposal.proposed_by_user_id,
        approvedByBUserId: me.id,
        newName: proposal.new_name,
        newDescription: proposal.new_description,
        newVisibility: proposal.new_visibility,
        newOpenJoinMode: proposal.new_open_join_mode,
        newIsPublicListing: proposal.new_is_public_listing,
        newPreset: proposal.new_preset,
        newEnabledModules: proposal.new_enabled_modules,
        coverSource: proposal.cover_source,
      });

      await client.query(
        `UPDATE group_merge_proposals
         SET status = 'approved', reviewed_by_user_id = $2, resulting_group_id = $3, resolved_at = now()
         WHERE id = $1`,
        [proposalId, me.id, result.newGroup.id],
      );

      await client.query("COMMIT");
      return c.json({ proposalId, status: "approved", ...result }, 200);
    } catch (err) {
      await client.query("ROLLBACK");
      if (err instanceof Error && err.message === "group_archived_readonly") {
        return c.json({ error: "group_archived_readonly" }, 409);
      }
      throw err;
    } finally {
      client.release();
    }
  });

  // Auditoria de linhagem: mostra de quais grupos este grupo veio OU para qual 3º grupo foi mesclado.
  router.get("/v1/groups/:groupId/lineage", authGuard, async (c) => {
    const me = c.get("user");
    const groupId = c.req.param("groupId");
    const member = await db.query(
      "SELECT 1 FROM group_members WHERE group_id = $1 AND user_id = $2 AND status = 'active'",
      [groupId, me.id],
    );
    if (member.rowCount === 0) {
      return c.json({ error: "forbidden" }, 403);
    }

    const mergedFromRes = await db.query<{
      id: string;
      merged_at: string;
      source_group_a_id: string;
      source_a_name: string;
      source_a_slug: string;
      source_group_b_id: string;
      source_b_name: string;
      source_b_slug: string;
      approved_a_name: string;
      approved_b_name: string;
    }>(
      `SELECT
         gm.id, gm.merged_at,
         gm.source_group_a_id, ga.name AS source_a_name, ga.slug AS source_a_slug,
         gm.source_group_b_id, gb.name AS source_b_name, gb.slug AS source_b_slug,
         ua.display_name AS approved_a_name, ub.display_name AS approved_b_name
       FROM group_merges gm
       JOIN groups ga ON ga.id = gm.source_group_a_id
       JOIN groups gb ON gb.id = gm.source_group_b_id
       JOIN users ua ON ua.id = gm.approved_by_a_user_id
       JOIN users ub ON ub.id = gm.approved_by_b_user_id
       WHERE gm.new_group_id = $1
       LIMIT 1`,
      [groupId],
    );

    const mergedIntoRes = await db.query<{
      id: string;
      slug: string;
      name: string;
      merged_at: string;
    }>(
      `SELECT g.id, g.slug, g.name, gm.merged_at
       FROM group_merges gm
       JOIN groups g ON g.id = gm.new_group_id
       WHERE gm.source_group_a_id = $1 OR gm.source_group_b_id = $1
       LIMIT 1`,
      [groupId],
    );

    const lineageIds = await getGroupLineageIds(db, groupId);
    const fromRow = mergedFromRes.rows[0];
    const intoRow = mergedIntoRes.rows[0];

    return c.json(
      {
        groupId,
        ancestorGroupIds: lineageIds.filter((id) => id !== groupId),
        mergedFrom: fromRow
          ? {
              mergeId: fromRow.id,
              mergedAt: fromRow.merged_at,
              sourceGroupA: {
                id: fromRow.source_group_a_id,
                slug: fromRow.source_a_slug,
                name: fromRow.source_a_name,
              },
              sourceGroupB: {
                id: fromRow.source_group_b_id,
                slug: fromRow.source_b_slug,
                name: fromRow.source_b_name,
              },
              approvedByAName: fromRow.approved_a_name,
              approvedByBName: fromRow.approved_b_name,
            }
          : null,
        mergedInto: intoRow
          ? {
              id: intoRow.id,
              slug: intoRow.slug,
              name: intoRow.name,
              mergedAt: intoRow.merged_at,
            }
          : null,
      },
      200,
    );
  });

  return router;
}
