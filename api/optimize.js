import { adviseCareer, generateCareerKit, optimizeResume, parseUploadedResume } from "../lib/gemini.mjs";
import { checkRateLimit } from "../lib/runtime.mjs";

const ALLOWED_MODES = new Set(["optimize", "advisor", "career_kit", "parse_cv"]);
const MAX_BASE64_CHARS = 5_800_000; // ~4.2 MB binário

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const rl = checkRateLimit(req, { bucket: "optimize", max: 18, windowMs: 60_000 });
  if (!rl.allowed) {
    res.setHeader("Retry-After", String(rl.retryAfterSec || 60));
    return res.status(429).json({ error: "Muitas requisições de IA em sequência. Aguarde 1 minuto e tente novamente." });
  }

  const mode = req.query?.mode || req.body?.mode || "optimize";
  if (!ALLOWED_MODES.has(mode)) {
    return res.status(400).json({ error: "Modo de operação inválido." });
  }

  const { resume, jobDescription, customApiKey, language, question, context, profile, experiences, fileBase64, mimeType, textContent, fileName } = req.body || {};
  if (fileBase64 && String(fileBase64).length > MAX_BASE64_CHARS) {
    return res.status(413).json({ error: "Arquivo muito grande (máximo 4 MB)." });
  }

  const apiKey = customApiKey || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(400).json({
      error: "Chave de API do Gemini não informada. Forneça a chave no painel ou configure GEMINI_API_KEY na Vercel."
    });
  }

  try {
    if (mode === "advisor") {
      const advice = await adviseCareer({ question, context, apiKey, deadlineMs: 45000 });
      return res.status(200).json(advice);
    }
    if (mode === "career_kit") {
      const kit = await generateCareerKit({ profile, experiences, apiKey, deadlineMs: 45000 });
      return res.status(200).json(kit);
    }
    if (mode === "parse_cv") {
      const parsed = await parseUploadedResume({ fileBase64, mimeType, textContent, fileName, apiKey, deadlineMs: 45000 });
      return res.status(200).json(parsed);
    }
    // Margem abaixo do maxDuration configurado no vercel.json (60s).
    const tailored = await optimizeResume({ resume, jobDescription, apiKey, language, deadlineMs: 45000 });
    return res.status(200).json(tailored);
  } catch (err) {
    return res.status(err.status || 500).json({ error: `Erro na IA: ${err.message}` });
  }
}
