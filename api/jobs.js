import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { runJobSync } from "../scripts/fetch-jobs.mjs";
import { buildJobsResponse } from "../lib/jobs-filter.mjs";
import { IS_SERVERLESS, isAuthorized } from "../lib/runtime.mjs";

const LIVE_CACHE_PATH = path.join(os.tmpdir(), "jobs-cache-live.json");
const LIVE_COOLDOWN_MS = 5 * 60 * 1000; // 5 min cooldown para cliques manuais na Vercel

function readJsonSafe(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf8"));
    }
  } catch {
    // ignore corrupt/missing cache
  }
  return null;
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const { search = "", limit = 30, refresh = "false" } = req.query || {};
  const cachePath = path.join(process.cwd(), "data", "jobs-cache.json");
  const staticCache = readJsonSafe(cachePath);
  const liveCache = readJsonSafe(LIVE_CACHE_PATH);

  // Usa o cache mais recente disponível (estático do deploy vs atualização ao vivo em /tmp)
  let latestCache = staticCache;
  if (liveCache?.updated_at) {
    const liveTs = new Date(liveCache.updated_at).getTime();
    const staticTs = staticCache?.updated_at ? new Date(staticCache.updated_at).getTime() : 0;
    if (liveTs >= staticTs) latestCache = liveCache;
  }

  const wantsRefresh = refresh === "true";
  const authorized = isAuthorized(req);
  const lastLiveTs = liveCache?.updated_at ? new Date(liveCache.updated_at).getTime() : 0;
  const withinCooldown = !authorized && Date.now() - lastLiveTs < LIVE_COOLDOWN_MS;

  let cacheData = latestCache;
  let refreshedNow = false;

  try {
    if (wantsRefresh && !withinCooldown) {
      // Na Vercel, pulamos HEAD check de links de agregadores para concluir dentro de 60s
      cacheData = await runJobSync({ persist: !IS_SERVERLESS, verifyLinks: !IS_SERVERLESS });
      refreshedNow = true;
      try {
        fs.writeFileSync(LIVE_CACHE_PATH, JSON.stringify(cacheData), "utf8");
      } catch {
        // ignore /tmp write issues
      }
    } else if (!cacheData) {
      cacheData = await runJobSync({ persist: !IS_SERVERLESS, verifyLinks: !IS_SERVERLESS });
      refreshedNow = true;
    }
  } catch (err) {
    console.error("Erro ao carregar vagas:", err.message);
    if (!cacheData) {
      return res.status(500).json({ error: "Erro ao carregar banco de vagas." });
    }
  }

  if (wantsRefresh) {
    res.setHeader("Cache-Control", "no-store, max-age=0");
  } else {
    res.setHeader("Cache-Control", "s-maxage=900, stale-while-revalidate=3600");
  }

  const response = buildJobsResponse(cacheData, search, limit);
  response.refreshed_live = refreshedNow;
  if (wantsRefresh && withinCooldown) {
    response.cooldown_notice = "Vagas atualizadas há menos de 5 minutos — exibindo coleta recente.";
  }
  return res.status(200).json(response);
}
