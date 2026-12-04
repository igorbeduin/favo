import { loginSchema, registerSchema, updateProfileSchema } from "@favo/shared";
import { Hono } from "hono";
import type { Pool } from "pg";
import { generateOpaqueToken, hashPassword, hashToken, verifyPassword } from "../auth/crypto.js";
import { type AuthUser, type AuthVariables, requireAuth } from "../auth/middleware.js";
import type { ApiConfig } from "../config.js";

const SESSION_TTL_DAYS = 30;
const DUMMY_PASSWORD_HASH =
  "scrypt$00000000000000000000000000000000$000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000";

interface UserRow {
  id: string;
  email: string;
  handle: string;
  display_name: string;
  avatar_url: string | null;
  locale: "pt-BR" | "en";
  theme_preference: "system" | "light" | "dark";
  password_hash?: string | null;
}

function toUserProfile(row: UserRow): AuthUser {
  return {
    id: row.id,
    email: row.email,
    handle: row.handle,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    locale: row.locale,
    themePreference: row.theme_preference,
  };
}

async function createSession(
  db: Pool,
  config: ApiConfig,
  userId: string,
  userAgent: string | null,
): Promise<string> {
  const rawToken = generateOpaqueToken();
  const tokenHash = hashToken(rawToken, config.sessionSecret);
  await db.query(
    `INSERT INTO sessions (user_id, token_hash, user_agent, expires_at)
     VALUES ($1, $2, $3, now() + ($4 || ' days')::interval)`,
    [userId, tokenHash, userAgent, SESSION_TTL_DAYS],
  );
  return rawToken;
}

export function createAuthRoutes(db: Pool, config: ApiConfig): Hono<{ Variables: AuthVariables }> {
  const router = new Hono<{ Variables: AuthVariables }>();
  const authGuard = requireAuth(db, config);

  router.post("/v1/auth/register", async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const { email, handle, displayName, password, locale } = parsed.data;
    const passwordHash = await hashPassword(password);

    try {
      const inserted = await db.query<UserRow>(
        `INSERT INTO users (email, handle, display_name, password_hash, locale)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, email, handle, display_name, avatar_url, locale, theme_preference`,
        [email, handle, displayName, passwordHash, locale],
      );
      const user = inserted.rows[0];
      if (!user) {
        return c.json({ error: "internal_error" }, 500);
      }

      const token = await createSession(db, config, user.id, c.req.header("user-agent") ?? null);
      return c.json({ token, user: toUserProfile(user) }, 201);
    } catch (err) {
      const pgCode = (err as { code?: string }).code;
      if (pgCode === "23505") {
        return c.json({ error: "account_conflict" }, 409);
      }
      throw err;
    }
  });

  router.post("/v1/auth/login", async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const { email, password } = parsed.data;
    const res = await db.query<UserRow>(
      `SELECT id, email, handle, display_name, avatar_url, locale, theme_preference, password_hash
       FROM users
       WHERE lower(email) = lower($1)
       LIMIT 1`,
      [email],
    );
    const user = res.rows[0];
    const hashToCheck = user?.password_hash ?? DUMMY_PASSWORD_HASH;
    const valid = await verifyPassword(password, hashToCheck);

    if (!user || !user.password_hash || !valid) {
      return c.json({ error: "invalid_credentials" }, 401);
    }

    const token = await createSession(db, config, user.id, c.req.header("user-agent") ?? null);
    return c.json({ token, user: toUserProfile(user) }, 200);
  });

  router.post("/v1/auth/logout", authGuard, async (c) => {
    const sessionId = c.get("sessionId");
    await db.query("UPDATE sessions SET revoked_at = now() WHERE id = $1", [sessionId]);
    return c.body(null, 204);
  });

  router.get("/v1/me", authGuard, (c) => {
    return c.json(c.get("user"), 200);
  });

  router.patch("/v1/me", authGuard, async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "validation_error", details: parsed.error.flatten() }, 400);
    }

    const current = c.get("user");
    const updated = await db.query<UserRow>(
      `UPDATE users
       SET display_name = COALESCE($2, display_name),
           locale = COALESCE($3, locale),
           theme_preference = COALESCE($4, theme_preference),
           updated_at = now()
       WHERE id = $1
       RETURNING id, email, handle, display_name, avatar_url, locale, theme_preference`,
      [
        current.id,
        parsed.data.displayName ?? null,
        parsed.data.locale ?? null,
        parsed.data.themePreference ?? null,
      ],
    );

    const row = updated.rows[0];
    if (!row) {
      return c.json({ error: "not_found" }, 404);
    }
    return c.json(toUserProfile(row), 200);
  });

  return router;
}
