-- 0002_groups_chat.sql
-- Grupos (favos) abertos e fechados, membros, mesclagem não destrutiva, chat, anexos e fixados.

CREATE TABLE IF NOT EXISTS groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  visibility TEXT NOT NULL CHECK (visibility IN ('closed', 'open')),
  open_join_mode TEXT NOT NULL DEFAULT 'approval' CHECK (open_join_mode IN ('instant', 'approval')),
  is_public_listing BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived_readonly')),
  cover_object_key TEXT,
  cover_url TEXT,
  preset TEXT NOT NULL DEFAULT 'custom',
  enabled_modules TEXT[] NOT NULL DEFAULT ARRAY['session_minutes', 'session_notes'],
  created_by_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (visibility = 'open' OR is_public_listing = FALSE)
);

CREATE INDEX IF NOT EXISTS idx_groups_public_listing ON groups (is_public_listing, status)
  WHERE is_public_listing = TRUE AND status = 'active';

CREATE TABLE IF NOT EXISTS group_members (
  group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'member')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending', 'left')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_group_members_user ON group_members (user_id, status);

-- Registro imutável de mesclagem: cria sempre um 3º grupo mantendo os originais arquivados em só-leitura (ADR 004).
CREATE TABLE IF NOT EXISTS group_merges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  new_group_id UUID NOT NULL UNIQUE REFERENCES groups(id) ON DELETE RESTRICT,
  source_group_a_id UUID NOT NULL REFERENCES groups(id) ON DELETE RESTRICT,
  source_group_b_id UUID NOT NULL REFERENCES groups(id) ON DELETE RESTRICT,
  approved_by_a_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  approved_by_b_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  merged_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (source_group_a_id <> source_group_b_id),
  CHECK (new_group_id <> source_group_a_id AND new_group_id <> source_group_b_id)
);

CREATE TABLE IF NOT EXISTS attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  uploaded_by_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  object_key TEXT NOT NULL UNIQUE,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 26214400),
  purpose TEXT NOT NULL CHECK (purpose IN ('group_cover', 'chat_attachment', 'meetup_memory')),
  status TEXT NOT NULL DEFAULT 'pending_upload' CHECK (status IN ('pending_upload', 'ready')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_attachments_group ON attachments (group_id, created_at DESC);

-- Mensagens suportam canal geral do grupo (meetup_id IS NULL) e conversa por encontro (meetup_id NOT NULL).
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  meetup_id UUID,
  author_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  body TEXT NOT NULL DEFAULT '',
  attachment_id UUID REFERENCES attachments(id) ON DELETE SET NULL,
  edited_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(body)) > 0 OR attachment_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_messages_group_channel
  ON messages (group_id, meetup_id, created_at DESC);

CREATE TABLE IF NOT EXISTS message_pins (
  message_id UUID PRIMARY KEY REFERENCES messages(id) ON DELETE CASCADE,
  group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  meetup_id UUID,
  pinned_by_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  pinned_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_message_pins_group ON message_pins (group_id, meetup_id, pinned_at DESC);
