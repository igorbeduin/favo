import { Hono } from "hono";
import { compress } from "hono/compress";
import { cors } from "hono/cors";
import type { Pool } from "pg";
import { type CatalogProvider, createCatalogProvider } from "./catalogs/provider.js";
import type { ApiConfig } from "./config.js";
import { type MapProvider, createMapProvider } from "./maps/provider.js";
import { RealtimeHub } from "./realtime/hub.js";
import { createAuthRoutes } from "./routes/auth.js";
import { createCatalogRoutes } from "./routes/catalog.js";
import { createChatRoutes } from "./routes/chat.js";
import { createFriendRoutes } from "./routes/friends.js";
import { createGroupRoutes } from "./routes/groups.js";
import { createMeetupRoutes } from "./routes/meetups.js";
import { createMergeRoutes } from "./routes/merges.js";
import { createModuleRoutes } from "./routes/modules.js";
import { createPlaceRoutes } from "./routes/places.js";
import { createSessionRoutes } from "./routes/sessions.js";
import { createVotingRoutes } from "./routes/voting.js";
import { type StoragePresigner, createR2Presigner } from "./storage/r2.js";

export interface AppDependencies {
  db: Pool;
  config: ApiConfig;
  storage?: StoragePresigner;
  realtime?: RealtimeHub;
  mapProvider?: MapProvider;
  catalogProvider?: CatalogProvider;
}

export function createApp({
  db,
  config,
  storage = createR2Presigner(config),
  realtime = new RealtimeHub(),
  mapProvider = createMapProvider(config),
  catalogProvider = createCatalogProvider(config),
}: AppDependencies): Hono {
  const app = new Hono();
  const allowedOrigins = new Set([
    config.publicWebUrl.replace(/\/$/, ""),
    "http://localhost:4321",
    "http://127.0.0.1:4321",
  ]);

  app.use("*", compress());

  app.use("*", async (c, next) => {
    await next();
    c.header("X-Content-Type-Options", "nosniff");
    c.header("X-Frame-Options", "DENY");
    c.header("Referrer-Policy", "no-referrer");
    if (!c.res.headers.has("Cache-Control")) {
      c.header("Cache-Control", "no-store");
    }
  });

  app.use(
    "*",
    cors({
      origin: (origin) => (origin && allowedOrigins.has(origin) ? origin : ""),
      allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowHeaders: ["Authorization", "Content-Type"],
      maxAge: 600,
    }),
  );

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
  app.route("/", createMergeRoutes(db, config));
  app.route("/", createChatRoutes(db, config, storage, realtime));
  app.route("/", createPlaceRoutes(db, config, mapProvider));
  app.route("/", createMeetupRoutes(db, config));
  app.route("/", createVotingRoutes(db, config));
  app.route("/", createSessionRoutes(db, config));
  app.route("/", createModuleRoutes(db, config));
  app.route("/", createCatalogRoutes(db, config, catalogProvider));

  app.notFound((c) => c.json({ error: "not_found" }, 404));

  return app;
}
