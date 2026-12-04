import type { Locale, ThemePreference } from "@favo/shared";
import type { MiddlewareHandler } from "hono";
import type { Pool } from "pg";
import type { ApiConfig } from "../config.js";
import { hashToken } from "./crypto.js";

export interface AuthUser {
  id: string;
  email: string;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  locale: Locale;
  themePreference: ThemePreference;
}

export interface AuthVariables {
  user: AuthUser;
  sessionId: string;
}

interface SessionUserRow {
  session_id: string;
  id: string;
  email: string;
  handle: string;
  display_name: string;
  avatar_url: string | null;
  locale: Locale;
  theme_preference: ThemePreference;
}

export function requireAuth(
  db: Pool,
  config: ApiConfig,
): MiddlewareHandler<{ Variables: AuthVariables }> {
  return async (c, next) => {
    const authHeader = c.req.header("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return c.json({ error: "unauthorized" }, 401);
    }

    const rawToken = authHeader.slice("Bearer ".length).trim();
    if (!rawToken) {
      return c.json({ error: "unauthorized" }, 401);
    }

    const tokenHash = hashToken(rawToken, config.sessionSecret);
    const result = await db.query<SessionUserRow>(
      `SELECT
         s.id AS session_id,
         u.id,
         u.email,
         u.handle,
         u.display_name,
         u.avatar_url,
         u.locale,
         u.theme_preference
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1
         AND s.revoked_at IS NULL
         AND s.expires_at > now()
       LIMIT 1`,
      [tokenHash],
    );

    const row = result.rows[0];
    if (!row) {
      return c.json({ error: "unauthorized" }, 401);
    }

    c.set("sessionId", row.session_id);
    c.set("user", {
      id: row.id,
      email: row.email,
      handle: row.handle,
      displayName: row.display_name,
      avatarUrl: row.avatar_url,
      locale: row.locale,
      themePreference: row.theme_preference,
    });

    await next();
  };
}
