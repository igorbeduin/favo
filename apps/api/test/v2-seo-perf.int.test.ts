import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { runMigrations } from "../src/db/migrate.js";
import { createDbPool } from "../src/db/pool.js";

const config = loadConfig();
const db = createDbPool(config.databaseUrl);
const app = createApp({ db, config });

async function registerUser(prefix: string) {
  const suffix = randomUUID().slice(0, 8);
  const res = await app.request("/v1/auth/register", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email: `${prefix}.${suffix}@favo.test`,
      handle: `${prefix}_${suffix}`,
      displayName: `Usuário ${prefix}`,
      password: "super-secret-password",
    }),
  });
  expect(res.status).toBe(201);
  return (await res.json()) as { token: string; user: { id: string } };
}

beforeAll(async () => {
  await runMigrations(db);
});

afterAll(async () => {
  await db.end();
});

describe("v2 #18: public SEO directory, Cache-Control and security headers", () => {
  it("lists only open active opt-in groups publicly and applies strict Cache-Control and security headers", async () => {
    const owner = await registerUser("seo_owner");

    const openListed = (await (
      await app.request("/v1/groups", {
        method: "POST",
        headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          name: "Clube Aberto SEO",
          visibility: "open",
          isPublicListing: true,
          preset: "book_club",
        }),
      })
    ).json()) as { id: string; slug: string };

    const openUnlisted = (await (
      await app.request("/v1/groups", {
        method: "POST",
        headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          name: "Clube Aberto Não Listado",
          visibility: "open",
          isPublicListing: false,
          preset: "cinema",
        }),
      })
    ).json()) as { slug: string };

    const closedGroup = (await (
      await app.request("/v1/groups", {
        method: "POST",
        headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
        body: JSON.stringify({
          name: "Grupo Fechado Privado",
          visibility: "closed",
          isPublicListing: false,
          preset: "magic",
        }),
      })
    ).json()) as { slug: string };

    // Public directory exposes ONLY open + isPublicListing + active groups
    const dirRes = await app.request("/v1/public/groups");
    expect(dirRes.status).toBe(200);
    expect(dirRes.headers.get("cache-control")).toContain("public");
    expect(dirRes.headers.get("x-content-type-options")).toBe("nosniff");
    expect(dirRes.headers.get("x-frame-options")).toBe("DENY");

    const dirBody = (await dirRes.json()) as { groups: Array<{ slug: string }> };
    const slugs = dirBody.groups.map((g) => g.slug);
    expect(slugs).toContain(openListed.slug);
    expect(slugs).not.toContain(openUnlisted.slug);
    expect(slugs).not.toContain(closedGroup.slug);

    // Authenticated private endpoints MUST enforce no-store
    const privRes = await app.request("/v1/groups", {
      headers: { authorization: `Bearer ${owner.token}` },
    });
    expect(privRes.status).toBe(200);
    expect(privRes.headers.get("cache-control")).toBe("no-store");

    // Public catalog is cacheable
    const catRes = await app.request("/v1/modules/catalog");
    expect(catRes.status).toBe(200);
    expect(catRes.headers.get("cache-control")).toContain("public");
  });
});
