-- 0004_module_entries_updated_at.sql
-- Evolução de meetup_module_entries para suportar atualização (ex.: checklists e correções) e consultas consolidadas eficientes (#13).

ALTER TABLE meetup_module_entries
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_module_entries_meetup_created
  ON meetup_module_entries (meetup_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_module_entries_key
  ON meetup_module_entries (module_key);
