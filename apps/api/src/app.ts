import { Hono } from "hono";
import type { Pool } from "pg";
import type { ApiConfig } from "./config.js";
import { RealtimeHub } from "./realtime/hub.js";
import { createAuthRoutes } from "./routes/auth.js";
import { createChatRoutes } from "./routes/chat.js";
import { createFriendRoutes } from "./routes/friends.js";
import { createGroupRoutes } from "./routes/groups.js";
import { type StoragePresigner, createR2Presigner } from "./storage/r2.js";

export interface AppDependencies {
  db: Pool;
  config: ApiConfig;
  storage?: StoragePresigner;
  realtime?: RealtimeHub;
}

export function createApp({
  db,
  config,
  storage = createR2Presigner(config),
  realtime = new RealtimeHub(),
}: AppDependencies): Hono {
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
  app.route("/", createGroupRoutes(db, config));
  app.route("/", createChatRoutes(db, config, storage, realtime));

  app.notFound((c) => c.json({ error: "not_found" }, 404));

  return app;
}
