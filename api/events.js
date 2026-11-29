import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildEventsResponse } from "../lib/events.mjs";
import { isAuthorized } from "../lib/runtime.mjs";
import { runEventsSync } from "../scripts/fetch-events.mjs";

const LIVE_CACHE_PATH = path.join(os.tmpdir(), "events-cache-live.json");
const REFRESH_COOLDOWN_MS = 5 * 60 * 1000;

function readJsonSafe(filePath) {
  try {
    if (fs.existsSync(filePath)) return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    // ignore
  }
  return null;
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const { search = "", mode = "", topic = "", kind = "", window = "", limit = 120, refresh = "false" } = req.query || {};
  const cachePath = path.join(process.cwd(), "data", "events-cache.json");

  const wantsRefresh = refresh === "true";
  const authorized = isAuthorized(req);
  const liveCache = readJsonSafe(LIVE_CACHE_PATH);
  const liveAgeMs = liveCache?.updated_at ? Date.now() - new Date(liveCache.updated_at).getTime() : Infinity;

  let cacheData = null;
  try {
    if (wantsRefresh && (authorized || liveAgeMs > REFRESH_COOLDOWN_MS)) {
      cacheData = await runEventsSync({ writeDisk: false });
      try {
        fs.writeFileSync(LIVE_CACHE_PATH, JSON.stringify(cacheData), "utf8");
      } catch {
        // ignore tmp write errors
      }
    } else if (liveCache && liveAgeMs < 6 * 3600 * 1000) {
      cacheData = liveCache;
    } else {
      cacheData = readJsonSafe(cachePath) || (await runEventsSync({ writeDisk: false }));
    }
  } catch (err) {
    console.error("Erro ao carregar eventos:", err.message);
    cacheData = readJsonSafe(cachePath);
    if (!cacheData) return res.status(500).json({ error: "Erro ao carregar banco de eventos." });
  }

  res.setHeader("Cache-Control", wantsRefresh ? "no-store" : "s-maxage=3600, stale-while-revalidate=86400");
  return res.status(200).json(buildEventsResponse(cacheData, { search, mode, topic, kind, window, limit }));
}
