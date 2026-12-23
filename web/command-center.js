// =============================================================================
// Career Studio — Command Center (Career Intelligence Dashboard)
// Native ES Module: imports isomorphic engines from ./engine/
// =============================================================================
import { SKILL_STAGES, classifyProfileSkills } from "./engine/skill-taxonomy.mjs";
import {
  buildDynamicRoleProfiles,
  buildWeeklyCareerReview,
  computeConversionAnalytics,
  computeExplainableReadiness,
  computeJobSearchHealth,
  computeSkillGapRadar,
  generateCareerActions,
  scoreJobExplainable
} from "./engine/career-intelligence.mjs";

const ACTIONS_STATE_KEY = "cs_career_actions_state_v1";
const SNAPSHOTS_KEY = "cs_market_snapshots_v1";
const PROFILE_PREFS_KEY = "cs_match_profile_prefs_v1";
const EVIDENCE_KEY = "cs_evidence_bank_v1";
const INTERVIEWS_KEY = "cs_scheduled_interviews_v1";
const PRACTICE_KEY = "cs_interview_practice_v1";
const BRIDGE_CACHE_KEY = "cs_bridge_snapshot_v1";
const RECRUITERS_KEY = "cs_recruiters_v1";

const STAGE_LABEL = Object.fromEntries(SKILL_STAGES.map((s) => [s.id, s.labelPt]));

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

let cachedBridge = loadJson(BRIDGE_CACHE_KEY, null);
let selectedJobDetailId = null;

function getPrefs() {
  return {
    targetRole: "auto_history_trends",
    targetSeniority: "mid",
    expectedMinSalaryUsd: 4000,
    ...loadJson(PROFILE_PREFS_KEY, {})
  };
}

function getActionsState() {
  return {
    completedIds: [],
    dismissedIds: [],
    snoozedUntilMap: {},
    ...loadJson(ACTIONS_STATE_KEY, {})
  };
}

function recordMarketSnapshotIfNeeded(jobs = []) {
  if (!jobs.length) return loadJson(SNAPSHOTS_KEY, []);
  const snaps = loadJson(SNAPSHOTS_KEY, []);
  const today = new Date().toISOString().slice(0, 10);
  if (snaps.length && snaps[snaps.length - 1].date === today) return snaps;
  const skillCounts = {};
  const radar = computeSkillGapRadar({ jobs, skillMap: {} });
  for (const item of radar.allDemanded) {
    skillCounts[item.id] = item.demandCount;
  }
  const next = [...snaps, { date: today, totalJobs: jobs.length, skillCounts }].slice(-18);
  saveJson(SNAPSHOTS_KEY, next);
  return next;
}

async function sendObjectiveToStudyFlow(payload) {
  if (!payload) return;
  try {
    if (window.cloud?.upsertLearningObjective) {
      const saved = await window.cloud.upsertLearningObjective(payload);
      window.careerStudio?.notify?.(`Objetivo enviado ao StudyFlow: "${saved.title}"`, "success");
      const fresh = await window.cloud.loadBridge();
      if (fresh) {
        cachedBridge = fresh;
        saveJson(BRIDGE_CACHE_KEY, fresh);
      }
      renderCommandCenter();
    } else {
      window.careerStudio?.notify?.("Ponte Firebase indisponível offline. Conecte-se para sincronizar com o StudyFlow.", "info");
    }
  } catch (err) {
    window.careerStudio?.notify?.(`Erro ao enviar objetivo ao StudyFlow: ${err.message}`, "error");
  }
}

function buildFollowupDraft(app) {
  const contact = app.contact || "time de recrutamento";
  return `Olá ${contact}, tudo bem? Passando para acompanhar minha candidatura para a vaga de ${app.title} na ${app.company}. Continuo muito interessada na oportunidade e à disposição caso precisem de alguma informação adicional ou conversa técnica. Obrigada!`;
}

export function renderCommandCenter() {
  const root = document.getElementById("commandCenterRoot");
  if (!root) return;

  const cs = window.careerStudio || {};
  const resume = cs.getResume?.() || loadJson("base_resume", {});
  const jobs = cs.getJobs?.() || [];
  const applications = cs.getApplications?.() || [];
  const evidenceBank = loadJson(EVIDENCE_KEY, []);
  const interviews = loadJson(INTERVIEWS_KEY, []);
  const practice = loadJson(PRACTICE_KEY, { sessions: [] });
  const networking = loadJson(RECRUITERS_KEY, []);
  const learningRecords = loadJson("cs_learning_records_v1", []);
  const prefs = getPrefs();
  const actionsState = getActionsState();
  const snapshots = recordMarketSnapshotIfNeeded(jobs);

  const studyProgress = cachedBridge?.studyProgress || null;
  const interviewPractice = cachedBridge?.interviewPractice || {
    sessionsCount: (practice.sessions || []).length,
    avgScore: (practice.sessions || []).length
      ? Math.round((practice.sessions || []).reduce((s, x) => s + (x.score || 0), 0) / practice.sessions.length)
      : 0,
    englishScore: (() => {
      const en = (practice.sessions || []).filter((s) => String(s.lang || "").startsWith("en"));
      return en.length ? Math.round(en.reduce((s, x) => s + (x.score || 0), 0) / en.length) : 0;
    })(),
    practiceReadinessPct: (practice.sessions || []).length
      ? Math.min(100, Math.round((practice.sessions || []).reduce((s, x) => s + (x.score || 0), 0) / practice.sessions.length))
      : 0
  };

  const careerProfile = window.careerProfile || null;
  const enrichedResume = careerProfile
    ? {
      ...resume,
      skills: [
        ...(Array.isArray(resume?.skills) ? resume.skills : []),
        ...(Array.isArray(careerProfile.skills) && careerProfile.skills.length
          ? [{ group: "Perfil de Carreira", items: [careerProfile.skills.join(", ")] }]
          : []),
      ],
      education: [
        ...(Array.isArray(resume?.education) ? resume.education : []),
        ...(careerProfile.education ? [{ degree: careerProfile.education, institution: "", date: "" }] : []),
      ],
    }
    : resume;
  const skillMap = classifyProfileSkills({ resume: enrichedResume, evidenceBank, learningRecords, studyProgress });
  const scoredJobs = jobs
    .map((job) => ({
      job,
      ...scoreJobExplainable(job, {
        skillMap,
        targetRole: "auto_history_trends",
        targetSeniority: prefs.targetSeniority || "mid",
        expectedMinSalaryUsd: prefs.expectedMinSalaryUsd,
        allJobs: jobs
      })
    }))
    .sort((a, b) => b.totalScore - a.totalScore);
  const compatibleJobs = scoredJobs.filter((j) => j.totalScore >= 55);
  const displayJobs = compatibleJobs.length ? compatibleJobs : scoredJobs;

  const skillGap = computeSkillGapRadar({ jobs, skillMap, marketSnapshots: snapshots });
  const analytics = computeConversionAnalytics(applications);
  const readiness = computeExplainableReadiness({ studyProgress, interviewPractice, evidenceBank, skillGap });
  const health = computeJobSearchHealth({ scoredJobs, analytics, readiness, evidenceBank, networking });
  const actionPlan = generateCareerActions({
    scoredJobs,
    analytics,
    interviews,
    skillGap,
    evidenceBank,
    networking,
    readiness,
    ...actionsState
  });
  const weekly = buildWeeklyCareerReview({
    applications,
    interviews,
    practiceSessions: practice.sessions || [],
    evidenceBank,
    studyProgress,
    skillGap
  });

  const highFitJobs = scoredJobs.filter((j) => j.totalScore >= 75);
  const upcomingInterviews = interviews.filter((iv) => {
    const d = Math.ceil((new Date(`${iv.date}T12:00:00Z`).getTime() - Date.now()) / 86400000);
    return d >= 0 && d <= 14;
  });

  const selectedJob = scoredJobs.find((j) => String(j.jobId) === String(selectedJobDetailId)) || scoredJobs[0] || null;
  const objectives = cachedBridge?.learningObjectives || [];
  const objectiveUpdates = cachedBridge?.objectiveUpdates || {};
  const bridgeEvents = (cachedBridge?.events || []).slice(0, 8);

  const navBadge = document.getElementById("dashboardNavCount");
  if (navBadge) navBadge.textContent = actionPlan.todayActions.length ? String(actionPlan.todayActions.length) : "";

  root.innerHTML = `
    <!-- KPI Strip -->
    <div class="ci-kpi-grid">
      <div class="card ci-kpi">
        <span class="ci-kpi-label">Vagas Alta Aderência (≥75)</span>
        <strong class="ci-kpi-val">${highFitJobs.length}</strong>
        <span class="ci-kpi-sub">de ${jobs.length} coletadas · perfil ${esc(prefs.targetRole)}</span>
      </div>
      <div class="card ci-kpi">
        <span class="ci-kpi-label">Candidaturas Ativas</span>
        <strong class="ci-kpi-val">${analytics.activeCount}</strong>
        <span class="ci-kpi-sub">${analytics.overdueFollowups.length} follow-up(s) pendente(s) · ${analytics.interviewRatePct}% entrevistas</span>
      </div>
      <div class="card ci-kpi">
        <span class="ci-kpi-label">Entrevistas (14 dias)</span>
        <strong class="ci-kpi-val">${upcomingInterviews.length}</strong>
        <span class="ci-kpi-sub">Prontidão explicável: ${readiness.overall}%</span>
      </div>
      <div class="card ci-kpi">
        <span class="ci-kpi-label">Gaps Prioritários</span>
        <strong class="ci-kpi-val">${skillGap.missingSkills.length}</strong>
        <span class="ci-kpi-sub">${skillGap.missingExperience.length} só estudo/proj · ${evidenceBank.length} evidências</span>
      </div>
      <div class="card ci-kpi">
        <span class="ci-kpi-label">Saúde da Busca</span>
        <strong class="ci-kpi-val">${health.overall}/100</strong>
        <span class="ci-kpi-sub">${esc(health.status)} · gargalo: ${esc(health.bottleneck.label)}</span>
      </div>
    </div>

    <!-- Row 1: Today's Career Actions + Job Search Health & Weekly Review -->
    <div class="ci-grid-2">
      <section class="card ci-section">
        <div class="ci-section-head">
          <div>
            <h2 class="card-title">Today's Career Actions (Top ${actionPlan.todayActions.length})</h2>
            <p class="card-sub">Lista priorizada automaticamente a partir de vagas, candidaturas, entrevistas, lacunas e StudyFlow.</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" id="btnResetActions">Restaurar concluídas</button>
        </div>
        <div class="ci-action-list">
          ${actionPlan.todayActions.length ? actionPlan.todayActions.map((act) => `
            <div class="ci-action-item priority-${esc(act.priority)}">
              <div class="ci-action-body">
                <div class="ci-action-top">
                  <span class="meta-chip">${esc(act.category)}</span>
                  <span class="ci-score-pill">Impacto ${act.impactScore}</span>
                </div>
                <strong>${esc(act.title)}</strong>
                <p class="muted">${esc(act.reason)}</p>
              </div>
              <div class="ci-action-btns">
                ${act.ctaTab && act.ctaTab !== "tab-dashboard" ? `<button type="button" class="btn btn-primary btn-sm" data-open-tab="${esc(act.ctaTab)}">Abrir</button>` : ""}
                ${act.sendToStudyFlowPayload ? `<button type="button" class="btn btn-secondary btn-sm" data-send-sf="${esc(act.id)}">Enviar ao StudyFlow</button>` : ""}
                <button type="button" class="btn btn-ghost btn-sm" data-act-done="${esc(act.id)}" title="Marcar concluída">✓</button>
                <button type="button" class="btn btn-ghost btn-sm" data-act-snooze="${esc(act.id)}" title="Adiar 2 dias">2d</button>
                <button type="button" class="btn btn-ghost btn-sm" data-act-dismiss="${esc(act.id)}" title="Dispensar">×</button>
              </div>
            </div>
          `).join("") : `<div class="empty-state"><p>Todas as ações prioritárias de hoje foram concluídas ou adiadas.</p></div>`}
        </div>
        ${actionPlan.backlog.length ? `
          <details class="ci-details">
            <summary>Backlog (${actionPlan.backlog.length} ações secundárias)</summary>
            <ul class="ci-mini-list">
              ${actionPlan.backlog.map((b) => `<li><strong>${esc(b.title)}</strong> — <span class="muted">${esc(b.reason)}</span></li>`).join("")}
            </ul>
          </details>
        ` : ""}
      </section>

      <section class="card ci-section">
        <div class="ci-section-head">
          <div>
            <h2 class="card-title">Saúde da Busca &amp; Revisão Semanal</h2>
            <p class="card-sub">Diagnóstico de gargalo + resumo dos últimos 7 dias.</p>
          </div>
        </div>
        <div class="ci-bars">
          ${health.dimensions.map((d) => `
            <div class="ci-bar-row">
              <div class="ci-bar-label"><span>${esc(d.label)}</span><strong>${d.score}%</strong></div>
              <div class="ci-bar-track"><div class="ci-bar-fill" style="width:${d.score}%"></div></div>
            </div>
          `).join("")}
        </div>
        <div class="ci-callout">
          <strong>Gargalo principal (${esc(health.bottleneck.label)}):</strong> ${esc(health.recommendation)}
        </div>
        <div class="ci-weekly-box">
          <h3>Últimos 7 dias</h3>
          <div class="ci-weekly-pills">
            <span>Candidaturas: <strong>${weekly.metrics.appsThisWeek}</strong></span>
            <span>Entrevistas: <strong>${weekly.metrics.interviewsThisWeek}</strong></span>
            <span>Treinos áudio: <strong>${weekly.metrics.practicesThisWeek}</strong></span>
            <span>Evidências: <strong>${weekly.metrics.evidenceThisWeek}</strong></span>
            <span>StudyFlow: <strong>${weekly.metrics.studyReadinessPct}%</strong></span>
          </div>
          ${weekly.nextPriorities.length ? `
            <ul class="ci-mini-list">
              ${weekly.nextPriorities.map((p) => `<li>${esc(p)}</li>`).join("")}
            </ul>
          ` : ""}
        </div>
      </section>
    </div>

    <!-- Row 2: Explainable Job Matching Explorer -->
    <section class="card ci-section">
      <div class="ci-section-head">
        <div>
          <h2 class="card-title">Job Intelligence — Todas as Vagas Compatíveis (${displayJobs.length})</h2>
          <p class="card-sub">Match automático baseado em todos os seus conhecimentos, habilidades, experiências e formação — independente do título da vaga.</p>
        </div>
        <div class="ci-controls-inline">
          <span class="meta-chip sector">✨ Automático (todos os títulos)</span>
          <select id="ciTargetSeniority" aria-label="Senioridade alvo">
            <option value="junior" ${prefs.targetSeniority === "junior" ? "selected" : ""}>Alvo: Júnior</option>
            <option value="mid" ${prefs.targetSeniority === "mid" ? "selected" : ""}>Alvo: Pleno / Mid</option>
            <option value="senior" ${prefs.targetSeniority === "senior" ? "selected" : ""}>Alvo: Sênior</option>
          </select>
        </div>
      </div>

      ${!displayJobs.length ? `
        <div class="empty-state">
          <p>Nenhuma vaga carregada ainda. Abra a aba <strong>Vagas</strong> para carregar ou atualizar o feed diário.</p>
          <button type="button" class="btn btn-primary btn-sm" data-open-tab="tab-jobs">Ir para Vagas</button>
        </div>
      ` : `
        <div class="ci-match-layout">
          <div class="ci-job-list">
            ${displayJobs.slice(0, 30).map((item) => `
              <button type="button" class="ci-job-pick ${selectedJob && String(selectedJob.jobId) === String(item.jobId) ? "active" : ""}" data-pick-job="${esc(item.jobId)}">
                <div>
                  <strong>${esc(item.title)}</strong>
                  <small>${esc(item.company)} · ${esc(item.suggestedCv.label)}</small>
                </div>
                <span class="ci-score-badge score-${item.totalScore >= 75 ? "high" : item.totalScore >= 60 ? "mid" : "low"}">${item.totalScore}</span>
              </button>
            `).join("")}
          </div>
          ${selectedJob ? `
            <div class="ci-job-detail">
              <div class="ci-job-detail-head">
                <div>
                  <h3>${esc(selectedJob.title)} — ${esc(selectedJob.company)}</h3>
                  <p class="muted">${esc(selectedJob.grade)} · Recomendação: <strong>${esc(selectedJob.recommendationLabel)}</strong> · CV sugerido: <strong>${esc(selectedJob.suggestedCv.label)}</strong></p>
                </div>
                <div class="ci-score-big">${selectedJob.totalScore}<span>/100</span></div>
              </div>
              ${selectedJob.flags.length ? `<div class="ci-flags">${selectedJob.flags.map((f) => `<span class="meta-chip warn">⚠ ${esc(f)}</span>`).join("")}</div>` : ""}
              <div class="ci-bars">
                ${selectedJob.dimensions.map((d) => `
                  <div class="ci-bar-row">
                    <div class="ci-bar-label">
                      <span>${esc(d.label)} <small class="muted">(peso ${d.weight}% · ${esc(d.status)})</small></span>
                      <strong>${d.status === "unknown" ? "N/D" : `${d.score}%`}</strong>
                    </div>
                    <div class="ci-bar-track"><div class="ci-bar-fill" style="width:${d.status === "unknown" ? 0 : d.score}%"></div></div>
                  </div>
                `).join("")}
              </div>
              <div class="ci-gap-buckets">
                <div>
                  <h4>Lacunas de Skill (${selectedJob.missingSkills.length})</h4>
                  ${selectedJob.missingSkills.length ? selectedJob.missingSkills.map((g) => `<span class="meta-chip warn">${esc(g.name)}</span>`).join(" ") : `<span class="muted">Nenhuma crítica</span>`}
                </div>
                <div>
                  <h4>Falta Experiência Profissional (${selectedJob.missingExperience.length})</h4>
                  ${selectedJob.missingExperience.length ? selectedJob.missingExperience.map((g) => `<span class="meta-chip">${esc(g.name)}</span>`).join(" ") : `<span class="muted">Coberto</span>`}
                </div>
                <div>
                  <h4>Falta Evidência Verificada (${selectedJob.missingEvidence.length})</h4>
                  ${selectedJob.missingEvidence.length ? selectedJob.missingEvidence.map((g) => `<span class="meta-chip">${esc(g.name)}</span>`).join(" ") : `<span class="muted">Coberto</span>`}
                </div>
              </div>
            </div>
          ` : ""}
        </div>
      `}
    </section>

    <!-- Row 3: Skill Gap Radar & Market Trends + Resume Experiment Lab & Conversion -->
    <div class="ci-grid-2">
      <section class="card ci-section">
        <div class="ci-section-head">
          <div>
            <h2 class="card-title">Skill Gap Radar &amp; Market Trends</h2>
            <p class="card-sub">Amostra: ${skillGap.sampleSize} vagas (${skillGap.sampleReliability === "measured" ? "base medida" : "amostra pequena"}) · Separação estrita entre estudo e experiência real.</p>
          </div>
        </div>
        <div class="ci-gap-table">
          ${skillGap.topGaps.slice(0, 8).map((g) => `
            <div class="ci-gap-row">
              <div>
                <strong>${esc(g.name)}</strong>
                <div class="ci-gap-meta">
                  <span>${g.demandCount} vagas (${g.demandPct}%)</span>
                  <span class="meta-chip">${esc(STAGE_LABEL[g.stage] || g.stage)}</span>
                  ${g.isEducationalOnly ? `<span class="meta-chip warn">Só estudo</span>` : ""}
                  ${g.trendDeltaPct !== null ? `<span class="meta-chip">${g.trendDeltaPct >= 0 ? "+" : ""}${g.trendDeltaPct}%</span>` : ""}
                </div>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" data-send-gap-sf="${esc(g.id)}">StudyFlow</button>
            </div>
          `).join("") || `<p class="muted">Carregue vagas para calcular o radar de lacunas.</p>`}
        </div>
      </section>

      <section class="card ci-section">
        <div class="ci-section-head">
          <div>
            <h2 class="card-title">Resume Experiment Lab &amp; Conversão</h2>
            <p class="card-sub">Total: ${analytics.total} candidaturas (${analytics.sampleReliability === "measured" ? "dados medidos" : "amostra pequena — interprete com cautela"}).</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-open-tab="tab-applications">Abrir CRM</button>
        </div>
        <div class="ci-exp-table">
          <h4>Desempenho por Versão de CV</h4>
          ${analytics.byCvVersion.length ? analytics.byCvVersion.map((row) => `
            <div class="ci-exp-row">
              <span>${esc(row.key)} <small class="muted">(${row.reliability === "measured" ? "medido" : "amostra pequena"})</small></span>
              <strong>${row.interviews}/${row.total} (${row.interviewRatePct}%)</strong>
            </div>
          `).join("") : `<p class="muted">Nenhuma candidatura registrada ainda.</p>`}
          <h4>Desempenho por Canal / Indicação</h4>
          ${analytics.byReferral.map((row) => `
            <div class="ci-exp-row">
              <span>${esc(row.key)}</span>
              <strong>${row.interviews}/${row.total} (${row.interviewRatePct}%)</strong>
            </div>
          `).join("")}
        </div>
        ${analytics.overdueFollowups.length ? `
          <div class="ci-followup-box">
            <h4>Follow-ups recomendados (rascunho humano — nunca envia sozinho)</h4>
            ${analytics.overdueFollowups.slice(0, 2).map((app) => `
              <div class="ci-followup-item">
                <span><strong>${esc(app.title)}</strong> @ ${esc(app.company)}</span>
                <button type="button" class="btn btn-secondary btn-sm" data-copy-followup="${esc(app.id)}">Copiar rascunho</button>
              </div>
            `).join("")}
          </div>
        ` : ""}
      </section>
    </div>

    <!-- Row 4: Explainable Readiness & StudyFlow Integration Status -->
    <section class="card ci-section">
      <div class="ci-section-head">
        <div>
          <h2 class="card-title">Integração StudyFlow &amp; Prontidão Explicável (${readiness.overall}%)</h2>
          <p class="card-sub">${esc(readiness.explanation)}</p>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" id="btnRefreshBridge">Atualizar ponte StudyFlow</button>
      </div>
      <div class="ci-grid-2">
        <div>
          <div class="ci-bars">
            ${readiness.dimensions.map((d) => `
              <div class="ci-bar-row">
                <div class="ci-bar-label">
                  <span>${esc(d.label)} <small class="muted">(${d.weight}% · ${esc(d.note)})</small></span>
                  <strong>${d.score}%</strong>
                </div>
                <div class="ci-bar-track"><div class="ci-bar-fill" style="width:${d.score}%"></div></div>
              </div>
            `).join("")}
          </div>
        </div>
        <div>
          <h4>Objetivos de Estudo Enviados ao StudyFlow (${objectives.length})</h4>
          ${objectives.length ? `
            <ul class="ci-mini-list">
              ${objectives.slice(0, 5).map((o) => {
                const upd = objectiveUpdates[o.id];
                const st = upd?.status || o.status || "sent";
                const pct = upd?.progressPct ?? 0;
                return `<li><strong>${esc(o.title)}</strong> · <span class="meta-chip">${esc(st)}${pct ? ` (${pct}%)` : ""}</span></li>`;
              }).join("")}
            </ul>
          ` : `<p class="muted">Nenhum objetivo enviado ainda. Clique em “StudyFlow” em qualquer lacuna ou ação acima.</p>`}
          ${bridgeEvents.length ? `
            <details class="ci-details">
              <summary>Log de eventos da ponte (${bridgeEvents.length})</summary>
              <ul class="ci-mini-list">
                ${bridgeEvents.map((ev) => `<li><code>${esc(ev.type)}</code> · ${esc(ev.summary)} <small class="muted">(${esc(String(ev.timestamp || "").slice(0, 16).replace("T", " "))})</small></li>`).join("")}
              </ul>
            </details>
          ` : ""}
        </div>
      </div>
    </section>
  `;

  // Event bindings
  root.querySelectorAll("[data-open-tab]").forEach((btn) => {
    btn.addEventListener("click", () => window.careerStudio?.switchTab?.(btn.dataset.openTab));
  });

  root.querySelectorAll("[data-pick-job]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedJobDetailId = btn.dataset.pickJob;
      renderCommandCenter();
    });
  });

  root.querySelector("#ciTargetRole")?.addEventListener("change", (e) => {
    saveJson(PROFILE_PREFS_KEY, { ...getPrefs(), targetRole: e.target.value });
    renderCommandCenter();
  });

  root.querySelector("#ciTargetSeniority")?.addEventListener("change", (e) => {
    saveJson(PROFILE_PREFS_KEY, { ...getPrefs(), targetSeniority: e.target.value });
    renderCommandCenter();
  });

  root.querySelectorAll("[data-act-done]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const st = getActionsState();
      if (!st.completedIds.includes(btn.dataset.actDone)) st.completedIds.push(btn.dataset.actDone);
      saveJson(ACTIONS_STATE_KEY, st);
      renderCommandCenter();
    });
  });

  root.querySelectorAll("[data-act-snooze]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const st = getActionsState();
      st.snoozedUntilMap[btn.dataset.actSnooze] = new Date(Date.now() + 2 * 86400000).toISOString();
      saveJson(ACTIONS_STATE_KEY, st);
      renderCommandCenter();
    });
  });

  root.querySelectorAll("[data-act-dismiss]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const st = getActionsState();
      if (!st.dismissedIds.includes(btn.dataset.actDismiss)) st.dismissedIds.push(btn.dataset.actDismiss);
      saveJson(ACTIONS_STATE_KEY, st);
      renderCommandCenter();
    });
  });

  root.querySelector("#btnResetActions")?.addEventListener("click", () => {
    saveJson(ACTIONS_STATE_KEY, { completedIds: [], dismissedIds: [], snoozedUntilMap: {} });
    renderCommandCenter();
  });

  root.querySelectorAll("[data-send-sf]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const act = [...actionPlan.todayActions, ...actionPlan.backlog].find((a) => a.id === btn.dataset.sendSf);
      if (act?.sendToStudyFlowPayload) sendObjectiveToStudyFlow(act.sendToStudyFlowPayload);
    });
  });

  root.querySelectorAll("[data-send-gap-sf]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const gap = skillGap.topGaps.find((g) => g.id === btn.dataset.sendGapSf);
      if (!gap) return;
      sendObjectiveToStudyFlow({
        id: `obj-gap-${gap.id}`,
        title: `Dominar ${gap.name} (${gap.demandCount} vagas no mercado)`,
        skillIds: [gap.id],
        sourceType: "skill_gap",
        priority: gap.demandPct >= 20 ? "critical" : "high",
        notes: `Vagas exemplo: ${(gap.sampleJobs || []).join(" | ")}`
      });
    });
  });

  root.querySelectorAll("[data-copy-followup]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const app = analytics.overdueFollowups.find((a) => String(a.id) === String(btn.dataset.copyFollowup));
      if (!app) return;
      const draft = buildFollowupDraft(app);
      try {
        await navigator.clipboard.writeText(draft);
        window.careerStudio?.notify?.("Rascunho de follow-up copiado! Revise antes de enviar.", "success");
      } catch {
        window.careerStudio?.notify?.(draft, "info");
      }
    });
  });

  root.querySelector("#btnRefreshBridge")?.addEventListener("click", async () => {
    if (!window.cloud?.loadBridge) return;
    const data = await window.cloud.loadBridge();
    if (data) {
      cachedBridge = data;
      saveJson(BRIDGE_CACHE_KEY, data);
      window.careerStudio?.notify?.("Ponte StudyFlow atualizada!", "success");
      renderCommandCenter();
    }
  });
}

function init() {
  window.addEventListener("career-tab-changed", (e) => {
    if (e.detail?.tabId === "tab-dashboard") renderCommandCenter();
  });
  window.addEventListener("career-data-updated", () => {
    if (document.getElementById("tab-dashboard")?.classList.contains("active")) {
      renderCommandCenter();
    }
  });
  const attachBridge = () => {
    window.cloud?.watchBridge?.((data) => {
      if (data) {
        cachedBridge = data;
        saveJson(BRIDGE_CACHE_KEY, data);
        renderCommandCenter();
      }
    });
  };
  if (window.cloud?.enabled) attachBridge();
  else window.addEventListener("cloud-ready", attachBridge);

  window.commandCenter = { render: renderCommandCenter, sendObjectiveToStudyFlow };
  setTimeout(renderCommandCenter, 350);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
