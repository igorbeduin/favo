-- 0005_group_merge_proposals.sql
-- Governança de aprovação pelos admins dos dois grupos e índices de linhagem de mesclagem (#16, ADR 004).

CREATE TABLE IF NOT EXISTS group_merge_proposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_group_a_id UUID NOT NULL REFERENCES groups(id) ON DELETE RESTRICT,
  source_group_b_id UUID NOT NULL REFERENCES groups(id) ON DELETE RESTRICT,
  proposed_by_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  new_name TEXT NOT NULL,
  new_description TEXT NOT NULL DEFAULT '',
  new_visibility TEXT NOT NULL CHECK (new_visibility IN ('closed', 'open')),
  new_open_join_mode TEXT NOT NULL DEFAULT 'approval' CHECK (new_open_join_mode IN ('instant', 'approval')),
  new_is_public_listing BOOLEAN NOT NULL DEFAULT FALSE,
  new_preset TEXT NOT NULL DEFAULT 'custom',
  new_enabled_modules TEXT[] NOT NULL,
  cover_source TEXT NOT NULL DEFAULT 'none' CHECK (cover_source IN ('none', 'group_a', 'group_b')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  reviewed_by_user_id UUID REFERENCES users(id) ON DELETE RESTRICT,
  resulting_group_id UUID REFERENCES groups(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ,
  CHECK (source_group_a_id <> source_group_b_id),
  CHECK (new_visibility = 'open' OR new_is_public_listing = FALSE)
);

CREATE INDEX IF NOT EXISTS idx_group_merges_source_a ON group_merges (source_group_a_id);
CREATE INDEX IF NOT EXISTS idx_group_merges_source_b ON group_merges (source_group_b_id);
CREATE INDEX IF NOT EXISTS idx_merge_proposals_groups
  ON group_merge_proposals (status, source_group_a_id, source_group_b_id);
