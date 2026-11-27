// =============================================================================
// Career Studio — Sistema Multilíngue (PT-BR / EN / ES) + Tema Dev Terroso
// =============================================================================
(() => {
  const LANG_KEY = "cs_ui_lang_v1";
  const THEME_KEY = "cs_ui_theme_v1";

  const DICT = {
    pt: {
      brand_sub: "dev://ats · vagas · entrevistas",
      nav_group_resume: "Currículo",
      nav_group_career: "Carreira",
      nav_group_growth: "Preparo & Rede",
      nav_optimize: "Adaptar com IA",
      nav_form: "Editar currículo",
      nav_json: "JSON",
      nav_jobs: "Vagas",
      nav_events: "Eventos",
      nav_articles: "Artigos",
      nav_applications: "Candidaturas",
      nav_interviews: "Entrevistas & Áudio",
      nav_ideas: "Ideias de projetos",
      nav_learning: "Learning Hub",
      nav_talent: "Cadastros & Guias",
      nav_network: "Recrutadores & Remotas",
      btn_signin: "Entrar ou criar conta",
      btn_sync_portfolio: "Sincronizar portfólio",
      btn_save_base: "Salvar como base",
      btn_gemini_key: "Chave do Gemini",
      preview_title: "Prévia",
      btn_export_pdf: "Baixar PDF",
      h_optimize: "Adaptar currículo com IA",
      p_optimize: "Escolha a versão base do currículo, cole a vaga para analisar aderência e adapte para ATS (Gupy, Greenhouse, Lever e Workday) sem inventar experiências.",
      h_jobs: "Vagas",
      btn_refresh_jobs: "Atualizar vagas",
      h_events: "Eventos tech",
      h_articles: "Artigos técnicos",
      h_applications: "Candidaturas",
      h_ideas: "Ideias de projetos",
      h_learning: "Learning Hub",
      h_talent: "Cadastros & Guia Campo-a-Campo",
      h_interviews: "Simulador de Entrevistas, Áudio & Agenda",
      p_interviews: "Treine respostas em inglês e português com gravação de áudio, conecte sua agenda de entrevistas ao StudyFlow e acompanhe sua prontidão real combinada.",
      h_network: "Recrutadores, Auto-Connect, 42 Remotas & Tendências 2027/28",
      p_network: "Importe sua planilha de recrutadores para o LinkedIn Auto-Connect, explore 42 empresas 100% remotas, preencha a extensão de currículo e acompanhe vagas FDE/IA."
    },
    en: {
      brand_sub: "dev://ats · jobs · interviews",
      nav_group_resume: "Resume",
      nav_group_career: "Career",
      nav_group_growth: "Prep & Network",
      nav_optimize: "AI Tailor",
      nav_form: "Edit Resume",
      nav_json: "JSON",
      nav_jobs: "Jobs",
      nav_events: "Events",
      nav_articles: "Articles",
      nav_applications: "Applications",
      nav_interviews: "Interviews & Audio",
      nav_ideas: "Project Ideas",
      nav_learning: "Learning Hub",
      nav_talent: "Platforms & Guides",
      nav_network: "Recruiters & Remote",
      btn_signin: "Sign in or register",
      btn_sync_portfolio: "Sync portfolio",
      btn_save_base: "Save as base",
      btn_gemini_key: "Gemini API Key",
      preview_title: "Preview",
      btn_export_pdf: "Download PDF",
      h_optimize: "Tailor Resume with AI",
      p_optimize: "Pick a strategic resume base, paste the job description to check ATS match, and tailor for Greenhouse, Lever, Workday, and Gupy without fabricating experience.",
      h_jobs: "Active Jobs",
      btn_refresh_jobs: "Refresh jobs",
      h_events: "Tech Events",
      h_articles: "Engineering Articles",
      h_applications: "Applications",
      h_ideas: "Project Ideas",
      h_learning: "Learning Hub",
      h_talent: "Platforms & Field-by-Field Guides",
      h_interviews: "Interview Simulator, Audio & Calendar",
      p_interviews: "Practice English & Portuguese answers with live audio transcription, sync scheduled interviews to StudyFlow for auto revision plans, and track combined readiness.",
      h_network: "Recruiters, Auto-Connect, 42 Remote Companies & 2027/28 Trends",
      p_network: "Import your recruiter spreadsheet for LinkedIn Auto-Connect, browse 42 100% remote companies, fill the resume extension template, and target FDE/AI roles."
    },
    es: {
      brand_sub: "dev://ats · vacantes · entrevistas",
      nav_group_resume: "Currículum",
      nav_group_career: "Carrera",
      nav_group_growth: "Preparación y Red",
      nav_optimize: "Adaptar con IA",
      nav_form: "Editar currículum",
      nav_json: "JSON",
      nav_jobs: "Vacantes",
      nav_events: "Eventos",
      nav_articles: "Artículos",
      nav_applications: "Postulaciones",
      nav_interviews: "Entrevistas y Audio",
      nav_ideas: "Ideas de proyectos",
      nav_learning: "Learning Hub",
      nav_talent: "Plataformas y Guías",
      nav_network: "Reclutadores y Remoto",
      btn_signin: "Iniciar sesión",
      btn_sync_portfolio: "Sincronizar portafolio",
      btn_save_base: "Guardar base",
      btn_gemini_key: "Clave de Gemini",
      preview_title: "Vista previa",
      btn_export_pdf: "Descargar PDF",
      h_optimize: "Adaptar currículum con IA",
      p_optimize: "Elige una versión base, pega la descripción de la vacante para analizar afinidad y adapta para ATS sin inventar experiencia.",
      h_jobs: "Vacantes activas",
      btn_refresh_jobs: "Actualizar vacantes",
      h_events: "Eventos tech",
      h_articles: "Artículos técnicos",
      h_applications: "Postulaciones",
      h_ideas: "Ideas de proyectos",
      h_learning: "Learning Hub",
      h_talent: "Plataformas y Guía Campo por Campo",
      h_interviews: "Simulador de Entrevistas, Audio y Agenda",
      p_interviews: "Practica respuestas en inglés y portugués con audio, sincroniza tu agenda con StudyFlow y sigue tu preparación real combinada.",
      h_network: "Reclutadores, Auto-Connect, 42 Remotas y Tendencias 2027/28",
      p_network: "Importa tu hoja de reclutadores para LinkedIn Auto-Connect, explora 42 empresas 100% remotas y prepárate para vacantes FDE/IA."
    }
  };

  let currentLang = (() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved && DICT[saved]) return saved;
    } catch {
      // ignore
    }
    return "pt";
  })();

  function t(key, fallback = "") {
    return (DICT[currentLang] && DICT[currentLang][key]) || DICT.pt[key] || fallback || key;
  }

  function applyTranslations() {
    document.documentElement.lang = currentLang === "pt" ? "pt-BR" : currentLang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = t(key);
      if (val && val !== key) el.textContent = val;
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      const val = t(key);
      if (val && val !== key) el.setAttribute("placeholder", val);
    });
    document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
      const active = btn.getAttribute("data-lang-btn") === currentLang;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  function setLang(lang) {
    if (!DICT[lang]) return;
    currentLang = lang;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore
    }
    applyTranslations();
    window.dispatchEvent(new CustomEvent("cs-lang-change", { detail: { lang } }));
  }

  function applyTheme(theme) {
    const root = document.documentElement;
    if (theme === "light" || theme === "dark") {
      root.setAttribute("data-theme", theme);
    } else {
      root.removeAttribute("data-theme");
    }
    try {
      localStorage.setItem(THEME_KEY, theme || "auto");
    } catch {
      // ignore
    }
    const btn = document.getElementById("btnThemeToggle");
    if (btn) {
      const label = theme === "dark" ? "Tema: Escuro" : theme === "light" ? "Tema: Claro" : "Tema: Auto";
      btn.title = label;
      const span = btn.querySelector("span");
      if (span) span.textContent = theme === "dark" ? "Dark" : theme === "light" ? "Light" : "Auto";
    }
  }

  function init() {
    let savedTheme = "auto";
    try {
      savedTheme = localStorage.getItem(THEME_KEY) || "auto";
    } catch {
      // ignore
    }
    applyTheme(savedTheme);
    applyTranslations();

    document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
      btn.addEventListener("click", () => setLang(btn.getAttribute("data-lang-btn")));
    });

    const themeBtn = document.getElementById("btnThemeToggle");
    if (themeBtn) {
      themeBtn.addEventListener("click", () => {
        const cur = document.documentElement.getAttribute("data-theme") || "auto";
        const next = cur === "auto" ? "dark" : cur === "dark" ? "light" : "auto";
        applyTheme(next);
      });
    }
  }

  window.i18n = {
    get lang() {
      return currentLang;
    },
    t,
    setLang,
    applyTranslations
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
