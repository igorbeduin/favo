import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { runMigrations } from "../src/db/migrate.js";
import { createDbPool } from "../src/db/pool.js";

const config = loadConfig();
const db = createDbPool(config.databaseUrl);
const app = createApp({ db, config });

beforeAll(async () => {
  await runMigrations(db);
});

afterAll(async () => {
  await db.end();
});

describe("health & PostGIS schema", () => {
  it("responds 200 on /health with database ok", async () => {
    const res = await app.request("/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok", database: "ok" });
  });

  it("verifies PostGIS extension and core tables exist after migrations", async () => {
    const ext = await db.query<{ extname: string }>(
      "SELECT extname FROM pg_extension WHERE extname = 'postgis'",
    );
    expect(ext.rowCount).toBe(1);

    const tables = await db.query<{ tablename: string }>(
      "SELECT tablename FROM pg_tables WHERE schemaname = 'public'",
    );
    const names = tables.rows.map((r) => r.tablename);
    expect(names).toEqual(
      expect.arrayContaining([
        "users",
        "friendships",
        "groups",
        "group_merges",
        "messages",
        "message_pins",
        "places",
        "meetups",
        "place_proposals",
        "place_votes",
      ]),
    );
  });
});
