// =============================================================================
// Career Studio — Career Hub:
// 1. Guia Campo-a-Campo por plataforma (LinkedIn, Gupy, GeekHunter, Revelo, Hired, Andela, Cord, Turing)
// 2. Planilha de Recrutadores & integração LinkedIn Auto-Connect Pro
// 3. 42 Empresas 100% Remotas (organizadas por setor)
// 4. Formulário 1:1 para extensão de currículo (curriculo.html)
// 5. Tendências 2027/2028 (FDE, AI Engineer) + Playbook Coders + Guia Claude
// =============================================================================
(() => {
  const RECRUITERS_KEY = "cs_recruiters_list_v1";
  const EXT_FORM_KEY = "cs_ext_curriculo_form_v1";

  const REMOTE_COMPANIES = [
    {
      cat: "🏦 Bancos, pagamentos e cooperativas",
      items: [
        { name: "Cora", url: "https://lnkd.in/dmCeBXjv" },
        { name: "Neon", url: "https://lnkd.in/d2k_9ysY" },
        { name: "Stone", url: "https://www.stone.com.br/" },
        { name: "PicPay", url: "https://picpay.com/" },
        { name: "Asaas", url: "https://asaas.gupy.io/" },
        { name: "Cappta", url: "https://www.cappta.com.br/" },
        { name: "Méliuz", url: "https://www.meliuz.com.br/" },
        { name: "Sicredi", url: "https://sicredi.gupy.io/" },
        { name: "Unicred", url: "https://lnkd.in/dvR8VsiP" },
        { name: "Central Ailos", url: "https://www.ailos.coop.br/" }
      ]
    },
    {
      cat: "💼 Seguros, benefícios, RH e serviços",
      items: [
        { name: "Bancorbrás", url: "https://lnkd.in/d9ZavSG9" },
        { name: "Caju", url: "https://www.caju.com.br/" },
        { name: "Wellhub", url: "https://wellhub.com/pt-br/" },
        { name: "Sólides", url: "https://solides.com.br/" },
        { name: "Brivia", url: "https://www.brivia.com.br/" },
        { name: "V4 Company", url: "https://v4company.com/" },
        { name: "Contabilizei", url: "https://lnkd.in/dFHjC8b9" },
        { name: "Jusbrasil", url: "https://lnkd.in/dqTBzs25" }
      ]
    },
    {
      cat: "💻 Tecnologia e software",
      items: [
        { name: "Zenvia", url: "https://lnkd.in/d3pk85HN" },
        { name: "Conta Azul", url: "https://contaazul.com/" },
        { name: "RD Station", url: "https://www.rdstation.com/" },
        { name: "LWSA", url: "https://www.lwsa.tech/" },
        { name: "Bemobi", url: "https://www.bemobi.com.br/" },
        { name: "Clicksign", url: "https://clicksign.gupy.io/" },
        { name: "TecnoSpeed", url: "https://tecnospeed.com.br/" },
        { name: "VExpenses", url: "https://vexpenses.com.br/" },
        { name: "Stefanini", url: "https://lnkd.in/dFJHwH3R" },
        { name: "FCamara", url: "https://fcamara.com/" },
        { name: "Starian", url: "https://lnkd.in/djSiN6C5" },
        { name: "Objective", url: "https://lnkd.in/d7bEMD_k" },
        { name: "Aurum Software", url: "https://www.aurum.com.br/" },
        { name: "Blip", url: "https://www.blip.ai/" }
      ]
    },
    {
      cat: "🏭 Indústria, saúde, energia e outros",
      items: [
        { name: "Grupo Boticário", url: "https://lnkd.in/divNJhWH" },
        { name: "Localiza", url: "https://www.localiza.com/" },
        { name: "Libbs", url: "https://www.libbs.com.br/" },
        { name: "Dasa", url: "https://dasa.com.br/" },
        { name: "Raízen", url: "https://www.raizen.com.br/" },
        { name: "V.tal", url: "https://www.vtal.com/" },
        { name: "Seazone", url: "https://seazone.com.br/" }
      ]
    },
    {
      cat: "📚 Educação",
      items: [
        { name: "YDUQS", url: "https://www.yduqs.com.br/" },
        { name: "Bernoulli Educação", url: "https://lnkd.in/dh7pW5Ck" },
        { name: "SOMOS Educação", url: "https://lnkd.in/dyqPu9sH" },
        { name: "Gran Cursos Online", url: "https://lnkd.in/dKGWezjS" }
      ]
    }
  ];

  const PLATFORM_GUIDES = [
    {
      id: "linkedin",
      name: "LinkedIn (Perfil Global + Busca de Recrutadores)",
      badge: "Prioridade Máxima",
      fields: [
        {
          field: "Headline (EN — para gringa)",
          value: "Full Stack & AI Application Engineer | TypeScript, React, Node.js, Python, AWS | Building Production SaaS & LLM Workflows"
        },
        {
          field: "Headline (PT-BR — Brasil)",
          value: "Engenheira de Software Full Stack & IA Aplicada | TypeScript, React, Node.js, PHP, PostgreSQL, AWS & Cloud"
        },
        {
          field: "Sobre / About (EN)",
          value: "Software Engineer focused on shipping scalable web products, APIs, and applied AI/automation systems. Hands-on experience with TypeScript, React, Node.js, PHP/Moodle, Python, PostgreSQL, Redis, Docker, and AWS.\n\nWhat I bring:\n• End-to-end ownership from architecture & system design to production observability.\n• Strong product mindset (FDE / Forward Deployed & Customer-facing engineering).\n• Experience collaborating asynchronously with cross-functional teams.\n\nOpen to Remote International (USD Contractor / EOR) & Senior/Mid Full Stack, AI Engineer, or FDE roles."
        },
        {
          field: "Open to Work (Só Recrutadores)",
          value: "Cargos: Software Engineer, Full Stack Engineer, Forward Deployed Engineer, AI Application Engineer, Backend Engineer | Modalidade: Remoto | Locais: Brazil, United States (Remote), Europe (Remote), Latin America"
        },
        {
          field: "Seção Destaques (Featured)",
          value: "1) Portfólio ao vivo + GitHub fixado | 2) Case técnico com métricas (arquitetura + impacto) | 3) Currículo ATS em Inglês (PDF) atualizado"
        },
        {
          field: "Top Skills (Fixar as 3 primeiras)",
          value: "TypeScript · React.js · Node.js · System Design · AWS · PostgreSQL · Python · LLM Integration · Docker · CI/CD"
        }
      ]
    },
    {
      id: "geekhunter",
      name: "GeekHunter (Empresas te encontram)",
      badge: "Brasil Tech",
      fields: [
        { field: "Resumo / Bio", value: "Engenheira Full Stack com experiência em produção em React, TypeScript, Node.js, PHP, PostgreSQL e Cloud (AWS/Docker). Foco em entregas rápidas, arquitetura limpa e automação com IA." },
        { field: "Stack Principal", value: "TypeScript, React, Node.js, PostgreSQL, Docker, AWS, Python, PHP" },
        { field: "Regime & Modelo", value: "100% Remoto | PJ ou CLT | Resposta rápida a convites (mantém ranking alto)" }
      ]
    },
    {
      id: "revelo",
      name: "Revelo (Recrutamento Ativo — EUA/LATAM)",
      badge: "USD Remoto",
      fields: [
        { field: "Primary Role", value: "Full Stack Software Engineer / AI Application Engineer" },
        { field: "English Level", value: "Fluent / Advanced Technical English (prepare-se no Simulador de Áudio antes do assessment!)" },
        { field: "Experience Summary", value: "Highlight production systems, APIs, cloud deployments, measurable impact (latency, conversion, automation hours saved) and async communication." }
      ]
    },
    {
      id: "hired",
      name: "Hired (Empresas se candidatam a você)",
      badge: "Salário Visível",
      fields: [
        { field: "Desired Roles", value: "Full Stack Engineer, Backend Engineer, Forward Deployed Engineer (FDE), AI Engineer" },
        { field: "Work Preference", value: "Remote (LATAM / Americas Timezone Overlap — UTC-3)" },
        { field: "Pitch curto", value: "Product-minded Full Stack & AI Engineer who ships reliable web apps, data pipelines, and LLM integrations end-to-end." }
      ]
    },
    {
      id: "andela",
      name: "Andela (LATAM → Empresas Americanas)",
      badge: "Global",
      fields: [
        { field: "Core Stack", value: "TypeScript, React, Node.js, Python, PostgreSQL, AWS, Docker" },
        { field: "Assessment Prep", value: "Pratique algoritmos + System Design no StudyFlow e faça 3 rodadas de áudio em inglês no Simulador antes do screening." }
      ]
    },
    {
      id: "cord",
      name: "Cord (Fale direto com CTO / Hiring Manager)",
      badge: "Sem Triagem RH",
      fields: [
        { field: "Direct Message Template (EN)", value: "Hi {{name}}, I saw your team is scaling {{company}}'s platform. I'm a Full Stack & AI Engineer (TypeScript, React, Node.js, Python, AWS) based in Brazil (UTC-3, full US overlap). Recently built production SaaS & LLM workflows — would love to share how I can help ship faster. Open to a quick 15-min chat?" },
        { field: "Headline", value: "Full Stack & Applied AI Engineer · TypeScript / React / Node / Python / AWS · UTC-3" }
      ]
    },
    {
      id: "turing",
      name: "Turing (Projetos Remotos EUA)",
      badge: "Aprovação Técnica",
      fields: [
        { field: "Skill Quizzes Prioritários", value: "React, TypeScript, Node.js, Python, SQL/PostgreSQL, System Design" },
        { field: "Profile Bio (EN)", value: "Full Stack Engineer with strong backend, cloud, and AI integration skills. Experienced in owning features from design docs to CI/CD production." }
      ]
    },
    {
      id: "gupy",
      name: "Gupy (Empresas BR & Remotas)",
      badge: "ATS BR",
      fields: [
        { field: "Apresente-se", value: "Engenheira de Software Full Stack com foco em TypeScript, React, Node.js, PHP, Python e Cloud (AWS/Docker). Experiência em sistemas críticos em produção, integrações com APIs/IA e arquitetura escalável." },
        { field: "Regra de Ouro Gupy", value: "Use exatamente os mesmos títulos de cargo, datas e palavras-chave do currículo DOCX enviado; revise os campos importados automaticamente." }
      ]
    }
  ];

  const TRENDS_2027 = [
    {
      role: "Forward Deployed Engineer (FDE)",
      demand: "Explosão 2026–2028",
      why: "Empresas de IA e SaaS B2B (Palantir, OpenAI, Anthropic, Scale, startups YC) contratam engenheiros que entendem o cliente, prototipam rápido e colocam soluções em produção ponta a ponta.",
      keywords: ["Forward Deployed Engineer", "Customer-Facing Engineering", "Rapid Prototyping", "Full Stack + AI", "APIs & Integrations", "Production Ownership"],
      howToWin: "Mostre que você une código forte + visão de produto + comunicação clara em inglês + capacidade de resolver problemas ambíguos direto com stakeholders."
    },
    {
      role: "AI Application / Agentic Systems Engineer",
      demand: "Alta prioridade 2027/28",
      why: "O mercado migrou de demos de chat para agentes com tool-calling, RAG avaliado (evals), observabilidade de LLMs e automação de workflows reais.",
      keywords: ["LLM Integration", "RAG", "Agentic Workflows", "Evals & Guardrails", "Structured Outputs", "Vector DB", "Python + TypeScript"],
      howToWin: "Destaque projetos reais com IA em produção (como este Career Studio com Gemini + validação anti-alucinação) e métricas de latência/custo."
    },
    {
      role: "Full Stack + Cloud / Platform Engineer",
      demand: "Base sólida global",
      why: "Times enxutos remotos preferem devs que dominam front (React/TS), back (Node/Python/PHP), banco (Postgres/Redis) e deploy/observabilidade (AWS/Docker/CI/CD).",
      keywords: ["TypeScript", "React", "Node.js", "PostgreSQL", "Docker", "AWS", "CI/CD", "System Design"],
      howToWin: "Combine sua experiência real em produção com os módulos de System Design e Cloud (Pós FIAP + StudyFlow)."
    }
  ];

  const CODERS_PLAYBOOK = [
    {
      title: "1. Posicionamento Global (Inglês desde o minuto 1)",
      text: "Tenha LinkedIn bilíngue (título + experiências em inglês) e currículo ATS 1 página em inglês. Empresas de fora filtram por 'Full Stack Engineer', 'Software Engineer' e 'UTC-3 / Americas overlap'."
    },
    {
      title: "2. Foco em Overlap de Fuso (UTC-3 = ouro para EUA)",
      text: "Brasileiros têm 4–6h de sobreposição com US East/Central. Sempre cite 'Brazil (UTC-3 — full US EST/CST overlap, Contractor/PJ ready)' nas aplicações e mensagens."
    },
    {
      title: "3. Cold Outreach para Hiring Managers (não só Easy Apply)",
      text: "A cada vaga boa, encontre o Engineering Manager ou CTO no LinkedIn e mande uma nota curta (<= 280 chars) citando 1 stack da vaga + 1 resultado concreto seu. Use o Auto-Connect com moderação (15–25/dia)."
    },
    {
      title: "4. Entrevistas em Inglês: Clareza > Sotaque",
      text: "Recrutadores internacionais não buscam sotaque nativo — buscam clareza estruturada (STAR: Situation, Task, Action, Result), raciocínio em voz alta no System Design e vocabulário técnico preciso."
    },
    {
      title: "5. Negociação em USD (Contractor / Deel / Remote.com)",
      text: "Pesquise faixas LATAM em USD (ex.: US$ 3.5k–6k Pleno / US$ 6k–9k+ Sênior dependendo da empresa). Nunca diga número sem antes perguntar: 'What is the budgeted range for this role for LATAM contractors?'"
    }
  ];

  const CLAUDE_GUIDE_POINTS = [
    { step: "Projetos & Contexto", desc: "Crie 1 Projeto por área (Carreira/Vagas, System Design, Inglês Técnico) com instruções fixas — nunca comece do zero toda vez." },
    { step: "Memória & Perfil", desc: "Salve seu perfil técnico, stack real, tom de voz e restrições ('nunca invente experiências') na memória/instruções do projeto." },
    { step: "Escolha do Modelo", desc: "Use modelos mais profundos para System Design, revisão arquitetural e mock interviews; modelos rápidos para rascunhos e formatação." },
    { step: "Reuso de Processos", desc: "Transforme tarefas repetitivas (adaptar CV, preparar entrevista por empresa, revisar inglês) em templates/prompts reutilizáveis." }
  ];

  let activeSubTab = "recruiters";

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function loadRecruiters() {
    try {
      const raw = localStorage.getItem(RECRUITERS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveRecruiters(list) {
    try {
      localStorage.setItem(RECRUITERS_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
  }

  function loadExtForm() {
    try {
      const raw = localStorage.getItem(EXT_FORM_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveExtForm(data) {
    try {
      localStorage.setItem(EXT_FORM_KEY, JSON.stringify(data));
    } catch {
      // ignore
    }
  }

  function copyText(text, label = "Copiado!") {
    navigator.clipboard?.writeText(text).then(() => {
      if (typeof window.toast === "function") window.toast(label, "ok");
    });
  }

  function parseSpreadsheetText(text) {
    const lines = String(text || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const results = [];
    for (const line of lines) {
      const sep = line.includes("\t") ? "\t" : line.includes(";") ? ";" : ",";
      const cols = line.split(sep).map((c) => c.replace(/^"|"$/g, "").trim());
      const urlCol = cols.find((c) => /linkedin\.com\/in\//i.test(c));
      if (!urlCol) continue;
      const otherCols = cols.filter((c) => c !== urlCol);
      const name = otherCols[0] || urlCol.split("/in/")[1]?.replace(/\/$/, "").replace(/-/g, " ") || "Recrutador";
      const company = otherCols[1] || "";
      const role = otherCols[2] || "Tech Recruiter";
      results.push({
        id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name,
        company,
        role,
        url: urlCol.startsWith("http") ? urlCol : `https://${urlCol}`,
        status: "na_fila",
        addedAt: new Date().toISOString()
      });
    }
    return results;
  }

  // ---------------------------------------------------------------------------
  // 1. Guia Campo-a-Campo na aba Cadastros
  // ---------------------------------------------------------------------------
  function renderPlatformGuides() {
    const mount = document.getElementById("platformGuidesMount");
    if (!mount) return;
    let selectedId = mount.dataset.selectedGuide || "linkedin";
    const guide = PLATFORM_GUIDES.find((g) => g.id === selectedId) || PLATFORM_GUIDES[0];

    mount.innerHTML = `
      <div class="card" style="margin-bottom:16px">
        <div class="cv-versions-head">
          <div>
            <h2 class="card-title">Guia campo-a-campo para preencher cada site</h2>
            <p class="card-sub">Textos prontos para copiar e colar em cada campo (LinkedIn, GeekHunter, Revelo, Hired, Andela, Cord, Turing e Gupy).</p>
          </div>
          <span class="dev-pill rose">${esc(guide.badge)}</span>
        </div>
        <div class="facet-chips" style="margin:10px 0 12px">
          ${PLATFORM_GUIDES.map(
            (g) => `<button type="button" class="chip ${g.id === guide.id ? "active" : ""}" data-guide-id="${esc(g.id)}">${esc(g.name.split(" (")[0])}</button>`
          ).join("")}
        </div>
        <div>
          ${guide.fields
            .map(
              (f, idx) => `
            <div class="guide-field-row">
              <div class="guide-field-name">${esc(f.field)}</div>
              <div style="white-space:pre-wrap;font-size:13px;color:var(--text-2)">${esc(f.value)}</div>
              <button type="button" class="btn btn-ghost btn-sm" data-copy-guide="${idx}">Copiar</button>
            </div>`
            )
            .join("")}
        </div>
      </div>
    `;

    mount.querySelectorAll("[data-guide-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        mount.dataset.selectedGuide = btn.getAttribute("data-guide-id");
        renderPlatformGuides();
      });
    });

    mount.querySelectorAll("[data-copy-guide]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-copy-guide"));
        if (guide.fields[idx]) copyText(guide.fields[idx].value, `Campo "${guide.fields[idx].field}" copiado!`);
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 2. Career Hub (Recrutadores, 42 Remotas, Extensão, Tendências 2027/28, Coders/Claude)
  // ---------------------------------------------------------------------------
  function renderCareerHub() {
    const mount = document.getElementById("careerHubMount");
    if (!mount) return;

    const tabsHtml = `
      <div class="facet-chips" style="margin-bottom:14px" role="group" aria-label="Seções de Networking e Carreira">
        <button type="button" class="chip ${activeSubTab === "recruiters" ? "active" : ""}" data-ch-tab="recruiters">Recrutadores &amp; Auto-Connect</button>
        <button type="button" class="chip ${activeSubTab === "remote42" ? "active" : ""}" data-ch-tab="remote42">42 Empresas 100% Remotas</button>
        <button type="button" class="chip ${activeSubTab === "extform" ? "active" : ""}" data-ch-tab="extform">Extensão Currículo (curriculo.html)</button>
        <button type="button" class="chip ${activeSubTab === "trends" ? "active" : ""}" data-ch-tab="trends">Tendências 2027/28 (FDE &amp; IA)</button>
        <button type="button" class="chip ${activeSubTab === "coders" ? "active" : ""}" data-ch-tab="coders">Playbook Gringa (Coders) &amp; Claude</button>
      </div>
    `;

    let bodyHtml = "";
    if (activeSubTab === "recruiters") bodyHtml = renderRecruitersView();
    else if (activeSubTab === "remote42") bodyHtml = renderRemote42View();
    else if (activeSubTab === "extform") bodyHtml = renderExtFormView();
    else if (activeSubTab === "trends") bodyHtml = renderTrendsView();
    else bodyHtml = renderCodersClaudeView();

    mount.innerHTML = tabsHtml + bodyHtml;
    bindCareerHubEvents(mount);
  }

  function renderRecruitersView() {
    const list = loadRecruiters();
    const pendingUrls = list.filter((r) => r.status === "na_fila").map((r) => r.url);
    return `
      <div class="card">
        <div class="cv-versions-head">
          <div>
            <h2 class="card-title">Planilha de Recrutadores + LinkedIn Auto-Connect Pro</h2>
            <p class="card-sub">Cole linhas da sua planilha (Google Sheets / Excel) ou suba um CSV com links <code>linkedin.com/in/...</code> e exporte a fila pronta para a extensão Chrome em <code>auto-connect/auto-connect</code>.</p>
          </div>
          <span class="dev-pill">${list.length} recrutadores · ${pendingUrls.length} na fila</span>
        </div>

        <div class="grid-2" style="margin-top:12px">
          <div class="form-group">
            <label for="recPasteInput">Colar da planilha (Nome, Empresa, URL do LinkedIn) ou 1 URL por linha</label>
            <textarea id="recPasteInput" rows="5" placeholder="Maria Silva	Nubank	https://www.linkedin.com/in/maria-silva/&#10;John Doe	Vercel	https://www.linkedin.com/in/john-doe/"></textarea>
            <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
              <button type="button" id="btnImportRecPaste" class="btn btn-primary btn-sm">Importar lista</button>
              <label class="btn btn-secondary btn-sm" style="cursor:pointer">
                Subir CSV <input type="file" id="recCsvFile" accept=".csv,.tsv,.txt" hidden>
              </label>
              <button type="button" id="btnCopyAutoConnectUrls" class="btn btn-secondary btn-sm">Copiar URLs p/ Auto-Connect (${pendingUrls.length})</button>
              <button type="button" id="btnExportRecTsv" class="btn btn-ghost btn-sm">Exportar TSV</button>
            </div>
          </div>

          <div class="form-group">
            <label>Notas prontas para o campo “Mensagem Personalizada” do Auto-Connect (suporta <code>{{nome}}</code>)</label>
            <div style="display:flex;flex-direction:column;gap:8px">
              <div class="audio-recorder-box" style="padding:10px">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <strong style="font-size:12px">EN — International / FDE / Full Stack</strong>
                  <button type="button" class="btn btn-ghost btn-sm" data-copy-note="en">Copiar</button>
                </div>
                <small id="noteEnText" style="color:var(--text-2)">Hi {{nome}}, I'm Ana, a Full Stack & AI Engineer (TS, React, Node, Python, AWS) based in Brazil (UTC-3, US overlap). Would love to connect and follow your team's open roles!</small>
              </div>
              <div class="audio-recorder-box" style="padding:10px">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <strong style="font-size:12px">PT-BR — Tech Recruiter Brasil</strong>
                  <button type="button" class="btn btn-ghost btn-sm" data-copy-note="pt">Copiar</button>
                </div>
                <small id="notePtText" style="color:var(--text-2)">Oi {{nome}}, tudo bem? Sou Ana Letícia, Engenheira Full Stack & IA (React, TS, Node, Python, AWS). Adoraria me conectar para acompanhar as oportunidades de engenharia do seu time!</small>
              </div>
            </div>
          </div>
        </div>

        <details style="margin-top:12px;padding:10px;border:1px dashed var(--border-strong);border-radius:8px">
          <summary style="cursor:pointer;font-weight:600;font-size:13px">Como testar a extensão LinkedIn Auto-Connect Pro no Chrome (passo a passo seguro)</summary>
          <ol style="margin:8px 0 0 18px;font-size:12.5px;color:var(--text-2);line-height:1.7">
            <li>Abra <code>chrome://extensions/</code> no Google Chrome e ative o <strong>Modo do desenvolvedor</strong> (canto superior direito).</li>
            <li>Clique em <strong>Carregar sem compactação</strong> e selecione a pasta <code>ats-resume-generator-html\auto-connect\auto-connect</code>.</li>
            <li>Abra o Dashboard da extensão, clique acima em <strong>Copiar URLs p/ Auto-Connect</strong> e cole na fila da extensão.</li>
            <li><strong>Proteção anti-ban:</strong> comece testando com <strong>5 a 10 perfis</strong>, intervalo de <code>8 a 15s</code> e pausa automática a cada 5 envios.</li>
          </ol>
        </details>

        <div style="margin-top:14px;overflow-x:auto">
          ${
            list.length === 0
              ? `<p class="muted" style="font-size:13px">Nenhum recrutador importado ainda. Cole as linhas da sua planilha acima para organizar sua fila.</p>`
              : `<table class="recruiter-table">
                  <thead><tr><th>Recrutador</th><th>Empresa</th><th>Status</th><th>Link</th><th></th></tr></thead>
                  <tbody>
                    ${list
                      .map(
                        (r) => `
                      <tr>
                        <td><strong>${esc(r.name)}</strong><br><small class="muted">${esc(r.role || "")}</small></td>
                        <td>${esc(r.company || "—")}</td>
                        <td>
                          <select data-rec-status="${esc(r.id)}" style="font-size:12px;padding:4px 6px">
                            <option value="na_fila" ${r.status === "na_fila" ? "selected" : ""}>Na fila</option>
                            <option value="enviado" ${r.status === "enviado" ? "selected" : ""}>Convite enviado</option>
                            <option value="conectado" ${r.status === "conectado" ? "selected" : ""}>Conectado</option>
                            <option value="respondeu" ${r.status === "respondeu" ? "selected" : ""}>Respondeu</option>
                          </select>
                        </td>
                        <td><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">Abrir perfil</a></td>
                        <td><button type="button" class="btn btn-ghost btn-sm" data-rec-del="${esc(r.id)}">Remover</button></td>
                      </tr>`
                      )
                      .join("")}
                  </tbody>
                </table>`
          }
        </div>
      </div>
    `;
  }

  function renderRemote42View() {
    const query = (document.getElementById("remote42Search")?.value || "").toLowerCase();
    return `
      <div class="card">
        <div class="cv-versions-head">
          <div>
            <h2 class="card-title">42 Empresas com Trabalho 100% Remoto + Curadoria de 50+ Sites</h2>
            <p class="card-sub">Os portais Gupy/Greenhouse/Lever dessas empresas também já foram adicionados ao robô de vagas diário.</p>
          </div>
          <a href="https://lnkd.in/dEJyR4bE" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">⭐ Lista +50 Sites de Vagas</a>
        </div>
        <div class="search-field" style="margin:12px 0">
          <svg aria-hidden="true"><use href="#i-search"/></svg>
          <input type="search" id="remote42Search" placeholder="Filtrar empresa (ex.: Asaas, Wellhub, Blip, Dasa, RD Station...)" value="${esc(query)}">
        </div>
        <div id="remote42GridMount">
          ${REMOTE_COMPANIES.map(
            (group) => `
            <div style="margin-top:14px">
              <h3 style="font-size:13.5px;margin-bottom:6px;color:var(--accent-text)">${esc(group.cat)} (${group.items.length})</h3>
              <div class="remote-company-grid">
                ${group.items
                  .map(
                    (c) => `
                  <a class="remote-company-card" data-company-name="${esc(c.name.toLowerCase())}" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">
                    <strong style="color:var(--text)">${esc(c.name)}</strong>
                    <span class="muted" style="font-size:11.5px;font-family:var(--mono)">100% Remoto →</span>
                  </a>`
                  )
                  .join("")}
              </div>
            </div>`
          ).join("")}
        </div>
      </div>
    `;
  }

  function renderExtFormView() {
    const f = loadExtForm();
    return `
      <div class="card">
        <div class="cv-versions-head">
          <div>
            <h2 class="card-title">Preenchimento Rápido — Extensão Currículo (<code>curriculo.html</code>)</h2>
            <p class="card-sub">Preencha uma vez, salve localmente e copie cada bloco ou exporte o JSON para colar na sua extensão <code>chrome-extension://ciindjfejdnckncnpfejfflhdhhfnnea/curriculo.html</code>.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" id="btnHydrateExtFromCv" class="btn btn-secondary btn-sm">Puxar do meu CV atual</button>
            <button type="button" id="btnCopyExtJson" class="btn btn-primary btn-sm">Copiar JSON completo</button>
          </div>
        </div>
        <div class="grid-2" style="margin-top:14px">
          <div class="form-group"><label for="extName">Nome completo</label><input id="extName" value="${esc(f.name || "")}" placeholder="Ana Letícia..."></div>
          <div class="form-group"><label for="extEmail">E-mail</label><input id="extEmail" value="${esc(f.email || "")}" placeholder="email@exemplo.com"></div>
          <div class="form-group"><label for="extPhone">Telefone / WhatsApp</label><input id="extPhone" value="${esc(f.phone || "")}" placeholder="+55 (31) ..."></div>
          <div class="form-group"><label for="extLocation">Cidade / Estado / País</label><input id="extLocation" value="${esc(f.location || "Belo Horizonte, MG, Brasil")}"></div>
          <div class="form-group"><label for="extLinkedin">LinkedIn URL</label><input id="extLinkedin" value="${esc(f.linkedin || "")}"></div>
          <div class="form-group"><label for="extGithub">GitHub URL</label><input id="extGithub" value="${esc(f.github || "")}"></div>
          <div class="form-group"><label for="extPortfolio">Portfólio URL</label><input id="extPortfolio" value="${esc(f.portfolio || "")}"></div>
          <div class="form-group"><label for="extSalary">Pretensão (CLT / PJ / USD)</label><input id="extSalary" value="${esc(f.salary || "")}" placeholder="Ex.: R$ 10k–14k PJ | US$ 4k–6k Contractor"></div>
          <div class="form-group"><label for="extEnglish">Nível de Inglês</label><input id="extEnglish" value="${esc(f.english || "Avançado / Técnico (C1 em evolução)")}"></div>
          <div class="form-group"><label for="extAvailability">Disponibilidade / Aviso Prévio</label><input id="extAvailability" value="${esc(f.availability || "Imediata / 15-30 dias")}"></div>
        </div>
        <div class="form-group" style="margin-top:10px">
          <label for="extSkills">Skills principais (separadas por vírgula)</label>
          <input id="extSkills" value="${esc(f.skills || "TypeScript, React, Node.js, Python, PHP, PostgreSQL, Redis, Docker, AWS, CI/CD, LLM Integration, System Design")}">
        </div>
        <div class="form-group" style="margin-top:10px">
          <label for="extSummaryPt">Resumo Profissional (PT-BR)</label>
          <textarea id="extSummaryPt" rows="3">${esc(f.summaryPt || "")}</textarea>
        </div>
        <div class="form-group" style="margin-top:10px">
          <label for="extSummaryEn">Professional Summary (English)</label>
          <textarea id="extSummaryEn" rows="3">${esc(f.summaryEn || "")}</textarea>
        </div>
        <div class="form-group" style="margin-top:10px">
          <label for="extWorkAuth">Resposta padrão: Work Authorization / Remote / Why this role (EN)</label>
          <textarea id="extWorkAuth" rows="3">${esc(f.workAuth || "Based in Brazil (UTC-3) with full US East/Central overlap. Ready to work as an independent international contractor (PJ/EOR) with no visa sponsorship required.")}</textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px">
          <button type="button" id="btnSaveExtForm" class="btn btn-primary">Salvar dados da extensão</button>
        </div>
      </div>
    `;
  }

  function renderTrendsView() {
    return `
      <div class="card">
        <div class="cv-versions-head">
          <div>
            <h2 class="card-title">Radar de Tendências 2027 / 2028 — Onde estão as melhores vagas</h2>
            <p class="card-sub">Mire em papéis de alta tração como <strong>FDE (Forward Deployed Engineer)</strong>, <strong>AI Application / Agentic Engineer</strong> e <strong>Full Stack + Cloud</strong> já nas candidaturas desta semana.</p>
          </div>
          <button type="button" id="btnJumpFdeJobs" class="btn btn-primary btn-sm">Filtrar vagas FDE / IA agora →</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin-top:14px">
          ${TRENDS_2027.map(
            (tr) => `
            <div class="readiness-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <strong>${esc(tr.role)}</strong>
                <span class="dev-pill rose">${esc(tr.demand)}</span>
              </div>
              <p style="font-size:12.5px;color:var(--text-2)">${esc(tr.why)}</p>
              <div style="display:flex;flex-wrap:wrap;gap:5px;margin:4px 0">
                ${tr.keywords.map((k) => `<span class="dev-pill">${esc(k)}</span>`).join("")}
              </div>
              <p style="font-size:12px;color:var(--sage)"><strong>Como se destacar:</strong> ${esc(tr.howToWin)}</p>
            </div>`
          ).join("")}
        </div>
      </div>
    `;
  }

  function renderCodersClaudeView() {
    return `
      <div class="card" style="margin-bottom:14px">
        <div class="cv-versions-head">
          <div>
            <h2 class="card-title">Playbook Carreira Internacional (Estilo Coders — Vagas para Fora)</h2>
            <p class="card-sub">Estratégia prática para conquistar vagas remotas em USD/EUR a partir do Brasil.</p>
          </div>
          <span class="dev-pill">USD · LATAM · Async</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:10px;margin-top:12px">
          ${CODERS_PLAYBOOK.map(
            (item) => `
            <div class="readiness-card">
              <strong style="font-size:13.5px;color:var(--accent-text)">${esc(item.title)}</strong>
              <p style="font-size:12.5px;color:var(--text-2)">${esc(item.text)}</p>
            </div>`
          ).join("")}
        </div>
      </div>

      <div class="card">
        <div class="cv-versions-head">
          <div>
            <h2 class="card-title">Sistema Pessoal de Produtividade com Claude &amp; Recursos Curados</h2>
            <p class="card-sub">Pare de usar IA como busca genérica: organize projetos, memória, contexto e processos reutilizáveis.</p>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:12px 0 14px">
          ${CLAUDE_GUIDE_POINTS.map(
            (c) => `
            <div class="readiness-card">
              <strong style="font-size:13px;color:var(--sage)">${esc(c.step)}</strong>
              <p style="font-size:12.5px;color:var(--text-2)">${esc(c.desc)}</p>
            </div>`
          ).join("")}
        </div>
        <div class="ats-resources-grid">
          <a class="resource-link" href="https://simplifica-claude-guia.lovable.app/" target="_blank" rel="noopener noreferrer">
            <strong>Guia Completo do Claude</strong><span>Projetos, memória, modelos e workflows de produtividade</span>
          </a>
          <a class="resource-link" href="https://github.com/alirezadir/AIMLInterviews" target="_blank" rel="noopener noreferrer">
            <strong>AIMLInterviews (GitHub)</strong><span>Guia técnico completo de entrevistas de AI, ML, LLMs e RAG</span>
          </a>
          <a class="resource-link" href="https://designed-to-scale.vercel.app/" target="_blank" rel="noopener noreferrer">
            <strong>Designed to Scale</strong><span>Referência visual de System Design de alto nível (também no StudyFlow)</span>
          </a>
          <a class="resource-link" href="https://github.com/ai-job-search-dev/ai-job-search" target="_blank" rel="noopener noreferrer">
            <strong>ai-job-search (GitHub)</strong><span>Automação e estratégia de busca de vagas tech com IA</span>
          </a>
          <a class="resource-link" href="https://lnkd.in/dEJyR4bE" target="_blank" rel="noopener noreferrer">
            <strong>+50 Sites de Vagas</strong><span>Lista curada para ampliar sua prospecção diária</span>
          </a>
        </div>
      </div>
    `;
  }

  function bindCareerHubEvents(mount) {
    mount.querySelectorAll("[data-ch-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeSubTab = btn.getAttribute("data-ch-tab");
        renderCareerHub();
      });
    });

    // Recruiters actions
    mount.querySelector("#btnImportRecPaste")?.addEventListener("click", () => {
      const txt = mount.querySelector("#recPasteInput")?.value || "";
      const parsed = parseSpreadsheetText(txt);
      if (!parsed.length) {
        if (typeof window.toast === "function") window.toast("Nenhum link linkedin.com/in/ encontrado no texto.", "warn");
        return;
      }
      const existing = loadRecruiters();
      const seen = new Set(existing.map((r) => r.url.toLowerCase()));
      const added = parsed.filter((r) => !seen.has(r.url.toLowerCase()));
      saveRecruiters([...added, ...existing]);
      if (typeof window.toast === "function") window.toast(`${added.length} recrutadores importados!`, "ok");
      renderCareerHub();
    });

    mount.querySelector("#recCsvFile")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const text = await file.text();
      const parsed = parseSpreadsheetText(text);
      const existing = loadRecruiters();
      const seen = new Set(existing.map((r) => r.url.toLowerCase()));
      const added = parsed.filter((r) => !seen.has(r.url.toLowerCase()));
      saveRecruiters([...added, ...existing]);
      if (typeof window.toast === "function") window.toast(`${added.length} recrutadores importados do arquivo!`, "ok");
      renderCareerHub();
    });

    mount.querySelector("#btnCopyAutoConnectUrls")?.addEventListener("click", () => {
      const urls = loadRecruiters().filter((r) => r.status === "na_fila").map((r) => r.url);
      if (!urls.length) {
        if (typeof window.toast === "function") window.toast("Não há recrutadores com status 'Na fila'.", "warn");
        return;
      }
      copyText(urls.join("\n"), `${urls.length} URLs copiadas! Cole na extensão Auto-Connect.`);
    });

    mount.querySelector("#btnExportRecTsv")?.addEventListener("click", () => {
      const rows = ["Nome\tEmpresa\tCargo\tStatus\tURL"];
      loadRecruiters().forEach((r) => rows.push(`${r.name}\t${r.company}\t${r.role}\t${r.status}\t${r.url}`));
      copyText(rows.join("\n"), "Tabela TSV copiada! Cole direto no Google Sheets.");
    });

    mount.querySelectorAll("[data-copy-note]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lang = btn.getAttribute("data-copy-note");
        const el = mount.querySelector(lang === "en" ? "#noteEnText" : "#notePtText");
        if (el) copyText(el.textContent.trim(), "Nota copiada para o Auto-Connect!");
      });
    });

    mount.querySelectorAll("[data-rec-status]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const id = sel.getAttribute("data-rec-status");
        const list = loadRecruiters().map((r) => (r.id === id ? { ...r, status: sel.value } : r));
        saveRecruiters(list);
      });
    });

    mount.querySelectorAll("[data-rec-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-rec-del");
        saveRecruiters(loadRecruiters().filter((r) => r.id !== id));
        renderCareerHub();
      });
    });

    // 42 Remote filter
    mount.querySelector("#remote42Search")?.addEventListener("input", (e) => {
      const q = e.target.value.toLowerCase().trim();
      mount.querySelectorAll(".remote-company-card").forEach((card) => {
        const match = !q || (card.getAttribute("data-company-name") || "").includes(q);
        card.style.display = match ? "" : "none";
      });
    });

    // Extension form
    mount.querySelector("#btnSaveExtForm")?.addEventListener("click", () => {
      const payload = {
        name: mount.querySelector("#extName")?.value || "",
        email: mount.querySelector("#extEmail")?.value || "",
        phone: mount.querySelector("#extPhone")?.value || "",
        location: mount.querySelector("#extLocation")?.value || "",
        linkedin: mount.querySelector("#extLinkedin")?.value || "",
        github: mount.querySelector("#extGithub")?.value || "",
        portfolio: mount.querySelector("#extPortfolio")?.value || "",
        salary: mount.querySelector("#extSalary")?.value || "",
        english: mount.querySelector("#extEnglish")?.value || "",
        availability: mount.querySelector("#extAvailability")?.value || "",
        skills: mount.querySelector("#extSkills")?.value || "",
        summaryPt: mount.querySelector("#extSummaryPt")?.value || "",
        summaryEn: mount.querySelector("#extSummaryEn")?.value || "",
        workAuth: mount.querySelector("#extWorkAuth")?.value || ""
      };
      saveExtForm(payload);
      if (typeof window.toast === "function") window.toast("Dados salvos para preenchimento rápido!", "ok");
    });

    mount.querySelector("#btnHydrateExtFromCv")?.addEventListener("click", () => {
      const current = {
        name: document.getElementById("f-name")?.value || "",
        email: document.getElementById("f-email")?.value || "",
        phone: document.getElementById("f-phone-display")?.value || "",
        location: document.getElementById("f-location")?.value || "",
        linkedin: document.getElementById("f-linkedin")?.value || "",
        github: document.getElementById("f-github")?.value || "",
        portfolio: document.getElementById("f-website")?.value || "",
        summaryPt: document.getElementById("f-summary")?.value || ""
      };
      saveExtForm({ ...loadExtForm(), ...current });
      renderCareerHub();
      if (typeof window.toast === "function") window.toast("Campos preenchidos a partir do seu currículo atual!", "ok");
    });

    mount.querySelector("#btnCopyExtJson")?.addEventListener("click", () => {
      copyText(JSON.stringify(loadExtForm(), null, 2), "JSON da extensão copiado!");
    });

    // Jump to FDE jobs
    mount.querySelector("#btnJumpFdeJobs")?.addEventListener("click", () => {
      const jobsBtn = document.querySelector('.tab-btn[data-tab="tab-jobs"]');
      jobsBtn?.click();
      const qInput = document.getElementById("jobSearchQuery");
      if (qInput) {
        qInput.value = "fde";
        qInput.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });
  }

  function init() {
    renderPlatformGuides();
    renderCareerHub();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
