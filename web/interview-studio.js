// =============================================================================
// Career Studio — Simulador de Entrevistas com Áudio (EN/PT), Agenda Google Calendar
// e Ponte em Tempo Real com o StudyFlow (Firebase integrationBridge)
// =============================================================================
(() => {
  const INTERVIEWS_KEY = "cs_scheduled_interviews_v1";
  const PRACTICE_KEY = "cs_interview_practice_v1";
  const BRIDGE_CACHE_KEY = "cs_bridge_snapshot_v1";

  const QUESTION_BANK = [
    {
      id: "q-en-intro",
      category: "Recruiter Screen (EN)",
      lang: "en-US",
      difficulty: "Core",
      question: "Tell me about yourself and why you're looking for an international remote engineering role.",
      hints: ["90 seconds max", "Present → Past impact → Why this role", "Mention UTC-3 US timezone overlap"],
      keywords: ["production", "typescript", "react", "node", "cloud", "impact", "remote", "async"]
    },
    {
      id: "q-fde-1",
      category: "FDE / Applied AI 2027 (EN)",
      lang: "en-US",
      difficulty: "2027/28 Trend",
      question: "As a Forward Deployed Engineer, a customer asks for an AI feature with vague requirements and a 2-week deadline. How do you scope, build, and validate it?",
      hints: ["Clarify success metric first", "Ship thin vertical slice with evals", "Guardrails & fallback", "Feedback loop with customer"],
      keywords: ["metric", "prototype", "eval", "latency", "guardrail", "stakeholder", "production", "iterate"]
    },
    {
      id: "q-star-conflict",
      category: "Behavioral STAR (EN)",
      lang: "en-US",
      difficulty: "Core",
      question: "Tell me about a time you solved a critical production bug or architectural bottleneck under pressure.",
      hints: ["Situation (15%)", "Task (15%)", "Action — what YOU did (50%)", "Result with metrics (20%)"],
      keywords: ["situation", "root cause", "monitoring", "fix", "reduced", "latency", "prevent", "postmortem"]
    },
    {
      id: "q-sd-rag",
      category: "System Design Verbal (EN)",
      lang: "en-US",
      difficulty: "Senior / AI",
      question: "Walk me through how you would design a scalable RAG + Agentic workflow API handling 1,000 requests per minute with strict latency and cost limits.",
      hints: ["Clarify SLA/p95 & budget", "Semantic cache + hybrid retrieval", "Async queues & rate limiting", "Observability & evals"],
      keywords: ["cache", "queue", "vector", "latency", "p95", "rate limit", "fallback", "cost", "observability"]
    },
    {
      id: "q-tech-tradeoff",
      category: "Technical Deep Dive (EN)",
      lang: "en-US",
      difficulty: "Full Stack",
      question: "Explain a real trade-off you made between PostgreSQL, Redis caching, and asynchronous queues in one of your projects.",
      hints: ["State the bottleneck", "Explain why chosen over alternatives", "Mention invalidation / consistency trade-off"],
      keywords: ["postgresql", "redis", "cache", "consistency", "queue", "throughput", "trade-off", "index"]
    },
    {
      id: "q-en-salary",
      category: "Coders Negotiation (EN)",
      lang: "en-US",
      difficulty: "International",
      question: "What are your salary expectations for a remote contractor position?",
      hints: ["Anchor politely to the role's budget first", "Give a researched USD range", "Emphasize value & readiness"],
      keywords: ["range", "budget", "contractor", "usd", "market", "impact", "flexible"]
    },
    {
      id: "q-pt-arch",
      category: "Arquitetura & Produto (PT-BR)",
      lang: "pt-BR",
      difficulty: "Brasil",
      question: "Descreva um projeto em que você assumiu ponta a ponta (front, back, banco e deploy) e quais decisões arquiteturais tomaria diferente hoje.",
      hints: ["Contexto e escala", "Decisões técnicas concretas", "Aprendizado maduro sem se diminuir"],
      keywords: ["arquitetura", "produção", "performance", "testes", "deploy", "observabilidade", "escalabilidade"]
    }
  ];

  const FILLERS_EN = /\b(um+|uh+|like|you know|actually|basically|literally|so yeah)\b/gi;
  const FILLERS_PT = /\b(tipo|né|assim|então assim|meio que|aham|éé+)\b/gi;

  let bridgeSnapshot = loadJson(BRIDGE_CACHE_KEY, null);
  let selectedQuestionId = QUESTION_BANK[0].id;
  let isRecording = false;
  let mediaRecorder = null;
  let audioChunks = [];
  let recordedAudioUrl = null;
  let recognition = null;
  let recStartTs = 0;
  let recDurationSec = 0;
  let liveTranscript = "";
  let lastAnalysis = null;
  let bridgeUnsub = null;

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

  function getInterviews() {
    return loadJson(INTERVIEWS_KEY, []);
  }

  function getPractice() {
    return loadJson(PRACTICE_KEY, { sessions: [], byQuestion: {} });
  }

  function computePracticeMetrics() {
    const practice = getPractice();
    const sessions = practice.sessions || [];
    if (!sessions.length) {
      return { sessionsCount: 0, avgScore: 0, englishScore: 0, fdeScore: 0, practiceReadinessPct: 0 };
    }
    const avgScore = Math.round(sessions.reduce((a, s) => a + (s.score || 0), 0) / sessions.length);
    const enSessions = sessions.filter((s) => s.lang === "en-US");
    const englishScore = enSessions.length
      ? Math.round(enSessions.reduce((a, s) => a + (s.score || 0), 0) / enSessions.length)
      : 0;
    const fdeSessions = sessions.filter((s) => s.questionId === "q-fde-1" || s.questionId === "q-sd-rag");
    const fdeScore = fdeSessions.length
      ? Math.round(fdeSessions.reduce((a, s) => a + (s.score || 0), 0) / fdeSessions.length)
      : 0;
    const uniquePracticed = Object.keys(practice.byQuestion || {}).length;
    const coveragePct = Math.min(100, Math.round((uniquePracticed / QUESTION_BANK.length) * 100));
    const practiceReadinessPct = Math.min(100, Math.round(avgScore * 0.65 + coveragePct * 0.35));
    return {
      sessionsCount: sessions.length,
      avgScore,
      englishScore,
      fdeScore,
      practiceReadinessPct,
      lastPracticedAt: sessions[0]?.at
    };
  }

  function computeCombinedReadiness() {
    const practice = computePracticeMetrics();
    const studyPct = Number(bridgeSnapshot?.studyProgress?.study_readiness_pct || 0);
    const combined = studyPct > 0 || practice.practiceReadinessPct > 0
      ? Math.round(studyPct * 0.5 + practice.practiceReadinessPct * 0.5)
      : 0;
    return { studyPct, practicePct: practice.practiceReadinessPct, combined, practice };
  }

  async function syncToBridge() {
    if (!window.cloud?.saveBridge) return false;
    try {
      const interviews = getInterviews();
      const practice = computePracticeMetrics();
      await window.cloud.saveBridge({
        interviews,
        interviewPractice: practice
      });
      return true;
    } catch (err) {
      console.warn("[interview-studio] bridge sync:", err.message);
      return false;
    }
  }

  function buildGoogleCalendarUrl(iv) {
    const dt = (iv.date || "").replace(/-/g, "");
    const tm = (iv.time || "10:00").replace(":", "") + "00";
    const start = `${dt}T${tm}`;
    const endHour = String(Math.min(23, Number((iv.time || "10:00").split(":")[0]) + 1)).padStart(2, "0");
    const endMin = (iv.time || "10:00").split(":")[1] || "00";
    const end = `${dt}T${endHour}${endMin}00`;
    const title = encodeURIComponent(`Entrevista: ${iv.role} @ ${iv.company}`);
    const details = encodeURIComponent(
      `Tipo: ${iv.type} | Idioma: ${iv.language.toUpperCase()}\nTópicos: ${(iv.topics || []).join(", ")}\n${iv.notes || ""}\nPreparo sincronizado no StudyFlow + Career Studio.`
    );
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${start}/${end}&details=${details}`;
  }

  function exportInterviewsIcs() {
    const list = getInterviews();
    if (!list.length) {
      if (typeof window.toast === "function") window.toast("Agende ao menos uma entrevista para exportar o .ics.", "warn");
      return;
    }
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Career Studio//Interviews//PT"
    ];
    list.forEach((iv) => {
      const dt = (iv.date || "").replace(/-/g, "");
      const [h = "10", m = "00"] = (iv.time || "10:00").split(":");
      const endH = String(Math.min(23, Number(h) + 1)).padStart(2, "0");
      lines.push("BEGIN:VEVENT");
      lines.push(`UID:${iv.id}@career-studio`);
      lines.push(`DTSTART:${dt}T${h}${m}00`);
      lines.push(`DTEND:${dt}T${endH}${m}00`);
      lines.push(`SUMMARY:Entrevista ${iv.role} @ ${iv.company}`);
      lines.push(`DESCRIPTION:Tipo: ${iv.type} | Idioma: ${iv.language} | Topicos: ${(iv.topics || []).join(", ")}`);
      lines.push("END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "career-studio-entrevistas.ics";
    a.click();
    URL.revokeObjectURL(url);
  }

  function analyzeTranscript(text, question, durationSec) {
    const clean = String(text || "").trim();
    const words = clean ? clean.split(/\s+/).filter(Boolean) : [];
    const wordCount = words.length;
    const mins = Math.max(durationSec / 60, 0.25);
    const wpm = Math.round(wordCount / mins);
    const fillerRe = question.lang === "en-US" ? FILLERS_EN : FILLERS_PT;
    const fillers = (clean.match(fillerRe) || []).length;
    const lower = clean.toLowerCase();
    const matchedKeywords = question.keywords.filter((k) => lower.includes(k.toLowerCase()));
    const kwPct = Math.round((matchedKeywords.length / Math.max(1, question.keywords.length)) * 100);
    const lengthScore = wordCount >= 65 && wordCount <= 260 ? 100 : wordCount >= 35 ? 72 : wordCount > 10 ? 45 : 15;
    const paceScore = wpm >= 105 && wpm <= 165 ? 100 : wpm >= 80 && wpm <= 190 ? 78 : 55;
    const fillerPenalty = Math.min(25, fillers * 5);
    const score = Math.max(10, Math.min(100, Math.round(kwPct * 0.45 + lengthScore * 0.35 + paceScore * 0.2 - fillerPenalty)));

    const tips = [];
    if (wordCount < 50) tips.push("Resposta curta demais: aprofunde o contexto técnico e o impacto mensurável (números, latência, escala).");
    if (fillers > 2) tips.push(`Detectamos ${fillers} palavras de preenchimento (um/like/tipo/né). Faça pausas silenciosas de 1s para soar mais sênior.`);
    if (matchedKeywords.length < 3) {
      const missing = question.keywords.filter((k) => !matchedKeywords.includes(k)).slice(0, 4);
      tips.push(`Inclua vocabulário técnico-chave: ${missing.join(", ")}.`);
    }
    if (question.lang === "en-US") {
      tips.push("Dica de Inglês Técnico: use verbos de impacto em inglês ('architected', 'reduced p95 latency by...', 'aligned with stakeholders', 'shipped to production').");
    }

    return { wordCount, wpm, fillers, matchedKeywords, score, tips, durationSec: Math.round(durationSec) };
  }

  function updateNavBadge() {
    const badge = document.getElementById("interviewsNavCount");
    const count = getInterviews().length;
    if (badge) badge.textContent = count > 0 ? String(count) : "";
  }

  function render() {
    const mount = document.getElementById("interviewStudioMount");
    if (!mount) return;
    updateNavBadge();

    const { studyPct, practicePct, combined, practice } = computeCombinedReadiness();
    const interviews = getInterviews();
    const q = QUESTION_BANK.find((item) => item.id === selectedQuestionId) || QUESTION_BANK[0];
    const bridgeConfigured = Boolean(window.cloud?.hasBridgeKey?.());
    const prepPlans = bridgeSnapshot?.interviewPrepPlans || {};

    mount.innerHTML = `
      <!-- Ponte Firebase (chave oculta por segurança) -->
      <div class="bridge-banner">
        <div>
          <strong>Ponte Firebase (Career Studio ↔ StudyFlow)</strong>
          <span class="dev-pill ${bridgeConfigured ? "" : "rose"}" style="margin-left:6px">${bridgeConfigured ? "✓ Chave privada configurada" : "Chave privada não configurada"}</span><br>
          <span class="muted">Sincronização privada entre seus dois apps usando uma chave secreta salva apenas no seu navegador.</span>
        </div>
        <details style="min-width:240px">
          <summary style="cursor:pointer;font-size:12.5px;font-weight:600">Configurar chave privada</summary>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:8px">
            <input type="password" id="bridgeKeyInput" class="bridge-key-input" autocomplete="off" placeholder="Cole sua chave privada (≥ 24 chars)" aria-label="Chave privada da ponte Firebase">
            <button type="button" id="btnGenBridgeKey" class="btn btn-ghost btn-sm" title="Gera uma chave aleatória forte e copia para a área de transferência">Gerar chave</button>
            <button type="button" id="btnSaveBridgeKey" class="btn btn-secondary btn-sm">Salvar</button>
          </div>
        </details>
      </div>

      <!-- Prontidão Combinada -->
      <div class="readiness-grid">
        <div class="readiness-card highlight">
          <span class="muted" style="font-size:12px">Prontidão Combinada Real</span>
          <div class="readiness-value">${combined}%</div>
          <div class="readiness-bar"><span style="width:${combined}%"></span></div>
          <small class="muted">50% Estudos (StudyFlow) + 50% Prática em Áudio (ATS)</small>
        </div>
        <div class="readiness-card">
          <span class="muted" style="font-size:12px">Estudos &amp; System Design (StudyFlow)</span>
          <div class="readiness-value">${studyPct}%</div>
          <div class="readiness-bar"><span style="width:${studyPct}%"></span></div>
          <small class="muted">${studyPct > 0 ? "Sincronizado via Firebase Bridge" : "Abra o StudyFlow para enviar seu progresso"}</small>
        </div>
        <div class="readiness-card">
          <span class="muted" style="font-size:12px">Treino de Entrevista &amp; Inglês (ATS)</span>
          <div class="readiness-value">${practicePct}%</div>
          <div class="readiness-bar"><span style="width:${practicePct}%"></span></div>
          <small class="muted">${practice.sessionsCount} respostas gravadas · Inglês: ${practice.englishScore}%</small>
        </div>
      </div>

      <!-- Agenda de Entrevistas -->
      <div class="card" style="margin-bottom:16px">
        <div class="cv-versions-head">
          <div>
            <h2 class="card-title">Agenda de Entrevistas (Google Calendar + Preparo no StudyFlow)</h2>
            <p class="card-sub">Cadastre uma entrevista marcada: ela gera o link do Google Calendar e envia os tópicos ao StudyFlow para montar sua revisão.</p>
          </div>
        </div>
        <form id="interviewScheduleForm" style="margin-top:12px">
          <div class="grid-3">
            <div class="form-group"><label for="ivCompany">Empresa</label><input id="ivCompany" required placeholder="Ex.: Vercel, Stone, Blip"></div>
            <div class="form-group"><label for="ivRole">Vaga / Cargo</label><input id="ivRole" required placeholder="Ex.: Forward Deployed Engineer"></div>
            <div class="form-group"><label for="ivDate">Data</label><input id="ivDate" type="date" required></div>
            <div class="form-group"><label for="ivTime">Horário</label><input id="ivTime" type="time" value="10:00"></div>
            <div class="form-group">
              <label for="ivType">Tipo de Entrevista</label>
              <select id="ivType">
                <option value="hr">Recruiter Screen / RH</option>
                <option value="tech">Técnica / Full Stack</option>
                <option value="system_design">System Design</option>
                <option value="fde_ai">FDE / Applied AI</option>
                <option value="live_coding">Live Coding</option>
                <option value="behavioral_en">Behavioral em Inglês</option>
                <option value="final">Final / Hiring Manager</option>
              </select>
            </div>
            <div class="form-group">
              <label for="ivLang">Idioma</label>
              <select id="ivLang">
                <option value="en">Inglês (EN)</option>
                <option value="pt">Português (PT-BR)</option>
                <option value="es">Espanhol (ES)</option>
              </select>
            </div>
          </div>
          <div class="grid-2" style="margin-top:8px">
            <div class="form-group"><label for="ivTopics">Tópicos / Stack para o StudyFlow revisar (separados por vírgula)</label><input id="ivTopics" placeholder="Ex.: System Design, RAG, TypeScript, AWS, Behavioral STAR"></div>
            <div class="form-group"><label for="ivNotes">Observações / Link da vaga</label><input id="ivNotes" placeholder="Link da call ou notas do recrutador"></div>
          </div>
          <div style="margin-top:10px;display:flex;justify-content:flex-end">
            <button type="submit" class="btn btn-primary btn-sm">+ Agendar entrevista &amp; enviar ao StudyFlow</button>
          </div>
        </form>

        <div style="margin-top:14px">
          ${
            interviews.length === 0
              ? `<p class="muted" style="font-size:13px">Nenhuma entrevista agendada ainda. Assim que você agendar uma, o StudyFlow cria automaticamente a lista de revisão.</p>`
              : interviews
                  .map((iv) => {
                    const prep = prepPlans[iv.id];
                    return `
                    <div class="interview-q-card" style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center">
                      <div>
                        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                          <strong>${esc(iv.role)} @ ${esc(iv.company)}</strong>
                          <span class="dev-pill rose">${esc(iv.type)}</span>
                          <span class="dev-pill">${esc(iv.language.toUpperCase())}</span>
                          ${prep ? `<span class="dev-pill">Revisão StudyFlow: ${prep.studyReadinessPct}%</span>` : `<span class="muted" style="font-size:11.5px">Aguardando revisão no StudyFlow</span>`}
                        </div>
                        <div class="muted" style="font-size:12.5px;margin-top:4px">
                          📅 ${esc(iv.date)} às ${esc(iv.time || "10:00")} · Tópicos: ${esc((iv.topics || []).join(", ") || "Geral")}
                        </div>
                      </div>
                      <div style="display:flex;gap:6px;flex-wrap:wrap">
                        <a href="${buildGoogleCalendarUrl(iv)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">+ Google Calendar</a>
                        <button type="button" class="btn btn-ghost btn-sm" data-del-iv="${esc(iv.id)}">Remover</button>
                      </div>
                    </div>`;
                  })
                  .join("")
          }
        </div>
      </div>

      <!-- Simulador de Entrevista com Áudio -->
      <div class="card">
        <div class="cv-versions-head">
          <div>
            <h2 class="card-title">Treino de Entrevista com Áudio (Inglês Técnico &amp; PT-BR)</h2>
            <p class="card-sub">Escolha uma pergunta, grave sua resposta falando em voz alta e receba transcrição ao vivo, ritmo (WPM), detecção de vícios de linguagem e aderência técnica.</p>
          </div>
          <span class="dev-pill">${esc(q.lang)}</span>
        </div>

        <div class="facet-chips" style="margin:10px 0 12px">
          ${QUESTION_BANK.map(
            (item) => `<button type="button" class="chip ${item.id === q.id ? "active" : ""}" data-q-id="${esc(item.id)}">${esc(item.category)}</button>`
          ).join("")}
        </div>

        <div class="interview-q-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <span class="dev-pill rose">${esc(q.category)}</span>
            <span class="muted" style="font-size:12px">Dificuldade: ${esc(q.difficulty)}</span>
          </div>
          <div class="interview-q-text">${esc(q.question)}</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">
            ${q.hints.map((h) => `<span class="dev-pill">💡 ${esc(h)}</span>`).join("")}
          </div>
        </div>

        <div class="audio-recorder-box">
          <div class="audio-controls-row">
            <button type="button" id="btnToggleRec" class="btn ${isRecording ? "btn-danger-ghost" : "btn-primary"}">
              ${isRecording ? "⏹ Parar gravação & analisar" : "🎙️ Gravar resposta em áudio"}
            </button>
            <button type="button" id="btnAnalyzeManual" class="btn btn-secondary btn-sm">Analisar texto digitado/transcrito</button>
            ${isRecording ? `<span class="rec-indicator"><span class="rec-dot"></span>Gravando (${esc(q.lang)})… fale claramente!</span>` : ""}
          </div>

          ${recordedAudioUrl ? `<audio controls src="${recordedAudioUrl}" style="width:100%"></audio>` : ""}

          <div class="form-group">
            <label for="interviewTranscript">Transcrição ao vivo (ou digite/ajuste sua resposta em ${esc(q.lang)})</label>
            <textarea id="interviewTranscript" rows="5" placeholder="Clique em Gravar resposta em áudio para transcrever sua fala automaticamente (Chrome/Edge) ou escreva sua resposta para treinar inglês técnico...">${esc(liveTranscript)}</textarea>
          </div>

          ${
            lastAnalysis
              ? `<div class="feedback-panel">
                  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
                    <strong>Score da Resposta: ${lastAnalysis.score}/100</strong>
                    <span class="dev-pill">${lastAnalysis.wordCount} palavras · ${lastAnalysis.wpm} WPM · ${lastAnalysis.fillers} fillers</span>
                  </div>
                  <div><strong>Termos técnicos usados:</strong> ${esc(lastAnalysis.matchedKeywords.join(", ") || "Nenhum termo-chave detectado ainda")}</div>
                  <ul style="margin-left:18px;line-height:1.6">
                    ${lastAnalysis.tips.map((tip) => `<li>${esc(tip)}</li>`).join("")}
                  </ul>
                </div>`
              : ""
          }
        </div>
      </div>

      <!-- Post-Interview Feedback & Remediation Loop -> StudyFlow -->
      <div class="card" style="margin-top:16px">
        <div class="cv-versions-head">
          <div>
            <h2 class="card-title">Reflexão Pós-Entrevista &amp; Remediação Automática no StudyFlow</h2>
            <p class="card-sub">Registre perguntas reais e pontos fracos de uma entrevista concluída para gerar um objetivo de estudo de remediação no StudyFlow.</p>
          </div>
        </div>
        <form id="postInterviewForm" style="margin-top:12px">
          <div class="grid-2">
            <div class="form-group"><label for="piCompany">Empresa &amp; Cargo</label><input id="piCompany" required placeholder="Ex.: Vercel — Software Engineer"></div>
            <div class="form-group"><label for="piWeakTopics">Tópicos que travaram ou faltou profundidade (vírgula)</label><input id="piWeakTopics" required placeholder="Ex.: Kubernetes, AWS SQS, System Design caching"></div>
          </div>
          <div class="form-group"><label for="piNotes">Perguntas feitas &amp; feedback recebido</label><textarea id="piNotes" rows="2" placeholder="O que perguntaram? O que você responderia diferente?"></textarea></div>
          <div style="display:flex;justify-content:flex-end;margin-top:8px">
            <button type="submit" class="btn btn-primary btn-sm">Salvar reflexão &amp; enviar remediação ao StudyFlow</button>
          </div>
        </form>
      </div>
    `;

    bindEvents(mount, q);
  }

  function bindEvents(mount, q) {
    mount.querySelector("#btnGenBridgeKey")?.addEventListener("click", async () => {
      if (!window.cloud?.generateBridgeKey) return;
      const freshKey = window.cloud.generateBridgeKey();
      const input = mount.querySelector("#bridgeKeyInput");
      if (input) input.value = freshKey;
      try {
        await navigator.clipboard.writeText(freshKey);
        if (typeof window.toast === "function") {
          window.toast("Nova chave privada gerada e copiada! Clique em Salvar e cole a mesma chave no StudyFlow.", "ok");
        }
      } catch {
        if (typeof window.toast === "function") window.toast("Nova chave gerada no campo. Clique em Salvar.", "ok");
      }
    });

    mount.querySelector("#btnSaveBridgeKey")?.addEventListener("click", () => {
      const val = mount.querySelector("#bridgeKeyInput")?.value || "";
      try {
        window.cloud?.setBridgeKey(val);
        startBridgeWatcher();
        syncToBridge();
        if (typeof window.toast === "function") window.toast("Chave privada salva e sincronizada!", "ok");
        render();
      } catch (err) {
        if (typeof window.toast === "function") window.toast(err.message, "err");
      }
    });

    mount.querySelector("#interviewScheduleForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const company = mount.querySelector("#ivCompany")?.value.trim();
      const role = mount.querySelector("#ivRole")?.value.trim();
      const date = mount.querySelector("#ivDate")?.value;
      const time = mount.querySelector("#ivTime")?.value || "10:00";
      const type = mount.querySelector("#ivType")?.value || "tech";
      const language = mount.querySelector("#ivLang")?.value || "en";
      const topics = (mount.querySelector("#ivTopics")?.value || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const notes = mount.querySelector("#ivNotes")?.value.trim() || "";
      if (!company || !role || !date) return;

      const list = getInterviews();
      list.unshift({
        id: `iv-${Date.now()}`,
        company,
        role,
        date,
        time,
        type,
        language,
        topics,
        notes,
        createdAt: new Date().toISOString()
      });
      saveJson(INTERVIEWS_KEY, list);
      await syncToBridge();
      if (typeof window.toast === "function") window.toast("Entrevista agendada e enviada ao StudyFlow!", "ok");
      render();
    });

    mount.querySelector("#postInterviewForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const companyRole = mount.querySelector("#piCompany")?.value.trim();
      const weakRaw = mount.querySelector("#piWeakTopics")?.value.trim();
      const notes = mount.querySelector("#piNotes")?.value.trim() || "";
      if (!companyRole || !weakRaw) return;
      const topics = weakRaw.split(",").map((s) => s.trim()).filter(Boolean);
      const history = loadJson("cs_post_interview_feedback_v1", []);
      history.unshift({
        id: `pi-${Date.now()}`,
        companyRole,
        topics,
        notes,
        at: new Date().toISOString()
      });
      saveJson("cs_post_interview_feedback_v1", history.slice(0, 30));
      if (window.cloud?.upsertLearningObjective) {
        await window.cloud.upsertLearningObjective({
          id: `obj-remediation-${Date.now()}`,
          title: `Remediação pós-entrevista (${companyRole}): ${topics.join(", ")}`,
          skillIds: topics.map((t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "_")),
          sourceType: "post_interview_remediation",
          priority: "critical",
          notes
        });
      }
      if (typeof window.toast === "function") {
        window.toast("Reflexão salva e objetivo de remediação enviado ao StudyFlow!", "ok");
      }
      e.target.reset();
    });

    mount.querySelectorAll("[data-del-iv]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-del-iv");
        saveJson(INTERVIEWS_KEY, getInterviews().filter((iv) => iv.id !== id));
        await syncToBridge();
        render();
      });
    });

    mount.querySelectorAll("[data-q-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedQuestionId = btn.getAttribute("data-q-id");
        liveTranscript = "";
        lastAnalysis = null;
        recordedAudioUrl = null;
        render();
      });
    });

    mount.querySelector("#interviewTranscript")?.addEventListener("input", (e) => {
      liveTranscript = e.target.value;
    });

    mount.querySelector("#btnToggleRec")?.addEventListener("click", () => {
      if (isRecording) stopRecording(q);
      else startRecording(q);
    });

    mount.querySelector("#btnAnalyzeManual")?.addEventListener("click", () => {
      liveTranscript = mount.querySelector("#interviewTranscript")?.value || "";
      finishAnalysis(q, Math.max(recDurationSec, 45));
    });
  }

  async function startRecording(q) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunks = [];
      mediaRecorder = new MediaRecorder(stream);
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunks.push(e.data);
      };
      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunks, { type: "audio/webm" });
        if (recordedAudioUrl) URL.revokeObjectURL(recordedAudioUrl);
        recordedAudioUrl = URL.createObjectURL(blob);
        stream.getTracks().forEach((t) => t.stop());
        render();
      };
      mediaRecorder.start();
      isRecording = true;
      recStartTs = Date.now();
      liveTranscript = "";

      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SR) {
        recognition = new SR();
        recognition.lang = q.lang;
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.onresult = (event) => {
          let text = "";
          for (let i = 0; i < event.results.length; i++) {
            text += event.results[i][0].transcript + " ";
          }
          liveTranscript = text.trim();
          const ta = document.getElementById("interviewTranscript");
          if (ta) ta.value = liveTranscript;
        };
        recognition.onerror = () => {};
        recognition.start();
      }
      render();
    } catch (err) {
      if (typeof window.toast === "function") {
        window.toast("Permita acesso ao microfone no navegador para gravar sua entrevista.", "err");
      }
    }
  }

  function stopRecording(q) {
    isRecording = false;
    recDurationSec = Math.max(5, (Date.now() - recStartTs) / 1000);
    try {
      recognition?.stop();
    } catch {
      // ignore
    }
    try {
      mediaRecorder?.stop();
    } catch {
      // ignore
    }
    finishAnalysis(q, recDurationSec);
  }

  async function finishAnalysis(q, durationSec) {
    lastAnalysis = analyzeTranscript(liveTranscript, q, durationSec);
    const practice = getPractice();
    practice.sessions = [
      {
        questionId: q.id,
        category: q.category,
        lang: q.lang,
        score: lastAnalysis.score,
        wordCount: lastAnalysis.wordCount,
        wpm: lastAnalysis.wpm,
        at: new Date().toISOString()
      },
      ...(practice.sessions || [])
    ].slice(0, 50);
    practice.byQuestion = { ...(practice.byQuestion || {}), [q.id]: lastAnalysis.score };
    saveJson(PRACTICE_KEY, practice);
    await syncToBridge();
    render();
  }

  function startBridgeWatcher() {
    if (bridgeUnsub) {
      try {
        bridgeUnsub();
      } catch {
        // ignore
      }
    }
    if (window.cloud?.watchBridge) {
      bridgeUnsub = window.cloud.watchBridge((data) => {
        if (data) {
          bridgeSnapshot = data;
          saveJson(BRIDGE_CACHE_KEY, data);
          render();
        }
      });
    }
  }

  function init() {
    document.getElementById("btnExportInterviewsIcs")?.addEventListener("click", exportInterviewsIcs);
    document.getElementById("btnSyncBridgeNow")?.addEventListener("click", async () => {
      const ok = await syncToBridge();
      if (typeof window.toast === "function") {
        window.toast(ok ? "Sincronizado em tempo real com o StudyFlow!" : "Ponte Firebase indisponível offline.", ok ? "ok" : "warn");
      }
    });

    if (window.cloud?.enabled) {
      startBridgeWatcher();
    } else {
      window.addEventListener("cloud-ready", () => {
        startBridgeWatcher();
        syncToBridge();
      });
    }
    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
