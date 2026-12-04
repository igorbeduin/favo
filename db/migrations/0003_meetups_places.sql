-- 0003_meetups_places.sql
-- Locais conhecidos (públicos e privados com PostGIS), notas por local, encontros, RSVPs, votação e atas/notas.

CREATE TABLE IF NOT EXISTS places (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  privacy TEXT NOT NULL CHECK (privacy IN ('public', 'private')),
  owner_group_id UUID REFERENCES groups(id) ON DELETE CASCADE,
  created_by_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  provider TEXT NOT NULL DEFAULT 'manual' CHECK (provider IN ('manual', 'google_places', 'apple_maps', 'osm')),
  provider_place_id TEXT,
  formatted_address TEXT NOT NULL DEFAULT '',
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude >= -90 AND latitude <= 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude >= -180 AND longitude <= 180),
  location GEOGRAPHY(POINT, 4326) GENERATED ALWAYS AS (
    ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography
  ) STORED,
  category TEXT NOT NULL DEFAULT 'other',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (privacy = 'public' OR owner_group_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_places_location ON places USING GIST (location);
CREATE UNIQUE INDEX IF NOT EXISTS idx_places_provider_unique
  ON places (provider, provider_place_id)
  WHERE provider_place_id IS NOT NULL AND privacy = 'public';

CREATE TABLE IF NOT EXISTS place_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  place_id UUID NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  scope TEXT NOT NULL CHECK (scope IN ('group', 'personal')),
  group_id UUID REFERENCES groups(id) ON DELETE CASCADE,
  author_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sentiment TEXT CHECK (sentiment IN ('positive', 'neutral', 'warning', 'avoid')),
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((scope = 'group' AND group_id IS NOT NULL) OR (scope = 'personal' AND group_id IS NULL))
);

CREATE INDEX IF NOT EXISTS idx_place_notes_place ON place_notes (place_id, scope, group_id);

CREATE TABLE IF NOT EXISTS meetups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  origin_group_id UUID REFERENCES groups(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('voting', 'scheduled', 'completed', 'cancelled')),
  selected_place_id UUID REFERENCES places(id) ON DELETE SET NULL,
  voting_closes_at TIMESTAMPTZ,
  enabled_modules TEXT[],
  created_by_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_meetups_group_starts ON meetups (group_id, starts_at DESC);
CREATE INDEX IF NOT EXISTS idx_meetups_place ON meetups (selected_place_id) WHERE selected_place_id IS NOT NULL;

ALTER TABLE messages
  ADD CONSTRAINT fk_messages_meetup
  FOREIGN KEY (meetup_id) REFERENCES meetups(id) ON DELETE CASCADE;

ALTER TABLE message_pins
  ADD CONSTRAINT fk_message_pins_meetup
  FOREIGN KEY (meetup_id) REFERENCES meetups(id) ON DELETE CASCADE;

CREATE TABLE IF NOT EXISTS meetup_rsvps (
  meetup_id UUID NOT NULL REFERENCES meetups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('going', 'maybe', 'not_going')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (meetup_id, user_id)
);

CREATE TABLE IF NOT EXISTS place_proposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meetup_id UUID NOT NULL REFERENCES meetups(id) ON DELETE CASCADE,
  place_id UUID NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  proposed_by_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (meetup_id, place_id)
);

-- Votação multi-escolha: cada usuário pode votar em vários locais do mesmo encontro, uma vez por proposta.
CREATE TABLE IF NOT EXISTS place_votes (
  proposal_id UUID NOT NULL REFERENCES place_proposals(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (proposal_id, user_id)
);

CREATE TABLE IF NOT EXISTS session_minutes (
  meetup_id UUID PRIMARY KEY REFERENCES meetups(id) ON DELETE CASCADE,
  body_markdown TEXT NOT NULL DEFAULT '',
  last_edited_by_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS session_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meetup_id UUID NOT NULL REFERENCES meetups(id) ON DELETE CASCADE,
  author_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  visibility TEXT NOT NULL CHECK (visibility IN ('group', 'private')),
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (meetup_id, author_user_id, visibility)
);

-- Base extensível para os módulos combináveis da v1 (Magic, board games, cinema, clube do livro, esportes, eventos).
CREATE TABLE IF NOT EXISTS meetup_module_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meetup_id UUID NOT NULL REFERENCES meetups(id) ON DELETE CASCADE,
  module_key TEXT NOT NULL,
  payload JSONB NOT NULL,
  created_by_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_module_entries_meetup ON meetup_module_entries (meetup_id, module_key);
CREATE INDEX IF NOT EXISTS idx_module_entries_payload_gin ON meetup_module_entries USING GIN (payload);
