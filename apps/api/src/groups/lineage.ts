import type { Pool, PoolClient } from "pg";

type Queryable = Pick<Pool, "query"> | Pick<PoolClient, "query">;

/**
 * Retorna o próprio groupId mais todos os grupos ancestrais que foram mesclados
 * (recursivamente) para originá-lo. Permite leitura unificada de histórico, locais
 * e estatísticas sem duplicar nem alterar os registros imutáveis dos grupos arquivados.
 */
export async function getGroupLineageIds(db: Queryable, groupId: string): Promise<string[]> {
  const res = await db.query<{ id: string }>(
    `WITH RECURSIVE lineage(id) AS (
       SELECT $1::uuid
       UNION
       SELECT src.source_id
       FROM group_merges gm
       JOIN lineage l ON l.id = gm.new_group_id
       CROSS JOIN LATERAL (VALUES (gm.source_group_a_id), (gm.source_group_b_id)) AS src(source_id)
     )
     SELECT id FROM lineage`,
    [groupId],
  );
  return res.rows.map((r) => r.id);
}

/**
 * Retorna todos os grupos dos quais o usuário é membro ativo + todos os grupos
 * ancestrais absorvidos por mesclagem nesses grupos.
 */
export async function getUserAccessibleGroupIds(db: Queryable, userId: string): Promise<string[]> {
  const res = await db.query<{ id: string }>(
    `WITH RECURSIVE accessible(id) AS (
       SELECT group_id
       FROM group_members
       WHERE user_id = $1 AND status = 'active'
       UNION
       SELECT src.source_id
       FROM group_merges gm
       JOIN accessible a ON a.id = gm.new_group_id
       CROSS JOIN LATERAL (VALUES (gm.source_group_a_id), (gm.source_group_b_id)) AS src(source_id)
     )
     SELECT id FROM accessible`,
    [userId],
  );
  return res.rows.map((r) => r.id);
}

/**
 * Verifica se o usuário pode LER um encontro (membro ativo do grupo do encontro OU
 * membro ativo de um grupo sucessor resultante de mesclagem).
 */
export async function canReadMeetupViaLineage(
  db: Queryable,
  meetupId: string,
  userId: string,
): Promise<{
  allowed: boolean;
  groupId: string;
  groupStatus: string;
  groupModules: string[];
  meetupModules: string[] | null;
} | null> {
  const meetupRes = await db.query<{
    group_id: string;
    group_status: string;
    group_modules: string[];
    meetup_modules: string[] | null;
  }>(
    `SELECT m.group_id, g.status AS group_status, g.enabled_modules AS group_modules, m.enabled_modules AS meetup_modules
     FROM meetups m
     JOIN groups g ON g.id = m.group_id
     WHERE m.id = $1
     LIMIT 1`,
    [meetupId],
  );
  const meetup = meetupRes.rows[0];
  if (!meetup) {
    return null;
  }

  const accessible = await getUserAccessibleGroupIds(db, userId);
  return {
    allowed: accessible.includes(meetup.group_id),
    groupId: meetup.group_id,
    groupStatus: meetup.group_status,
    groupModules: meetup.group_modules,
    meetupModules: meetup.meetup_modules,
  };
}
