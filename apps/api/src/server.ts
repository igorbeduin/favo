import type { IncomingMessage } from "node:http";
import { serve } from "@hono/node-server";
import { WebSocketServer } from "ws";
import { createApp } from "./app.js";
import { hashToken } from "./auth/crypto.js";
import { loadConfig } from "./config.js";
import { createDbPool } from "./db/pool.js";
import { RealtimeHub } from "./realtime/hub.js";

const config = loadConfig();
const db = createDbPool(config.databaseUrl);
const realtime = new RealtimeHub();
const app = createApp({ db, config, realtime });

const server = serve({ fetch: app.fetch, port: config.port }, (info) => {
  console.log(`Favo API listening on http://127.0.0.1:${info.port}`);
});

const wss = new WebSocketServer({ noServer: true });

server.on("upgrade", async (req: IncomingMessage, socket, head) => {
  try {
    const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "127.0.0.1"}`);
    const match = url.pathname.match(/^\/ws\/groups\/([0-9a-f-]{36})$/i);
    const groupId = match?.[1];
    const authHeader = req.headers.authorization;
    const rawToken = authHeader?.startsWith("Bearer ")
      ? authHeader.slice("Bearer ".length).trim()
      : url.searchParams.get("token")?.trim();

    if (!groupId || !rawToken) {
      socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
      socket.destroy();
      return;
    }

    const tokenHash = hashToken(rawToken, config.sessionSecret);
    const authRes = await db.query<{ user_id: string }>(
      `SELECT s.user_id
       FROM sessions s
       JOIN group_members gm ON gm.user_id = s.user_id
       WHERE s.token_hash = $1
         AND s.revoked_at IS NULL
         AND s.expires_at > now()
         AND gm.group_id = $2
         AND gm.status = 'active'
       LIMIT 1`,
      [tokenHash, groupId],
    );

    if (authRes.rowCount === 0) {
      socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
      socket.destroy();
      return;
    }

    const meetupId = url.searchParams.get("meetupId") || null;
    wss.handleUpgrade(req, socket, head, (ws) => {
      const unsubscribe = realtime.subscribeSocket(groupId, meetupId, ws);
      ws.on("close", unsubscribe);
      ws.on("error", unsubscribe);
    });
  } catch {
    socket.write("HTTP/1.1 500 Internal Server Error\r\n\r\n");
    socket.destroy();
  }
});
