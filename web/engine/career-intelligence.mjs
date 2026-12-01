// =============================================================================
// Career Intelligence Core Engine (Isomorphic ES Module)
// Pure deterministic analytics, explainable matching, action prioritization,
// readiness breakdown, conversion analytics, job search health & salary math.
// Zero fabrication: separates FACT / MEASURED vs SMALL_SAMPLE / UNKNOWN.
// =============================================================================
import {
  SKILL_BY_ID,
  SKILL_TAXONOMY,
  STAGE_RANK,
  extractSkillsFromText
} from "./skill-taxonomy.mjs";

export const DEFAULT_MATCH_WEIGHTS = {
  auto_history_trends: { stack: 26, experience: 20, seniority: 14, architecture: 16, language: 8, location_remote: 10, salary: 6 },
  fullstack: { stack: 25, experience: 20, seniority: 15, architecture: 12, language: 8, location_remote: 12, salary: 8 },
  backend_ai: { stack: 28, experience: 20, seniority: 14, architecture: 14, language: 8, location_remote: 10, salary: 6 },
  cloud_platform: { stack: 24, experience: 20, seniority: 14, architecture: 20, language: 6, location_remote: 10, salary: 6 },
  fde_ai: { stack: 26, experience: 18, seniority: 12, architecture: 16, language: 12, location_remote: 10, salary: 6 }
};

// Tecnologias legadas que não devem dirigir a estratégia de carreira 2027/28
const LEGACY_ONLY_RE = /\b(php|wordpress|drupal|joomla|jquery|magento|moodle)\b/i;
const MODERN_TREND_RE = /\b(typescript|react|next\.?js|node\.?js|python|aws|gcp|docker|kubernetes|terraform|llm|rag|agentic|mcp|forward[- ]deployed|fde|applied ai|platform engineer)\b/i;

/**
 * Deriva automaticamente as opções de perfil alvo a partir dos cargos reais do currículo
 * (title + experience[].role) combinados com as tendências de mercado 2027/28.
 */
export function buildDynamicRoleProfiles(resume = {}) {
  const roles = [];
  const seen = new Set();

  const addRole = (id, label, weightKey = "auto_history_trends") => {
    const clean = String(label || "").trim();
    const normKey = clean.toLowerCase();
    if (!clean || seen.has(normKey)) return;
    seen.add(normKey);
    roles.push({ id, label: clean, weightKey });
  };

  addRole("auto_history_trends", "Automático: Meu Histórico + Tendências 2027/28", "auto_history_trends");

  // Cargos reais extraídos do histórico profissional (resume.title e resume.experience)
  if (resume?.title) {
    const primaryTitle = String(resume.title).split("|")[0].trim();
    if (primaryTitle) addRole(`hist:${primaryTitle}`, `Meu Cargo: ${primaryTitle}`, "fullstack");
  }
  for (const exp of resume?.experience || []) {
    if (!exp?.role) continue;
    const role = String(exp.role).trim();
    // Ignora cargos puramente de tecnologias legadas se não houver contexto moderno
    if (LEGACY_ONLY_RE.test(role) && !MODERN_TREND_RE.test(role)) continue;
    const wk = /cloud|devops|sre|platform/i.test(role)
      ? "cloud_platform"
      : /\bai\b|\bia\b|llm|agent|fde/i.test(role)
        ? "fde_ai"
        : /back/i.test(role)
          ? "backend_ai"
          : "fullstack";
    addRole(`hist:${role}`, `Histórico: ${role}`, wk);
  }

  // Trilhas de tendência de mercado 2027/28
  addRole("fde_ai", "Tendência 2027: FDE / Applied AI Engineer", "fde_ai");
  addRole("backend_ai", "Tendência 2027: Backend & AI Agents", "backend_ai");
  addRole("cloud_platform", "Tendência 2027: Cloud & Platform Engineering", "cloud_platform");
  addRole("fullstack", "Tendência 2027: Full Stack (TS / React / Node)", "fullstack");

  return roles;
}

export const DEFAULT_READINESS_WEIGHTS = {
  studyMastery: 25,
  interviewPractice: 25,
  evidenceDepth: 20,
  englishCommunication: 15,
  systemDesign: 15
};

const ACTIVE_APP_STAGES = new Set(["applied", "screening", "tech_interview", "case_study", "final", "offer"]);
const INTERVIEW_APP_STAGES = new Set(["screening", "tech_interview", "case_study", "final", "offer"]);

function clamp(n, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function daysBetween(isoA, isoB = new Date().toISOString()) {
  if (!isoA) return null;
  const a = new Date(isoA).getTime();
  const b = new Date(isoB).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.floor((b - a) / 86400000);
}

// -----------------------------------------------------------------------------
// 1. Explainable Job Matching
// -----------------------------------------------------------------------------
function detectJobSeniority(text) {
  const s = String(text || "").toLowerCase();
  if (/\b(intern|est[áa]gio|trainee)\b/.test(s)) return "intern";
  if (/\b(junior|j[úu]nior|jr\.?|entry[- ]level)\b/.test(s)) return "junior";
  if (/\b(staff|principal|distinguished|architect|head of|director|vp)\b/.test(s)) return "staff";
  if (/\b(senior|s[êe]nior|sr\.?|lead|tech lead)\b/.test(s)) return "senior";
  if (/\b(mid[- ]?level|pleno|pl\.?|ii\b)\b/.test(s)) return "mid";
  return "unspecified";
}

function detectJobLanguage(job) {
  const blob = `${job.title || ""} ${job.description || ""}`;
  if (/\b(fluent english|english required|c1|b2|english-speaking)\b/i.test(blob)) return "en";
  if (/\b(español|spanish)\b/i.test(blob)) return "es";
  const enHits = (blob.match(/\b(experience|requirements|remote|engineer|developer|skills|responsibilities)\b/gi) || []).length;
  const ptHits = (blob.match(/\b(experiência|requisitos|remoto|desenvolvedor|vaga|responsabilidades|conhecimento)\b/gi) || []).length;
  return enHits > ptHits + 1 ? "en" : "pt";
}

function detectLocationCompatibility(job) {
  const loc = `${job.location || ""} ${job.title || ""} ${job.description || ""}`.toLowerCase();
  const usOnly = /\b(us only|united states only|must reside in the us|us work authorization required|citizenship required|no visa sponsorship.*us only)\b/.test(loc);
  const euOnly = /\b(eu only|uk only|must reside in (uk|europe|germany))\b/.test(loc);
  if (usOnly) return { score: 20, note: "Possível restrição para residentes nos EUA (US-only)", flag: "us_only" };
  if (euOnly) return { score: 25, note: "Possível restrição geográfica Europa/UK", flag: "eu_only" };
  if (/\b(latam|latin america|brazil|brasil|south america|worldwide|anywhere|global|remote.*americas)\b/.test(loc)) {
    return { score: 100, note: "Compatível com Brasil / LatAm / Remoto Global", flag: null };
  }
  if (/\b(remote|remoto|home office)\b/.test(loc) || job.remote) {
    return { score: 85, note: "Remoto (confirmar contratação PJ/Contractor Brasil)", flag: null };
  }
  if (/\b(belo horizonte|bh|mg)\b/.test(loc)) {
    return { score: 90, note: "Região de Belo Horizonte / MG", flag: null };
  }
  return { score: 55, note: "Modalidade/localização não confirmada como remota para BR", flag: "location_unclear" };
}

function suggestCvTrack(skillIds, title = "") {
  const t = String(title || "").toLowerCase();
  const hasAi = skillIds.some((s) => ["llm_genai", "rag_vector", "mcp_agents", "fde_ai"].includes(s)) || /\b(ai|llm|fde|forward deployed|agent)\b/.test(t);
  const hasCloud = skillIds.some((s) => ["kubernetes", "terraform", "observability"].includes(s)) || /\b(cloud|platform|devops|sre)\b/.test(t);
  if (hasAi) return { id: "backend_ai", label: "CV 02 — Backend & AI Application" };
  if (hasCloud) return { id: "cloud_platform", label: "CV 03 — Cloud Software Engineer" };
  return { id: "fullstack", label: "CV 01 — Full Stack & Backend" };
}

export function scoreJobExplainable(
  job = {},
  {
    skillMap = {},
    targetRole = "auto_history_trends",
    targetSeniority = "mid",
    weights = null,
    expectedMinSalaryUsd = null,
    allJobs = []
  } = {}
) {
  const resolvedWeightKey = targetRole.startsWith("hist:") ? "auto_history_trends" : targetRole;
  const w = { ...(DEFAULT_MATCH_WEIGHTS[resolvedWeightKey] || DEFAULT_MATCH_WEIGHTS.auto_history_trends), ...(weights || {}) };
  const blob = `${job.title || ""} ${(job.tags || []).join(" ")} ${job.description || ""}`;
  const requiredSkills = extractSkillsFromText(blob);
  const isLegacyOnlyJob = LEGACY_ONLY_RE.test(blob) && !MODERN_TREND_RE.test(blob);

  // 1. Stack score & gap separation
  let stackPoints = 0;
  let expPoints = 0;
  const matchedSkills = [];
  const missingSkills = [];
  const missingExperience = [];
  const missingEvidence = [];

  for (const sid of requiredSkills) {
    const info = skillMap[sid] || { stage: "unknown", stageRank: 0, hasProfessionalExperience: false, hasVerifiedEvidence: false };
    const label = SKILL_BY_ID[sid]?.name || sid;
    if (info.stageRank >= STAGE_RANK.evidenced) {
      stackPoints += 1;
      expPoints += 1;
      matchedSkills.push({ id: sid, name: label, stage: info.stage });
    } else if (info.stageRank >= STAGE_RANK.professional) {
      stackPoints += 0.92;
      expPoints += 0.95;
      matchedSkills.push({ id: sid, name: label, stage: info.stage });
      missingEvidence.push({ id: sid, name: label, reason: "Presente na experiência, mas sem evidência estruturada no Evidence Bank" });
    } else if (info.stageRank >= STAGE_RANK.personal_project) {
      stackPoints += 0.7;
      expPoints += 0.45;
      matchedSkills.push({ id: sid, name: label, stage: info.stage });
      missingExperience.push({ id: sid, name: label, reason: "Demonstrada em projeto pessoal, ainda sem produção profissional" });
    } else if (info.stageRank >= STAGE_RANK.practiced) {
      stackPoints += 0.5;
      expPoints += 0.25;
      missingExperience.push({ id: sid, name: label, reason: "Declarada/praticada em estudo, sem projeto ou experiência profissional" });
    } else if (info.stageRank >= STAGE_RANK.studying) {
      stackPoints += 0.25;
      expPoints += 0.1;
      missingSkills.push({ id: sid, name: label, stage: "studying", reason: "Em estudo no momento (StudyFlow/Learning Hub)" });
    } else {
      missingSkills.push({ id: sid, name: label, stage: "unknown", reason: "Não encontrada no perfil atual" });
    }
  }

  const stackScore = requiredSkills.length ? clamp((stackPoints / requiredSkills.length) * 100) : 65;
  const experienceScore = requiredSkills.length ? clamp((expPoints / requiredSkills.length) * 100) : 65;

  // 2. Seniority score
  const jobSeniority = detectJobSeniority(`${job.title || ""} ${(job.description || "").slice(0, 600)}`);
  const seniorityMatrix = {
    junior: { intern: 75, junior: 100, mid: 80, senior: 45, staff: 20, unspecified: 80 },
    mid: { intern: 45, junior: 80, mid: 100, senior: 82, staff: 40, unspecified: 85 },
    senior: { intern: 25, junior: 55, mid: 85, senior: 100, staff: 75, unspecified: 85 }
  };
  const seniorityScore = (seniorityMatrix[targetSeniority] || seniorityMatrix.mid)[jobSeniority] ?? 80;

  // 3. Architecture & Cloud score
  const archSkills = requiredSkills.filter((sid) =>
    ["cloud_devops", "architecture_quality", "ai_agents"].includes(SKILL_BY_ID[sid]?.category)
  );
  const archCovered = archSkills.filter((sid) => (skillMap[sid]?.stageRank || 0) >= STAGE_RANK.personal_project).length;
  const archScore = archSkills.length ? clamp((archCovered / archSkills.length) * 100) : 75;

  // 4. Language score
  const jobLang = detectJobLanguage(job);
  const engStage = skillMap.english_tech?.stageRank || 0;
  const languageScore =
    jobLang === "pt"
      ? 100
      : engStage >= STAGE_RANK.professional
        ? 95
        : engStage >= STAGE_RANK.practiced
          ? 82
          : 65;

  // 5. Location / Remote score
  const loc = detectLocationCompatibility(job);

  // 6. Salary score (explicitly marked unknown if absent)
  let salaryScore = 75;
  let salaryStatus = "unknown";
  if (job.salary_min_usd && expectedMinSalaryUsd) {
    salaryStatus = "measured";
    salaryScore = job.salary_min_usd >= expectedMinSalaryUsd ? 100 : clamp((job.salary_min_usd / expectedMinSalaryUsd) * 100);
  } else if (job.salary) {
    salaryStatus = "mentioned";
    salaryScore = 85;
  }

  // Weighted total (excluding unknown salary weight by renormalizing active weights)
  const dims = [
    { key: "stack", label: "Stack técnica", score: stackScore, weight: w.stack, status: requiredSkills.length ? "measured" : "limited" },
    { key: "experience", label: "Experiência comprovada", score: experienceScore, weight: w.experience, status: requiredSkills.length ? "measured" : "limited" },
    { key: "seniority", label: "Senioridade / escopo", score: seniorityScore, weight: w.seniority, status: jobSeniority === "unspecified" ? "inferred" : "measured" },
    { key: "architecture", label: "Cloud / Arquitetura / IA", score: archScore, weight: w.architecture, status: archSkills.length ? "measured" : "not_required" },
    { key: "language", label: "Idioma", score: languageScore, weight: w.language, status: "measured" },
    { key: "location_remote", label: "Localização / Remoto", score: loc.score, weight: w.location_remote, status: "measured", note: loc.note },
    { key: "salary", label: "Faixa salarial", score: salaryScore, weight: salaryStatus === "unknown" ? 0 : w.salary, status: salaryStatus }
  ];

  const activeWeightSum = dims.reduce((acc, d) => acc + d.weight, 0) || 1;
  let totalScore = clamp(dims.reduce((acc, d) => acc + d.score * (d.weight / activeWeightSum), 0));
  if (isLegacyOnlyJob) totalScore = clamp(totalScore - 18);

  // Suspicious / reposted / legacy flags
  const flags = [];
  if (isLegacyOnlyJob) flags.push("legacy_stack_only");
  if (loc.flag) flags.push(loc.flag);
  if ((job.description || "").trim().length < 60 && (job.tags || []).length < 2) {
    flags.push("sparse_description");
  }
  if (allJobs.length > 1) {
    const dupCount = allJobs.filter(
      (j) =>
        j !== job &&
        String(j.title || "").toLowerCase() === String(job.title || "").toLowerCase() &&
        String(j.company || "").toLowerCase() === String(job.company || "").toLowerCase()
    ).length;
    if (dupCount > 0) flags.push("possible_repost");
  }

  let recommendation = "save";
  let recommendationLabel = "Salvar para avaliar";
  if (loc.flag === "us_only" || totalScore < 48) {
    recommendation = "skip";
    recommendationLabel = "Pular (baixa aderência ou restrição)";
  } else if (totalScore >= 76 && missingSkills.length <= 2) {
    recommendation = "apply_now";
    recommendationLabel = "Aplicar agora";
  } else if (totalScore >= 60) {
    recommendation = "apply_after_prep";
    recommendationLabel = "Aplicar após ajuste/preparo";
  }

  return {
    jobId: job.id,
    title: job.title || "",
    company: job.company || "",
    totalScore,
    grade: totalScore >= 80 ? "Alta aderência" : totalScore >= 65 ? "Boa aderência" : totalScore >= 50 ? "Aderência moderada" : "Baixa aderência",
    recommendation,
    recommendationLabel,
    suggestedCv: suggestCvTrack(requiredSkills, job.title),
    jobSeniority,
    jobLanguage: jobLang,
    dimensions: dims,
    requiredSkills,
    matchedSkills,
    missingSkills,
    missingExperience,
    missingEvidence,
    flags
  };
}

// -----------------------------------------------------------------------------
// 2. Skill Gap Radar & Market Trends
// -----------------------------------------------------------------------------
export function computeSkillGapRadar({ jobs = [], skillMap = {}, marketSnapshots = [] } = {}) {
  const total = jobs.length || 1;
  const counts = {};
  const sampleJobs = {};

  for (const job of jobs) {
    const ids = extractSkillsFromText(`${job.title || ""} ${(job.tags || []).join(" ")} ${job.description || ""}`);
    for (const sid of ids) {
      counts[sid] = (counts[sid] || 0) + 1;
      if (!sampleJobs[sid]) sampleJobs[sid] = [];
      if (sampleJobs[sid].length < 3) {
        sampleJobs[sid].push(`${job.title || "Vaga"} — ${job.company || "Empresa"}`);
      }
    }
  }

  // Compare with oldest snapshot in last 30 days if available
  const prevSnap = marketSnapshots.length >= 2 ? marketSnapshots[marketSnapshots.length - 2] : null;
  const prevCounts = prevSnap?.skillCounts || {};
  const prevTotal = prevSnap?.totalJobs || 0;

  const items = SKILL_TAXONOMY.map((skill) => {
    const demandCount = counts[skill.id] || 0;
    const demandPct = Math.round((demandCount / total) * 100);
    const prof = skillMap[skill.id] || { stage: "unknown", stageRank: 0, isEducationalOnly: false };

    let gapType = "covered";
    if (prof.stageRank <= STAGE_RANK.studying) gapType = "missing_skill";
    else if (prof.stageRank <= STAGE_RANK.practiced) gapType = "missing_experience";
    else if (prof.stageRank === STAGE_RANK.personal_project || !prof.hasVerifiedEvidence) gapType = "missing_evidence";

    const gapWeight =
      gapType === "missing_skill" ? 1.0 : gapType === "missing_experience" ? 0.75 : gapType === "missing_evidence" ? 0.45 : 0.1;
    const impactScore = Math.round(demandPct * gapWeight * 10) / 10;

    let trendDeltaPct = null;
    if (prevTotal >= 10 && jobs.length >= 10) {
      const prevPct = Math.round(((prevCounts[skill.id] || 0) / prevTotal) * 100);
      trendDeltaPct = demandPct - prevPct;
    }

    return {
      id: skill.id,
      name: skill.name,
      category: skill.category,
      demandCount,
      demandPct,
      stage: prof.stage,
      stageRank: prof.stageRank,
      isEducationalOnly: Boolean(prof.isEducationalOnly),
      gapType,
      impactScore,
      trendDeltaPct,
      sampleJobs: sampleJobs[skill.id] || []
    };
  })
    .filter((i) => i.demandCount > 0)
    .sort((a, b) => b.impactScore - a.impactScore || b.demandCount - a.demandCount);

  return {
    sampleSize: jobs.length,
    sampleReliability: jobs.length >= 25 ? "measured" : jobs.length > 0 ? "small_sample" : "empty",
    topGaps: items.filter((i) => i.gapType !== "covered").slice(0, 12),
    missingSkills: items.filter((i) => i.gapType === "missing_skill").slice(0, 8),
    missingExperience: items.filter((i) => i.gapType === "missing_experience").slice(0, 8),
    missingEvidence: items.filter((i) => i.gapType === "missing_evidence").slice(0, 8),
    risingSkills: items.filter((i) => i.trendDeltaPct !== null && i.trendDeltaPct >= 3).sort((a, b) => b.trendDeltaPct - a.trendDeltaPct).slice(0, 6),
    allDemanded: items
  };
}

// -----------------------------------------------------------------------------
// 3. Explainable Readiness Model (Replaces Opaque 50/50)
// -----------------------------------------------------------------------------
export function computeExplainableReadiness({
  studyProgress = null,
  interviewPractice = null,
  evidenceBank = [],
  skillGap = null,
  weights = DEFAULT_READINESS_WEIGHTS
} = {}) {
  const studyMastery = clamp(studyProgress?.study_readiness_pct ?? 0);
  const systemDesign = clamp(studyProgress?.system_design_pct ?? 0);
  const practiceScore = clamp(interviewPractice?.practiceReadinessPct ?? 0);
  const englishComm = clamp(interviewPractice?.englishScore ?? (interviewPractice?.sessionsCount ? interviewPractice.avgScore || 0 : 0));

  const verifiedCount = (evidenceBank || []).filter((e) => e && (e.verified || (e.metrics && e.metrics.trim()))).length;
  const targetEvidence = 6;
  const evidenceDepth = clamp((verifiedCount / targetEvidence) * 100);

  const dims = [
    {
      key: "studyMastery",
      label: "Domínio de Estudos (StudyFlow)",
      score: studyMastery,
      weight: weights.studyMastery ?? 25,
      source: "StudyFlow",
      note: studyProgress ? "Sincronizado via ponte Firebase" : "Sem snapshot do StudyFlow ainda"
    },
    {
      key: "interviewPractice",
      label: "Prática de Entrevista (Áudio)",
      score: practiceScore,
      weight: weights.interviewPractice ?? 25,
      source: "Career Studio",
      note: `${interviewPractice?.sessionsCount || 0} sessão(ões) gravadas`
    },
    {
      key: "evidenceDepth",
      label: "Evidências Verificadas (STAR/Métricas)",
      score: evidenceDepth,
      weight: weights.evidenceDepth ?? 20,
      source: "Career Evidence Bank",
      note: `${verifiedCount} de ${targetEvidence} evidências-alvo com métricas`
    },
    {
      key: "englishCommunication",
      label: "Comunicação Técnica em Inglês",
      score: englishComm,
      weight: weights.englishCommunication ?? 15,
      source: "Simulador EN",
      note: interviewPractice?.englishScore ? `Média em respostas EN: ${interviewPractice.englishScore}%` : "Nenhuma prática em inglês registrada"
    },
    {
      key: "systemDesign",
      label: "System Design & Arquitetura",
      score: systemDesign,
      weight: weights.systemDesign ?? 15,
      source: "StudyFlow Roadmap",
      note: `${systemDesign}% dos módulos de System Design`
    }
  ];

  const totalW = dims.reduce((s, d) => s + d.weight, 0) || 1;
  const overall = clamp(dims.reduce((s, d) => s + d.score * (d.weight / totalW), 0));
  const weakest = [...dims].sort((a, b) => a.score - b.score)[0];

  return {
    overall,
    dimensions: dims,
    weakestDimension: weakest,
    explanation: `Prontidão ponderada: ${dims.map((d) => `${d.label.split(" (")[0]} ${d.score}% (${d.weight}%)`).join(" · ")}.`
  };
}

// -----------------------------------------------------------------------------
// 4. Conversion Analytics & Resume Experiment Lab
// -----------------------------------------------------------------------------
export function computeConversionAnalytics(applications = [], nowIso = new Date().toISOString()) {
  const list = Array.isArray(applications) ? applications : [];
  const total = list.length;
  const active = list.filter((a) => ACTIVE_APP_STAGES.has(a.stage || "applied"));
  const reachedInterview = list.filter((a) => INTERVIEW_APP_STAGES.has(a.stage));
  const offers = list.filter((a) => a.stage === "offer");
  const rejected = list.filter((a) => a.stage === "rejected" || a.stage === "ghosted");

  const stalled = active.filter((a) => {
    const d = daysBetween(a.last_update_at || a.applied_at, nowIso);
    return d !== null && d >= 7;
  });

  const overdueFollowups = active.filter((a) => {
    if (a.next_at) {
      const d = daysBetween(a.next_at, nowIso);
      return d !== null && d > 0;
    }
    const since = daysBetween(a.last_update_at || a.applied_at, nowIso);
    return (a.stage === "applied" || a.stage === "screening") && since !== null && since >= 5;
  });

  const groupMetrics = (keyFn, fallbackLabel) => {
    const buckets = {};
    for (const app of list) {
      const k = String(keyFn(app) || fallbackLabel).trim() || fallbackLabel;
      if (!buckets[k]) buckets[k] = { key: k, total: 0, interviews: 0, offers: 0, rejected: 0 };
      buckets[k].total += 1;
      if (INTERVIEW_APP_STAGES.has(app.stage)) buckets[k].interviews += 1;
      if (app.stage === "offer") buckets[k].offers += 1;
      if (app.stage === "rejected" || app.stage === "ghosted") buckets[k].rejected += 1;
    }
    return Object.values(buckets)
      .map((b) => ({
        ...b,
        interviewRatePct: b.total ? Math.round((b.interviews / b.total) * 100) : 0,
        reliability: b.total >= 5 ? "measured" : "small_sample"
      }))
      .sort((a, b) => b.total - a.total);
  };

  return {
    total,
    activeCount: active.length,
    interviewCount: reachedInterview.length,
    offerCount: offers.length,
    rejectedCount: rejected.length,
    interviewRatePct: total ? Math.round((reachedInterview.length / total) * 100) : 0,
    sampleReliability: total >= 10 ? "measured" : total > 0 ? "small_sample" : "empty",
    stalledApplications: stalled,
    overdueFollowups,
    byCvVersion: groupMetrics((a) => a.cv_version, "Não informada"),
    byChannel: groupMetrics((a) => a.source, "Não informado"),
    byReferral: groupMetrics((a) => (a.referral || /indica[çc][ãa]o|referral/i.test(a.source || "") ? "Indicação / Referral" : "Candidatura Direta"), "Candidatura Direta")
  };
}

// -----------------------------------------------------------------------------
// 5. Job Search Health Score
// -----------------------------------------------------------------------------
export function computeJobSearchHealth({
  scoredJobs = [],
  analytics = null,
  readiness = null,
  evidenceBank = [],
  networking = []
} = {}) {
  const highFitJobs = scoredJobs.filter((j) => j.totalScore >= 75).length;
  const activeApps = analytics?.activeCount || 0;
  const stalledCount = analytics?.stalledApplications?.length || 0;

  const pipelineMomentum = clamp(
    Math.min(100, activeApps * 12) - stalledCount * 10 + (analytics?.interviewCount || 0) * 15
  );
  const targetingQuality = highFitJobs > 0 ? clamp(55 + Math.min(45, highFitJobs * 4)) : 35;
  const evidenceStrength = clamp(((evidenceBank || []).length / 6) * 100);
  const interviewReadiness = readiness?.overall ?? 0;
  const activeContacts = (networking || []).filter((c) => c && c.status !== "archived").length;
  const networkingConsistency = clamp((activeContacts / 8) * 100);

  const dimensions = [
    { key: "pipelineMomentum", label: "Ritmo do Pipeline", score: pipelineMomentum },
    { key: "targetingQuality", label: "Qualidade do Alvo (Match)", score: targetingQuality },
    { key: "evidenceStrength", label: "Força das Evidências", score: evidenceStrength },
    { key: "interviewReadiness", label: "Prontidão de Entrevista", score: interviewReadiness },
    { key: "networkingConsistency", label: "Consistência de Networking", score: networkingConsistency }
  ];

  const overall = clamp(dimensions.reduce((s, d) => s + d.score, 0) / dimensions.length);
  const bottleneck = [...dimensions].sort((a, b) => a.score - b.score)[0];

  const bottleneckAdvice = {
    pipelineMomentum: "Aumente candidaturas qualificadas (>75% match) e faça follow-up nas candidaturas paradas há 7+ dias.",
    targetingQuality: "Atualize a coleta de vagas ou refine os pesos do perfil alvo para encontrar oportunidades mais aderentes.",
    evidenceStrength: "Cadastre 3–6 evidências verificadas com métricas no Career Evidence Bank para fortalecer currículo e entrevistas.",
    interviewReadiness: "Complete revisões no StudyFlow e grave 2 respostas técnicas/EN no Simulador de Áudio.",
    networkingConsistency: "Registre recrutadores/contatos-chave e agende follow-ups semanais humanos."
  };

  return {
    overall,
    status: overall >= 75 ? "Saudável" : overall >= 50 ? "Em evolução" : "Atenção necessária",
    dimensions,
    bottleneck,
    recommendation: bottleneckAdvice[bottleneck.key] || ""
  };
}

// -----------------------------------------------------------------------------
// 6. Career Action Engine (Today's 3-5 Actions + Backlog)
// -----------------------------------------------------------------------------
export function generateCareerActions({
  scoredJobs = [],
  analytics = null,
  interviews = [],
  skillGap = null,
  evidenceBank = [],
  networking = [],
  readiness = null,
  completedIds = [],
  dismissedIds = [],
  snoozedUntilMap = {},
  nowIso = new Date().toISOString()
} = {}) {
  const actions = [];
  const nowMs = new Date(nowIso).getTime();
  const doneSet = new Set(completedIds);
  const dismissedSet = new Set(dismissedIds);

  const isSuppressed = (id) => {
    if (doneSet.has(id) || dismissedSet.has(id)) return true;
    const snoozeIso = snoozedUntilMap[id];
    if (snoozeIso && new Date(snoozeIso).getTime() > nowMs) return true;
    return false;
  };

  // A. Upcoming interviews within 7 days (highest urgency)
  for (const iv of interviews || []) {
    const d = daysBetween(nowIso, `${iv.date}T12:00:00Z`);
    if (d !== null && d >= 0 && d <= 7) {
      actions.push({
        id: `act-interview-${iv.id}`,
        title: `Preparar entrevista: ${iv.role} @ ${iv.company} (${d === 0 ? "hoje" : `em ${d}d`})`,
        reason: `Revise o checklist pré-entrevista, história STAR e grave 1 resposta em ${(iv.language || "en").toUpperCase()}.`,
        category: "interview",
        priority: "critical",
        impactScore: 98 - d * 3,
        ctaTab: "tab-interviews",
        sendToStudyFlowPayload: {
          id: `obj-iv-${iv.id}`,
          title: `Preparo entrevista: ${iv.role} @ ${iv.company}`,
          skillIds: extractSkillsFromText(`${iv.role} ${(iv.topics || []).join(" ")}`),
          sourceType: "interview_prep",
          priority: "critical",
          targetDate: iv.date,
          relatedCompany: iv.company,
          relatedRole: iv.role
        }
      });
    }
  }

  // B. Overdue follow-ups
  for (const app of (analytics?.overdueFollowups || []).slice(0, 2)) {
    const days = daysBetween(app.last_update_at || app.applied_at, nowIso) || 5;
    actions.push({
      id: `act-followup-${app.id}`,
      title: `Fazer follow-up: ${app.title} @ ${app.company}`,
      reason: `${days} dias sem retorno na etapa "${app.stage}". Envie mensagem curta e objetiva para o recrutador.`,
      category: "followup",
      priority: "high",
      impactScore: 86,
      ctaTab: "tab-applications"
    });
  }

  // C. Top high-fit jobs ready to apply
  const readyJobs = scoredJobs.filter((j) => j.recommendation === "apply_now").slice(0, 2);
  for (const job of readyJobs) {
    actions.push({
      id: `act-apply-${job.jobId}`,
      title: `Aplicar para ${job.title} @ ${job.company} (${job.totalScore}/100)`,
      reason: `Alta aderência. Use ${job.suggestedCv.label} e verifique os ${job.missingEvidence.length} pontos de evidência.`,
      category: "apply",
      priority: "high",
      impactScore: 82 + Math.round((job.totalScore - 75) / 3),
      ctaTab: "tab-jobs",
      jobId: job.jobId
    });
  }

  // D. Top Market Skill Gap -> StudyFlow Learning Objective
  const topGap = skillGap?.missingSkills?.[0] || skillGap?.missingExperience?.[0];
  if (topGap) {
    actions.push({
      id: `act-study-gap-${topGap.id}`,
      title: `Fechar lacuna prioritária: ${topGap.name} (${topGap.demandCount} vagas)`,
      reason: `Aparece em ${topGap.demandPct}% das vagas coletadas e está no estágio "${topGap.stage}". Envie como objetivo para o StudyFlow.`,
      category: "study",
      priority: "high",
      impactScore: 80,
      ctaTab: "tab-dashboard",
      sendToStudyFlowPayload: {
        id: `obj-gap-${topGap.id}`,
        title: `Dominar ${topGap.name} (gap em ${topGap.demandCount} vagas)`,
        skillIds: [topGap.id],
        sourceType: "skill_gap",
        priority: "high",
        notes: `Vagas exemplo: ${(topGap.sampleJobs || []).join(" | ")}`
      }
    });
  }

  // E. Evidence Bank gap
  if ((evidenceBank || []).length < 4) {
    actions.push({
      id: "act-add-evidence",
      title: "Documentar 1 evidência real com métrica no Career Evidence Bank",
      reason: `Você tem ${(evidenceBank || []).length} evidência(s) cadastrada(s). Evidências estruturadas melhoram bullets de CV e respostas STAR.`,
      category: "evidence",
      priority: "medium",
      impactScore: 76,
      ctaTab: "tab-evidence"
    });
  }

  // F. English / Interview Audio Practice
  if ((readiness?.dimensions?.find((d) => d.key === "englishCommunication")?.score ?? 0) < 70) {
    actions.push({
      id: "act-practice-en-audio",
      title: "Treinar 1 resposta técnica em inglês no Simulador de Áudio",
      reason: "A dimensão de comunicação técnica em inglês está abaixo de 70% na Prontidão Explicável.",
      category: "interview",
      priority: "medium",
      impactScore: 74,
      ctaTab: "tab-interviews"
    });
  }

  // G. Networking follow-up
  const pendingContact = (networking || []).find((c) => {
    if (!c || c.status === "archived") return false;
    const d = daysBetween(c.lastContactAt || c.createdAt, nowIso);
    return d === null || d >= 7;
  });
  if (pendingContact) {
    actions.push({
      id: `act-network-${pendingContact.id || pendingContact.name}`,
      title: `Retomar contato com ${pendingContact.name} (${pendingContact.company || pendingContact.role || "Rede"})`,
      reason: "Networking ativo aumenta taxa de entrevistas via indicação. Rascunhe um follow-up curto.",
      category: "networking",
      priority: "medium",
      impactScore: 70,
      ctaTab: "tab-network"
    });
  }

  const activeActions = actions
    .filter((a) => !isSuppressed(a.id))
    .sort((a, b) => b.impactScore - a.impactScore);

  return {
    todayActions: activeActions.slice(0, 5),
    backlog: activeActions.slice(5),
    totalGenerated: actions.length
  };
}

// -----------------------------------------------------------------------------
// 7. Weekly Career Review
// -----------------------------------------------------------------------------
export function buildWeeklyCareerReview({
  applications = [],
  interviews = [],
  practiceSessions = [],
  evidenceBank = [],
  studyProgress = null,
  skillGap = null,
  nowIso = new Date().toISOString()
} = {}) {
  const within7d = (iso) => {
    const d = daysBetween(iso, nowIso);
    return d !== null && d >= 0 && d <= 7;
  };

  const appsThisWeek = (applications || []).filter((a) => within7d(a.applied_at)).length;
  const interviewsThisWeek = (interviews || []).filter((i) => within7d(`${i.date}T12:00:00Z`)).length;
  const practicesThisWeek = (practiceSessions || []).filter((p) => within7d(p.at)).length;
  const evidenceThisWeek = (evidenceBank || []).filter((e) => within7d(e.createdAt || e.updatedAt)).length;

  const nextPriorities = [];
  if (appsThisWeek < 3) nextPriorities.push("Aplicar para pelo menos 3 vagas com match > 75% usando o CV da trilha correspondente.");
  if (practicesThisWeek < 2) nextPriorities.push("Gravar 2 simulações de entrevista com áudio (1 System Design + 1 comportamental EN).");
  if (skillGap?.missingSkills?.[0]) nextPriorities.push(`Avançar no StudyFlow o objetivo de ${skillGap.missingSkills[0].name}.`);
  if (evidenceThisWeek === 0 && (evidenceBank || []).length < 6) nextPriorities.push("Adicionar 1 novo case verificado ao Career Evidence Bank.");

  return {
    periodDays: 7,
    metrics: {
      appsThisWeek,
      interviewsThisWeek,
      practicesThisWeek,
      evidenceThisWeek,
      studyReadinessPct: studyProgress?.study_readiness_pct ?? 0
    },
    nextPriorities: nextPriorities.slice(0, 3)
  };
}

// -----------------------------------------------------------------------------
// 8. Salary Intelligence Comparator (Transparent Assumptions)
// -----------------------------------------------------------------------------
export function compareCompensation({
  amount = 0,
  currency = "USD",
  regime = "contractor_intl",
  usdToBrl = 5.7,
  eurToBrl = 6.1,
  assumptions = {}
} = {}) {
  const val = Number(amount) || 0;
  const fx = currency === "USD" ? usdToBrl : currency === "EUR" ? eurToBrl : 1;
  const grossMonthlyBrl = val * fx;

  const cfg = {
    cltEffectiveTaxRate: assumptions.cltEffectiveTaxRate ?? 0.24, // INSS + IRRF médio
    cltBenefitsFactor: assumptions.cltBenefitsFactor ?? 1.19, // 13º + 1/3 férias + FGTS anualizado
    pjTaxRate: assumptions.pjTaxRate ?? 0.08, // Simples Nacional Fator R (~6-10%)
    intlFxSpreadAndTax: assumptions.intlFxSpreadAndTax ?? 0.075, // câmbio/spread + Simples exportação (~3-6% + 1.5%)
    pjAccountingBrl: assumptions.pjAccountingBrl ?? 350
  };

  let netMonthlyBrl = grossMonthlyBrl;
  let effectiveTaxPct = 0;
  let notes = [];

  if (regime === "clt") {
    netMonthlyBrl = grossMonthlyBrl * (1 - cfg.cltEffectiveTaxRate);
    const totalCompMonthlyBrl = netMonthlyBrl * cfg.cltBenefitsFactor;
    effectiveTaxPct = Math.round(cfg.cltEffectiveTaxRate * 100);
    notes = [
      `Estimativa de descontos CLT (INSS+IRRF): ~${effectiveTaxPct}%`,
      `Compensação anualizada incluindo 13º, 1/3 férias e FGTS (~+19%): R$ ${Math.round(totalCompMonthlyBrl).toLocaleString("pt-BR")}/mês`
    ];
    return {
      grossMonthlyBrl: Math.round(grossMonthlyBrl),
      netMonthlyBrl: Math.round(netMonthlyBrl),
      annualizedMonthlyEquivalentBrl: Math.round(totalCompMonthlyBrl),
      netMonthlyUsd: Math.round(netMonthlyBrl / usdToBrl),
      effectiveTaxPct,
      assumptions: cfg,
      notes
    };
  }

  if (regime === "pj_br") {
    netMonthlyBrl = Math.max(0, grossMonthlyBrl * (1 - cfg.pjTaxRate) - cfg.pjAccountingBrl);
    effectiveTaxPct = Math.round(cfg.pjTaxRate * 100);
    notes = [
      `Simples Nacional (Fator R estimado ${effectiveTaxPct}%) + contabilidade R$ ${cfg.pjAccountingBrl}/mês`,
      "Sem 13º/FGTS automático — considere reservar 15% para férias e reserva."
    ];
  } else {
    netMonthlyBrl = Math.max(0, grossMonthlyBrl * (1 - cfg.intlFxSpreadAndTax) - cfg.pjAccountingBrl);
    effectiveTaxPct = Math.round(cfg.intlFxSpreadAndTax * 100);
    notes = [
      `Exportação de serviços (Simples + spread cambial estimado ${effectiveTaxPct}%) + contabilidade R$ ${cfg.pjAccountingBrl}/mês`,
      `Câmbio base usado: 1 ${currency} = R$ ${fx.toFixed(2)}`
    ];
  }

  return {
    grossMonthlyBrl: Math.round(grossMonthlyBrl),
    netMonthlyBrl: Math.round(netMonthlyBrl),
    annualizedMonthlyEquivalentBrl: Math.round(netMonthlyBrl),
    netMonthlyUsd: Math.round(netMonthlyBrl / usdToBrl),
    effectiveTaxPct,
    assumptions: cfg,
    notes
  };
}

// -----------------------------------------------------------------------------
// 9. Portfolio Gap Engine
// -----------------------------------------------------------------------------
export function scorePortfolioOpportunities({ projectIdeas = [], skillGap = null, evidenceBank = [] } = {}) {
  const gapById = Object.fromEntries((skillGap?.allDemanded || []).map((g) => [g.id, g]));
  const evidencedSkills = new Set(
    (evidenceBank || []).flatMap((e) => extractSkillsFromText(`${e.title || ""} ${(e.technologies || []).join(" ")} ${(e.skills || []).join(" ")}`))
  );

  return (projectIdeas || [])
    .map((idea) => {
      const skills = extractSkillsFromText(`${idea.title || ""} ${idea.summary || ""} ${(idea.stack || []).join(" ")} ${(idea.solves_gaps || []).join(" ")}`);
      const demandScore = skills.length
        ? clamp(skills.reduce((s, sid) => s + (gapById[sid]?.demandPct || 10), 0) / skills.length * 2.2)
        : 45;
      const uncoveredCount = skills.filter((sid) => !evidencedSkills.has(sid)).length;
      const gapClosureScore = skills.length ? clamp((uncoveredCount / skills.length) * 100) : 50;
      const diffScore = /fde|rag|agent|mcp|eval|observab|terraform|k8s/i.test(`${idea.title} ${(idea.stack || []).join(" ")}`) ? 90 : 70;
      const effortHours = Number(idea.estimated_hours || 20);
      const feasibilityScore = effortHours <= 16 ? 92 : effortHours <= 30 ? 78 : 60;

      const totalScore = clamp(demandScore * 0.35 + gapClosureScore * 0.3 + diffScore * 0.2 + feasibilityScore * 0.15);
      return {
        ...idea,
        skillIds: skills,
        portfolioScore: totalScore,
        breakdown: { demandScore, gapClosureScore, diffScore, feasibilityScore },
        studyFlowPrereqPayload: {
          id: `obj-proj-${(idea.id || idea.title || "proj").toString().toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 32)}`,
          title: `Pré-requisitos do projeto: ${idea.title}`,
          skillIds: skills.slice(0, 5),
          sourceType: "portfolio_prereq",
          priority: totalScore >= 75 ? "high" : "medium",
          notes: `Foco em fechar lacunas de evidência: ${skills.map((s) => SKILL_BY_ID[s]?.name || s).join(", ")}`
        }
      };
    })
    .sort((a, b) => b.portfolioScore - a.portfolioScore);
}
