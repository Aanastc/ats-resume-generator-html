// Utilitários de ambiente compartilhados.

// Na Vercel (serverless) o sistema de arquivos é somente leitura, exceto /tmp.
export const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

// Operações caras (refresh de vagas, sync do portfólio) exigem o CRON_SECRET quando ele está configurado.
// Sem CRON_SECRET (ex.: ambiente local), a operação é liberada.
export function isAuthorized(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return !IS_SERVERLESS;
  const header = req.headers?.authorization || "";
  return header === `Bearer ${secret}`;
}

// Rate limiter simples em memória por IP/chave para proteger rotas caras de IA.
const rateBuckets = new Map();
export function checkRateLimit(req, { bucket = "default", max = 20, windowMs = 60_000 } = {}) {
  const forwarded = String(req.headers?.["x-forwarded-for"] || "").split(",")[0].trim();
  const ip = forwarded || req.socket?.remoteAddress || "local";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    if (rateBuckets.size > 500) {
      for (const [k, v] of rateBuckets.entries()) {
        if (now > v.resetAt) rateBuckets.delete(k);
      }
    }
    return { allowed: true, remaining: max - 1 };
  }
  if (entry.count >= max) {
    return { allowed: false, remaining: 0, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  entry.count += 1;
  return { allowed: true, remaining: max - entry.count };
}
