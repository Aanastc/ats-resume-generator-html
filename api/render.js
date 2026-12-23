import fs from "node:fs";
import path from "node:path";
import { exportDocxHandler } from "../lib/docx.mjs";
import { renderResumeHtml } from "../lib/render.mjs";

const ALLOWED_ORIGINS = new Set(
  [
    "https://ana-leticia-ac-portifolio-7cxi.vercel.app",
    "https://ats-resume-generator-html-virid.vercel.app",
    "http://localhost:5173",
    "http://localhost:3000",
    process.env.PORTFOLIO_ORIGIN,
  ].filter(Boolean)
);

function setCorsHeaders(req, res) {
  const origin = req.headers?.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function loadDefaultResume(root, lang) {
  const candidates =
    lang === "en"
      ? ["resume-senior-fullstack-devops.json", "resume.json", "resume.example.json"]
      : ["resume.json", "resume-pt.json", "resume.example.json"];
  for (const filename of candidates) {
    const filePath = path.join(root, "data", filename);
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf8"));
    }
  }
  return {};
}

export default function handler(req, res) {
  setCorsHeaders(req, res);
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  const fmt = String(req.query?.format || "").toLowerCase();
  const lang = String(req.query?.lang || "pt").toLowerCase();
  const url = String(req.url || "");
  const root = process.cwd();

  if (fmt === "docx" || url.includes("/export-docx")) {
    if (req.method === "GET") {
      req.body = loadDefaultResume(root, lang);
    }
    return exportDocxHandler(req, res);
  }

  if (req.method !== "POST" && req.method !== "GET") {
    return res.status(405).send("Method Not Allowed");
  }

  try {
    const template = fs.readFileSync(path.join(root, "templates", "ats.html"), "utf8");
    const css = fs.readFileSync(path.join(root, "templates", "style.css"), "utf8");
    const resumeData = req.method === "GET" ? loadDefaultResume(root, lang) : req.body || {};

    const html = renderResumeHtml(resumeData, { template, css });

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=300");
    return res.status(200).send(html);
  } catch (err) {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.status(500).send(`Erro ao renderizar HTML: ${err.message}`);
  }
}
