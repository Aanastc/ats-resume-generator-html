// =============================================================================
// Career Studio — Evidence Bank, Portfolio Gap Engine, Salary Intelligence,
// Contextual Career Advisor & Privacy Control Center
// =============================================================================
import { SKILL_TAXONOMY, classifyProfileSkills } from "./engine/skill-taxonomy.mjs";
import {
  compareCompensation,
  computeConversionAnalytics,
  computeSkillGapRadar,
  scorePortfolioOpportunities
} from "./engine/career-intelligence.mjs";

const EVIDENCE_KEY = "cs_evidence_bank_v1";
const SALARY_BENCHMARKS_KEY = "cs_salary_benchmarks_v1";
const AI_CONSENT_KEY = "cs_ai_advisor_consent_v1";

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
    // ignore
  }
}

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

let activeSubTab = "evidence";
let lastAdvisorResponse = null;
let advisorLoading = false;

function formatEvidenceOutputs(ev) {
  const techs = (ev.technologies || []).join(", ");
  const metric = ev.metrics ? ` (${ev.metrics})` : "";
  return {
    resumeBullet: `${ev.action || ev.title}${techs ? ` utilizando ${techs}` : ""}, gerando ${ev.result || "melhoria mensurável"}${metric}.`,
    linkedinPost: `Em ${ev.context || "um projeto recente"}, enfrentamos o desafio de ${ev.problem || "evoluir a arquitetura"}. A solução foi ${ev.action || ev.title}${techs ? ` (${techs})` : ""}. Resultado: ${ev.result || ""}${metric}.`,
    recruiterPitch: `Destaque real: em ${ev.context || "produção"}, resolvi ${ev.problem || "um gargalo crítico"} com ${ev.action || ev.title}${metric}.`,
    starStory: `S (Situação): ${ev.context || "—"} | Problema: ${ev.problem || "—"}\nT (Tarefa): Entregar solução confiável e mensurável.\nA (Ação): ${ev.action || "—"} (${techs || "stack do projeto"})\nR (Resultado): ${ev.result || "—"}${metric}`
  };
}

function buildOfflineAdvisorFallback(question, ctx) {
  const sections = [
    {
      label: "FACT",
      text: `Perfil atual possui ${ctx.evidenceCount} evidência(s) cadastrada(s), ${ctx.activeApps} candidatura(s) ativa(s) (${ctx.interviewRatePct}% taxa de entrevista em ${ctx.totalApps} totais) e ${ctx.jobsCount} vaga(s) carregada(s).`
    },
    {
      label: "FACT",
      text: `Prontidão registrada no StudyFlow: ${ctx.studyReadinessPct}% (System Design: ${ctx.systemDesignPct}%). Estudo concluído no StudyFlow é contado separadamente de experiência profissional.`
    }
  ];

  if (ctx.topGaps.length) {
    sections.push({
      label: "ANALYSIS",
      text: `As maiores lacunas frente às vagas coletadas são: ${ctx.topGaps.join(", ")}.`
    });
  } else {
    sections.push({
      label: "UNKNOWN",
      text: "Nenhuma vaga carregada no momento para calcular lacunas de mercado com precisão."
    });
  }

  sections.push({
    label: "RECOMMENDATION",
    text: `Para responder "${question}": priorize fechar as lacunas com evidência real (projeto ou case no Evidence Bank) e envie os pré-requisitos de estudo ao StudyFlow. Configure a chave do Gemini na barra lateral para análises conversacionais aprofundadas.`
  });

  return {
    headline: "Análise determinística local (sem chamada externa de IA)",
    sections,
    suggestedActions: ctx.topGaps.slice(0, 2).map((g) => ({
      title: `Estudar e documentar evidência para ${g}`,
      category: "study",
      sendToStudyFlow: true
    }))
  };
}

export function renderEvidenceHub() {
  const root = document.getElementById("evidenceHubRoot");
  if (!root) return;

  const cs = window.careerStudio || {};
  const resume = cs.getResume?.() || loadJson("base_resume", {});
  const jobs = cs.getJobs?.() || [];
  const applications = cs.getApplications?.() || [];
  const projectIdeas = cs.getProjectIdeas?.() || [];
  const evidenceList = loadJson(EVIDENCE_KEY, []);
  const bridge = loadJson("cs_bridge_snapshot_v1", null);
  const learningRecords = loadJson("cs_learning_records_v1", []);
  const skillMap = classifyProfileSkills({
    resume,
    evidenceBank: evidenceList,
    learningRecords,
    studyProgress: bridge?.studyProgress || null
  });
  const skillGap = computeSkillGapRadar({ jobs, skillMap });
  const rankedIdeas = scorePortfolioOpportunities({ projectIdeas, skillGap, evidenceBank: evidenceList });
  const aiConsent = Boolean(loadJson(AI_CONSENT_KEY, false));

  root.innerHTML = `
    <div class="ci-subtabs" role="tablist">
      <button type="button" class="btn ${activeSubTab === "evidence" ? "btn-primary" : "btn-secondary"} btn-sm" data-ev-sub="evidence">Career Evidence Bank (${evidenceList.length})</button>
      <button type="button" class="btn ${activeSubTab === "portfolio" ? "btn-primary" : "btn-secondary"} btn-sm" data-ev-sub="portfolio">Portfolio Gap Engine (${rankedIdeas.length})</button>
      <button type="button" class="btn ${activeSubTab === "salary" ? "btn-primary" : "btn-secondary"} btn-sm" data-ev-sub="salary">Inteligência Salarial</button>
      <button type="button" class="btn ${activeSubTab === "advisor" ? "btn-primary" : "btn-secondary"} btn-sm" data-ev-sub="advisor">Career Advisor &amp; Privacidade</button>
    </div>

    ${activeSubTab === "evidence" ? renderEvidenceTab(evidenceList) : ""}
    ${activeSubTab === "portfolio" ? renderPortfolioTab(rankedIdeas) : ""}
    ${activeSubTab === "salary" ? renderSalaryTab() : ""}
    ${activeSubTab === "advisor" ? renderAdvisorPrivacyTab(aiConsent, { resume, jobs, applications, evidenceList, bridge, skillGap }) : ""}
  `;

  root.querySelectorAll("[data-ev-sub]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeSubTab = btn.dataset.evSub;
      renderEvidenceHub();
    });
  });

  if (activeSubTab === "evidence") bindEvidenceEvents(root, evidenceList);
  if (activeSubTab === "portfolio") bindPortfolioEvents(root, rankedIdeas);
  if (activeSubTab === "salary") bindSalaryEvents(root);
  if (activeSubTab === "advisor") bindAdvisorPrivacyEvents(root, { resume, jobs, applications, evidenceList, bridge, skillGap });
}

function renderEvidenceTab(list) {
  return `
    <div class="ci-grid-2">
      <section class="card ci-section">
        <h2 class="card-title">Nova Evidência Real (STAR + Métricas)</h2>
        <p class="card-sub">Registre entregas reais para reutilizar sem invenções em currículos, LinkedIn, pitch e entrevistas.</p>
        <form id="evidenceForm" class="ci-form">
          <div class="form-group"><label for="evTitle">Título da entrega</label><input id="evTitle" required placeholder="Ex.: Pipeline CI/CD & Design System institucional"></div>
          <div class="grid-2">
            <div class="form-group">
              <label for="evType">Origem</label>
              <select id="evType">
                <option value="work">Experiência profissional</option>
                <option value="project">Projeto pessoal / Portfólio</option>
                <option value="certification">Certificação / Exame oficial</option>
                <option value="study">Lab / Estudo prático</option>
              </select>
            </div>
            <div class="form-group"><label for="evContext">Empresa / Contexto</label><input id="evContext" placeholder="Ex.: UNIFOR — Plataforma EaD"></div>
          </div>
          <div class="form-group"><label for="evProblem">Problema / Gargalo</label><textarea id="evProblem" rows="2" placeholder="Qual problema técnico ou de negócio existia?"></textarea></div>
          <div class="form-group"><label for="evAction">Sua Ação Técnica</label><textarea id="evAction" rows="2" placeholder="O que VOCÊ projetou, codou ou automatizou?"></textarea></div>
          <div class="grid-2">
            <div class="form-group"><label for="evResult">Resultado</label><input id="evResult" placeholder="Ex.: Redução de retrabalho e padronização UI"></div>
            <div class="form-group"><label for="evMetrics">Métricas reais (opcional)</label><input id="evMetrics" placeholder="Ex.: -40% tempo de deploy, 15+ componentes"></div>
          </div>
          <div class="grid-2">
            <div class="form-group"><label for="evTechs">Tecnologias (vírgula)</label><input id="evTechs" placeholder="React, TypeScript, GitHub Actions, AWS"></div>
            <div class="form-group"><label for="evUrl">Link de prova (GitHub / PR / Doc)</label><input id="evUrl" type="url" placeholder="https://"></div>
          </div>
          <label class="ci-checkbox"><input type="checkbox" id="evVerified" checked> <span>Evidência verificada (posso defender tecnicamente em entrevista)</span></label>
          <button type="submit" class="btn btn-primary btn-sm">Salvar evidência</button>
        </form>
      </section>

      <section class="card ci-section">
        <h2 class="card-title">Banco de Evidências (${list.length})</h2>
        <p class="card-sub">Gere bullets ATS, texto de LinkedIn ou história STAR com 1 clique.</p>
        <div class="ci-evidence-list">
          ${list.length ? list.map((ev) => `
            <article class="ci-evidence-card">
              <div class="ci-evidence-head">
                <div>
                  <strong>${esc(ev.title)}</strong>
                  <div class="ci-gap-meta">
                    <span class="meta-chip">${esc(ev.type)}</span>
                    ${ev.verified ? `<span class="meta-chip sector">✓ Verificada</span>` : ""}
                    ${ev.context ? `<span>${esc(ev.context)}</span>` : ""}
                  </div>
                </div>
                <button type="button" class="btn btn-ghost btn-sm" data-del-ev="${esc(ev.id)}" title="Remover">×</button>
              </div>
              <p class="muted">${esc(ev.action || ev.problem)}${ev.metrics ? ` · <strong>${esc(ev.metrics)}</strong>` : ""}</p>
              <div class="ci-action-btns">
                <button type="button" class="btn btn-secondary btn-sm" data-copy-ev="${esc(ev.id)}" data-fmt="resumeBullet">Bullet CV</button>
                <button type="button" class="btn btn-secondary btn-sm" data-copy-ev="${esc(ev.id)}" data-fmt="starStory">STAR</button>
                <button type="button" class="btn btn-secondary btn-sm" data-copy-ev="${esc(ev.id)}" data-fmt="linkedinPost">LinkedIn</button>
                <button type="button" class="btn btn-secondary btn-sm" data-copy-ev="${esc(ev.id)}" data-fmt="recruiterPitch">Pitch</button>
              </div>
            </article>
          `).join("") : `<div class="empty-state"><p>Nenhuma evidência cadastrada ainda. Adicione 3–6 entregas reais com métricas para turbinar currículo e entrevistas.</p></div>`}
        </div>
      </section>
    </div>
  `;
}

function bindEvidenceEvents(root, list) {
  root.querySelector("#evidenceForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = root.querySelector("#evTitle").value.trim();
    if (!title) return;
    const item = {
      id: `ev-${Date.now()}`,
      title,
      type: root.querySelector("#evType").value,
      context: root.querySelector("#evContext").value.trim(),
      problem: root.querySelector("#evProblem").value.trim(),
      action: root.querySelector("#evAction").value.trim(),
      result: root.querySelector("#evResult").value.trim(),
      metrics: root.querySelector("#evMetrics").value.trim(),
      technologies: root.querySelector("#evTechs").value.split(",").map((s) => s.trim()).filter(Boolean),
      proofUrl: root.querySelector("#evUrl").value.trim(),
      verified: root.querySelector("#evVerified").checked,
      createdAt: new Date().toISOString()
    };
    const next = [item, ...list];
    saveJson(EVIDENCE_KEY, next);
    window.dispatchEvent(new Event("career-data-updated"));
    window.careerStudio?.notify?.("Evidência salva no Career Evidence Bank!", "success");
    renderEvidenceHub();
  });

  root.querySelectorAll("[data-del-ev]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = list.filter((x) => x.id !== btn.dataset.delEv);
      saveJson(EVIDENCE_KEY, next);
      window.dispatchEvent(new Event("career-data-updated"));
      renderEvidenceHub();
    });
  });

  root.querySelectorAll("[data-copy-ev]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const ev = list.find((x) => x.id === btn.dataset.copyEv);
      if (!ev) return;
      const out = formatEvidenceOutputs(ev)[btn.dataset.fmt];
      try {
        await navigator.clipboard.writeText(out);
        window.careerStudio?.notify?.("Texto gerado e copiado!", "success");
      } catch {
        window.careerStudio?.notify?.(out, "info");
      }
    });
  });
}

function renderPortfolioTab(rankedIdeas) {
  return `
    <section class="card ci-section">
      <h2 class="card-title">Portfolio Gap Engine — Priorização de Projetos</h2>
      <p class="card-sub">Ranqueia ideias de projeto por demanda de mercado (35%), fechamento de lacunas de evidência (30%), diferenciação 2027/28 (20%) e viabilidade (15%).</p>
      ${rankedIdeas.length ? `
        <div class="ci-evidence-list">
          ${rankedIdeas.slice(0, 8).map((idea, idx) => `
            <article class="ci-evidence-card">
              <div class="ci-evidence-head">
                <div>
                  <strong>#${idx + 1} · ${esc(idea.title)}</strong>
                  <div class="ci-gap-meta">
                    <span class="meta-chip sector">Score ${idea.portfolioScore}/100</span>
                    <span>Demanda ${idea.breakdown.demandScore}%</span>
                    <span>Fecha gaps ${idea.breakdown.gapClosureScore}%</span>
                    <span>Diferenciação ${idea.breakdown.diffScore}%</span>
                  </div>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" data-proj-sf="${idx}">Pré-requisitos → StudyFlow</button>
              </div>
              <p class="muted">${esc(idea.summary || idea.description || "")}</p>
            </article>
          `).join("")}
        </div>
      ` : `<div class="empty-state"><p>Abra a aba <strong>Ideias de projetos</strong> para gerar ideias baseadas nas vagas atuais e vê-las ranqueadas aqui.</p></div>`}
    </section>
  `;
}

function bindPortfolioEvents(root, rankedIdeas) {
  root.querySelectorAll("[data-proj-sf]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idea = rankedIdeas[Number(btn.dataset.projSf)];
      if (idea?.studyFlowPrereqPayload) {
        window.commandCenter?.sendObjectiveToStudyFlow?.(idea.studyFlowPrereqPayload);
      }
    });
  });
}

function renderSalaryTab() {
  const benchmarks = loadJson(SALARY_BENCHMARKS_KEY, []);
  return `
    <div class="ci-grid-2">
      <section class="card ci-section">
        <h2 class="card-title">Comparador Salarial Transparente (CLT / PJ / USD / EUR)</h2>
        <p class="card-sub">Premissas editáveis e explícitas para comparar propostas nacionais e internacionais.</p>
        <div class="grid-2">
          <div class="form-group"><label for="salAmount">Valor mensal bruto</label><input id="salAmount" type="number" value="4500" min="0" step="100"></div>
          <div class="form-group">
            <label for="salCurrency">Moeda</label>
            <select id="salCurrency">
              <option value="USD">USD (US$)</option>
              <option value="BRL">BRL (R$)</option>
              <option value="EUR">EUR (€)</option>
            </select>
          </div>
          <div class="form-group">
            <label for="salRegime">Regime</label>
            <select id="salRegime">
              <option value="contractor_intl">Contractor Internacional (PJ Exportação)</option>
              <option value="pj_br">PJ Brasil (Simples Nacional)</option>
              <option value="clt">CLT Brasil</option>
            </select>
          </div>
          <div class="form-group"><label for="salUsdFx">Câmbio USD → BRL</label><input id="salUsdFx" type="number" value="5.70" step="0.05"></div>
        </div>
        <div id="salResultBox" class="ci-callout"></div>
        <button type="button" class="btn btn-secondary btn-sm" id="btnSaveBenchmark">Salvar nos meus benchmarks</button>
      </section>

      <section class="card ci-section">
        <h2 class="card-title">Benchmarks Salariais Salvos (${benchmarks.length})</h2>
        <p class="card-sub">Histórico pessoal de propostas ou faixas reais observadas em vagas.</p>
        <div class="ci-evidence-list">
          ${benchmarks.length ? benchmarks.map((b, i) => `
            <div class="ci-exp-row">
              <span>${esc(b.label)}</span>
              <div><strong>R$ ${Number(b.netBrl).toLocaleString("pt-BR")}/mês</strong> <button type="button" class="btn btn-ghost btn-sm" data-del-bench="${i}">×</button></div>
            </div>
          `).join("") : `<p class="muted">Nenhum benchmark salvo ainda.</p>`}
        </div>
      </section>
    </div>
  `;
}

function bindSalaryEvents(root) {
  const compute = () => {
    const amount = Number(root.querySelector("#salAmount")?.value || 0);
    const currency = root.querySelector("#salCurrency")?.value || "USD";
    const regime = root.querySelector("#salRegime")?.value || "contractor_intl";
    const usdToBrl = Number(root.querySelector("#salUsdFx")?.value || 5.7);
    const res = compareCompensation({ amount, currency, regime, usdToBrl });
    const box = root.querySelector("#salResultBox");
    if (box) {
      box.innerHTML = `
        <strong>Líquido estimado: R$ ${res.netMonthlyBrl.toLocaleString("pt-BR")}/mês (≈ US$ ${res.netMonthlyUsd.toLocaleString("pt-BR")}/mês)</strong>
        <br><small>Bruto em BRL: R$ ${res.grossMonthlyBrl.toLocaleString("pt-BR")} · Imposto/spread efetivo: ~${res.effectiveTaxPct}%</small>
        <ul class="ci-mini-list">${res.notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>
      `;
    }
    return { amount, currency, regime, res };
  };

  ["#salAmount", "#salCurrency", "#salRegime", "#salUsdFx"].forEach((sel) => {
    root.querySelector(sel)?.addEventListener("input", compute);
    root.querySelector(sel)?.addEventListener("change", compute);
  });
  compute();

  root.querySelector("#btnSaveBenchmark")?.addEventListener("click", () => {
    const { amount, currency, regime, res } = compute();
    const list = loadJson(SALARY_BENCHMARKS_KEY, []);
    list.unshift({
      label: `${currency} ${amount.toLocaleString("pt-BR")} (${regime})`,
      netBrl: res.netMonthlyBrl,
      at: new Date().toISOString()
    });
    saveJson(SALARY_BENCHMARKS_KEY, list.slice(0, 20));
    renderEvidenceHub();
  });

  root.querySelectorAll("[data-del-bench]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const list = loadJson(SALARY_BENCHMARKS_KEY, []);
      list.splice(Number(btn.dataset.delBench), 1);
      saveJson(SALARY_BENCHMARKS_KEY, list);
      renderEvidenceHub();
    });
  });
}

function renderAdvisorPrivacyTab(aiConsent) {
  return `
    <div class="ci-grid-2">
      <section class="card ci-section">
        <h2 class="card-title">Contextual Career Advisor (Anti-Alucinação)</h2>
        <p class="card-sub">Responde com base nos seus dados reais, rotulando explicitamente <code>FACT</code>, <code>ANALYSIS</code>, <code>HYPOTHESIS</code>, <code>RECOMMENDATION</code> e <code>UNKNOWN</code>.</p>
        <label class="ci-checkbox">
          <input type="checkbox" id="chkAiConsent" ${aiConsent ? "checked" : ""}>
          <span>Autorizo enviar um resumo estruturado (sem dados bancários ou áudios) para a API Gemini quando eu clicar em Consultar Advisor.</span>
        </label>
        <div class="form-group">
          <label for="advisorQuestion">Pergunta estratégica de carreira</label>
          <textarea id="advisorQuestion" rows="3" placeholder="Ex.: Estou pronta para aplicar para vagas de Backend & AI remotas em USD ou devo fechar algum gap antes?"></textarea>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="btnAskAdvisor" ${advisorLoading ? "disabled" : ""}>
          ${advisorLoading ? "Analisando dados..." : "Consultar Career Advisor"}
        </button>
        ${lastAdvisorResponse ? `
          <div class="ci-advisor-out">
            <h3>${esc(lastAdvisorResponse.headline || "Parecer do Advisor")}</h3>
            ${(lastAdvisorResponse.sections || []).map((s) => `
              <div class="ci-advisor-row">
                <span class="meta-chip ci-lbl-${esc(String(s.label || "FACT").toLowerCase())}">${esc(s.label)}</span>
                <p>${esc(s.text)}</p>
              </div>
            `).join("")}
          </div>
        ` : ""}
      </section>

      <section class="card ci-section">
        <h2 class="card-title">Privacidade &amp; Controle de Dados</h2>
        <p class="card-sub">Seus dados pertencem a você. Exporte tudo em JSON ou apague gravações/caches locais a qualquer momento.</p>
        <div class="ci-privacy-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="btnExportAllData">Exportar todos os dados locais (JSON)</button>
          <button type="button" class="btn btn-secondary btn-sm" id="btnPurgePracticeAudio">Apagar histórico de simulações de áudio</button>
          <button type="button" class="btn btn-danger-ghost btn-sm" id="btnRevokeAiConsent">Revogar consentimento de IA</button>
        </div>
        <div class="ci-callout">
          <strong>Segurança ativa:</strong> descrições de vagas e perguntas passam por sanitização anti-prompt-injection antes de qualquer chamada ao Gemini. Áudios gravados no simulador nunca são enviados para servidores externos.
        </div>
      </section>
    </div>
  `;
}

function bindAdvisorPrivacyEvents(root, { resume, jobs, applications, evidenceList, bridge, skillGap }) {
  root.querySelector("#chkAiConsent")?.addEventListener("change", (e) => {
    saveJson(AI_CONSENT_KEY, e.target.checked);
  });

  root.querySelector("#btnAskAdvisor")?.addEventListener("click", async () => {
    const question = root.querySelector("#advisorQuestion")?.value.trim();
    if (!question) {
      window.careerStudio?.notify?.("Digite uma pergunta para o Career Advisor.", "info");
      return;
    }
    const analytics = computeConversionAnalytics(applications);
    const context = {
      resumeTitle: resume?.title || "",
      experienceCount: (resume?.experience || []).length,
      evidenceCount: evidenceList.length,
      verifiedEvidenceTitles: evidenceList.filter((e) => e.verified).map((e) => e.title).slice(0, 8),
      jobsCount: jobs.length,
      topGaps: skillGap.topGaps.slice(0, 6).map((g) => `${g.name} (${g.stage}, ${g.demandCount} vagas)`),
      totalApps: analytics.total,
      activeApps: analytics.activeCount,
      interviewRatePct: analytics.interviewRatePct,
      studyReadinessPct: bridge?.studyProgress?.study_readiness_pct ?? 0,
      systemDesignPct: bridge?.studyProgress?.system_design_pct ?? 0
    };

    const consent = Boolean(loadJson(AI_CONSENT_KEY, false));
    if (!consent) {
      lastAdvisorResponse = buildOfflineAdvisorFallback(question, context);
      renderEvidenceHub();
      return;
    }

    advisorLoading = true;
    renderEvidenceHub();
    try {
      const res = await fetch("/api/career-advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          context,
          customApiKey: window.careerStudio?.getApiKey?.() || ""
        })
      });
      if (!res.ok) throw new Error("Fallback local ativado");
      lastAdvisorResponse = await res.json();
    } catch {
      lastAdvisorResponse = buildOfflineAdvisorFallback(question, context);
    } finally {
      advisorLoading = false;
      renderEvidenceHub();
    }
  });

  root.querySelector("#btnExportAllData")?.addEventListener("click", () => {
    const dump = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && !/api_key/i.test(k)) {
        dump[k] = loadJson(k, localStorage.getItem(k));
      }
    }
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), data: dump }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `career-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    window.careerStudio?.notify?.("Backup JSON exportado (chaves de API excluídas por segurança).", "success");
  });

  root.querySelector("#btnPurgePracticeAudio")?.addEventListener("click", () => {
    localStorage.removeItem("cs_interview_practice_v1");
    window.dispatchEvent(new Event("career-data-updated"));
    window.careerStudio?.notify?.("Histórico de simulações de áudio apagado localmente.", "success");
  });

  root.querySelector("#btnRevokeAiConsent")?.addEventListener("click", () => {
    saveJson(AI_CONSENT_KEY, false);
    window.careerStudio?.notify?.("Consentimento de IA revogado. O Advisor operará apenas em modo determinístico local.", "info");
    renderEvidenceHub();
  });
}

function init() {
  window.addEventListener("career-tab-changed", (e) => {
    if (e.detail?.tabId === "tab-evidence") renderEvidenceHub();
  });
  window.evidenceHub = { render: renderEvidenceHub };
  setTimeout(renderEvidenceHub, 400);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
