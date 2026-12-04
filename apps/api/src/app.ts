import { Hono } from "hono";
import type { Pool } from "pg";
import type { ApiConfig } from "./config.js";
import { createAuthRoutes } from "./routes/auth.js";
import { createFriendRoutes } from "./routes/friends.js";

export interface AppDependencies {
  db: Pool;
  config: ApiConfig;
}

export function createApp({ db, config }: AppDependencies): Hono {
  const app = new Hono();

  app.get("/health", async (c) => {
    try {
      await db.query("SELECT 1");
      return c.json({ status: "ok", database: "ok" }, 200);
    } catch {
      return c.json({ status: "ok", database: "error" }, 503);
    }
  });

  app.route("/", createAuthRoutes(db, config));
  app.route("/", createFriendRoutes(db, config));

  app.notFound((c) => c.json({ error: "not_found" }, 404));

  return app;
}
