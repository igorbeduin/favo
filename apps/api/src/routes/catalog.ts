import type { CatalogSource } from "@favo/shared";
import { Hono } from "hono";
import type { Pool } from "pg";
import { type AuthVariables, requireAuth } from "../auth/middleware.js";
import type { CatalogProvider } from "../catalogs/provider.js";
import type { ApiConfig } from "../config.js";

const VALID_SOURCES = new Set<CatalogSource>(["scryfall", "bgg", "tmdb", "open_library"]);

export function createCatalogRoutes(
  db: Pool,
  config: ApiConfig,
  catalogProvider: CatalogProvider,
): Hono<{ Variables: AuthVariables }> {
  const router = new Hono<{ Variables: AuthVariables }>();
  const authGuard = requireAuth(db, config);

  // Autocomplete opcional de catálogos externos (Scryfall, BGG, TMDB, Open Library) com fallback manual (#14, #15).
  router.get("/v1/catalog/search", authGuard, async (c) => {
    const source = c.req.query("source") as CatalogSource | undefined;
    const q = c.req.query("q")?.trim();
    if (!source || !VALID_SOURCES.has(source)) {
      return c.json({ error: "invalid_catalog_source" }, 400);
    }
    if (!q || q.length < 2 || q.length > 120) {
      return c.json({ error: "invalid_query" }, 400);
    }

    const result = await catalogProvider.search(source, q);
    return c.json(result, 200);
  });

  return router;
}
