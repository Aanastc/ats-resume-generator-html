import { adviseCareer, optimizeResume } from "../lib/gemini.mjs";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const mode = req.query?.mode || req.body?.mode || "optimize";
  const { resume, jobDescription, customApiKey, language, question, context } = req.body || {};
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
    // Margem abaixo do maxDuration configurado no vercel.json (60s).
    const tailored = await optimizeResume({ resume, jobDescription, apiKey, language, deadlineMs: 45000 });
    return res.status(200).json(tailored);
  } catch (err) {
    return res.status(err.status || 500).json({ error: `Erro na IA: ${err.message}` });
  }
}
