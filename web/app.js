// =============================================================================
// Career Studio — front-end (sem framework)
// =============================================================================

// Estado
let currentResume = null;
let activeTab = "tab-optimize";
let cloudUser = null; // usuária logada (Firebase) ou null
let jobTracking = {}; // id da vaga -> { saved, applied_at, adapted_at, ... } (sincronizado na nuvem)

// Elementos
const tabs = document.querySelectorAll(".tab-btn");
const tabPanes = document.querySelectorAll(".tab-pane");
const workspace = document.getElementById("workspace");
const customApiKeyInput = document.getElementById("customApiKey");
const saveBaseCvBtn = document.getElementById("saveBaseCv");
const jobDescriptionInput = document.getElementById("jobDescription");
const languageModeSelect = document.getElementById("languageMode");
const btnOptimize = document.getElementById("btnOptimize");
const btnCopyHtml = document.getElementById("btnCopyHtml");
const btnExportPdf = document.getElementById("btnExportPdf");
const cvPreview = document.getElementById("cvPreview");
const previewLoader = document.getElementById("previewLoader");
const loaderMessage = document.getElementById("loaderMessage");
const jsonEditor = document.getElementById("jsonEditor");

const formFields = {
	name: document.getElementById("f-name"),
	title: document.getElementById("f-title"),
	email: document.getElementById("f-email"),
	phoneDisplay: document.getElementById("f-phone-display"),
	phoneE164: document.getElementById("f-phone-e164"),
	location: document.getElementById("f-location"),
	linkedin: document.getElementById("f-linkedin"),
	github: document.getElementById("f-github"),
	website: document.getElementById("f-website"),
	summary: document.getElementById("f-summary"),
};

// Telas de currículo mostram a prévia ao lado; telas de carreira usam a largura toda.
const RESUME_TABS = new Set(["tab-optimize", "tab-form", "tab-json"]);

// Armazenamento local seguro (pode falhar em navegação privada)
const store = {
	get(key, fallback = null) {
		try {
			const v = localStorage.getItem(key);
			return v === null ? fallback : JSON.parse(v);
		} catch {
			return fallback;
		}
	},
	set(key, value) {
		try {
			localStorage.setItem(key, JSON.stringify(value));
			return true;
		} catch {
			return false;
		}
	},
	remove(key) {
		try {
			localStorage.removeItem(key);
		} catch {
			/* ignore */
		}
	},
};

function icon(name, cls = "") {
	return `<svg class="ic ${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
}

// -----------------------------------------------------------------------------
// Inicialização
// -----------------------------------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
	const savedKey = store.get("gemini_api_key", "");
	if (savedKey) customApiKeyInput.value = savedKey;
	customApiKeyInput.addEventListener("change", () =>
		store.set("gemini_api_key", customApiKeyInput.value.trim()),
	);

	tabs.forEach((tab) =>
		tab.addEventListener("click", () => switchTab(tab.dataset.tab)),
	);
	switchTab(store.get("active_tab", "tab-optimize"));

	saveBaseCvBtn.addEventListener("click", saveBaseCv);
	document
		.getElementById("btnSyncPortfolio")
		.addEventListener("click", syncPortfolioCv);

	setupFormListeners();
	jsonEditor.addEventListener("change", syncJsonEditorToState);

	btnOptimize.addEventListener("click", optimizeCv);
	btnCopyHtml.addEventListener("click", copyHtmlToClipboard);
	document.getElementById("btnExportDocx")?.addEventListener("click", exportDocx);
	btnExportPdf.addEventListener("click", exportPdf);
	document.getElementById("btnPrint").addEventListener("click", printResume);
	setupAtsToolkit();
	document
		.getElementById("btnExpandPreview")
		?.addEventListener("click", togglePreviewExpand);
	document
		.getElementById("atsScoreBtn")
		.addEventListener("click", toggleAtsPanel);
	// A nota de palavras-chave muda conforme a vaga colada
	jobDescriptionInput.addEventListener("input", updateResumeMetrics);

	const iframeBox = document.getElementById("iframeContainer");
	if (iframeBox && typeof ResizeObserver !== "undefined") {
		new ResizeObserver(() => fitPreviewSheet()).observe(iframeBox);
	}

	setupJobSearchListeners();
	setupEvents();
	setupArticles();
	document
		.getElementById("btnGenerateIdeas")
		?.addEventListener("click", generateNewProjectIdeas);
	document
		.getElementById("btnImproveNextIdea")
		?.addEventListener("click", improveNextProjectIdea);

	setupAccount();
	setupApplications();
	loadBaseCv();
	loadTalentTracker(); // carrega cedo para mostrar o contador de desatualizados no menu
	loadJobs(); // idem: contador de vagas no menu
	loadEvents(); // idem: contador de eventos no menu
	loadArticles(); // idem: contador de artigos no menu
});

function safeHttpUrl(url) {
	const value = String(url ?? "").trim();
	return /^https?:\/\//i.test(value) ? value : "#";
}

function togglePreviewExpand() {
	const expanded = workspace.classList.toggle("preview-expanded");
	const btn = document.getElementById("btnExpandPreview");
	if (btn) {
		const label = expanded
			? "Voltar para visualização dividida"
			: "Expandir prévia do currículo";
		btn.setAttribute("aria-pressed", String(expanded));
		btn.setAttribute("aria-label", label);
		btn.title = label;
		btn.innerHTML = icon(expanded ? "minimize" : "maximize");
	}
	requestAnimationFrame(fitPreviewSheet);
}

function switchTab(tabId) {
	if (!document.getElementById(tabId)) tabId = "tab-optimize";
	tabs.forEach((t) => {
		const active = t.dataset.tab === tabId;
		t.classList.toggle("active", active);
		if (active) t.setAttribute("aria-current", "page");
		else t.removeAttribute("aria-current");
	});
	tabPanes.forEach((p) => p.classList.toggle("active", p.id === tabId));
	const isResume = RESUME_TABS.has(tabId);
	workspace.classList.toggle("with-preview", isResume);
	if (!isResume && workspace.classList.contains("preview-expanded"))
		togglePreviewExpand();
	activeTab = tabId;
	store.set("active_tab", tabId);

	if (tabId === "tab-json" && currentResume)
		jsonEditor.value = JSON.stringify(currentResume, null, 2);
	if (tabId === "tab-form") populateForm();
	if (tabId === "tab-ideas" && !ideasLoaded && currentResume) loadProjectIdeas();
	if (isResume) requestAnimationFrame(fitPreviewSheet);
	window.dispatchEvent(new CustomEvent("career-tab-changed", { detail: { tabId } }));
}

// -----------------------------------------------------------------------------
// Notificações e carregamento
// -----------------------------------------------------------------------------
function notify(message, type, { timeout } = {}) {
	window.toast = window.toast || ((msg, kind) => notify(msg, kind === "err" ? "error" : kind === "warn" ? "info" : "success"));
	const kind =
		type || (/^(erro|não foi|falha)/i.test(message) ? "error" : "success");
	const box = document.getElementById("toasts");
	const el = document.createElement("div");
	el.className = `toast toast-${kind}`;
	el.setAttribute("role", kind === "error" ? "alert" : "status");
	const ic =
		kind === "error"
			? "alert"
			: kind === "loading"
				? null
				: kind === "info"
					? "clock"
					: "check";
	el.innerHTML = `${ic ? icon(ic) : '<span class="spinner spinner-xs"></span>'}<div class="toast-msg">${escapeHtml(message).replace(/\n/g, "<br>")}</div>
    ${kind === "loading" ? "" : `<button class="toast-close" aria-label="Fechar">${icon("x")}</button>`}`;
	el.querySelector(".toast-close")?.addEventListener("click", () =>
		el.remove(),
	);
	box.appendChild(el);
	const ms =
		timeout ?? (kind === "error" ? 8000 : kind === "loading" ? 0 : 4500);
	if (ms) setTimeout(() => el.remove(), ms);
	return el;
}

let softLoaderToast = null;
function showLoader(message, isSoft = false) {
	if (isSoft) {
		softLoaderToast?.remove();
		softLoaderToast = notify(message, "loading");
		return;
	}
	loaderMessage.textContent = message;
	previewLoader.classList.remove("hidden");
}

function hideLoader() {
	previewLoader.classList.add("hidden");
	softLoaderToast?.remove();
	softLoaderToast = null;
}

// -----------------------------------------------------------------------------
// Currículo: carregar, salvar, sincronizar, prévia, exportar, adaptar
// -----------------------------------------------------------------------------
// Na versão online (Vercel) o servidor não grava arquivos: o currículo base fica no navegador.
const LOCAL_RESUME_KEY = "base_resume";
const readLocalResume = () => store.get(LOCAL_RESUME_KEY, null);
function writeLocalResume(resume) {
	if (!resume) {
		store.remove(LOCAL_RESUME_KEY);
		return true;
	}
	return store.set(LOCAL_RESUME_KEY, resume);
}

async function loadBaseCv() {
	try {
		const localResume = readLocalResume();
		if (localResume) {
			currentResume = localResume;
		} else {
			const res = await fetch("/api/resume");
			if (!res.ok) throw new Error("Não foi possível carregar o currículo.");
			currentResume = await res.json();
		}
		jsonEditor.value = JSON.stringify(currentResume, null, 2);
		populateForm();
		await renderPreviewNow();
		if (allJobs.length) applyJobFilters(); // recalcula o match com o currículo carregado
		updateApplyKit();
		updatePreApplyAnalysis();
		loadProjectIdeas(); // carrega backlog automático de ideias + lacunas do currículo atual
		window.learningHub?.init({
			store,
			escapeHtml,
			notify,
			switchTab,
			getResume: () => currentResume,
			getCloudUser: () => cloudUser,
		});
	} catch (err) {
		notify("Erro ao carregar currículo: " + err.message, "error");
	}
}

async function saveBaseCv() {
	if (!currentResume) return;
	showLoader("Salvando currículo base…", true);
	try {
		if (cloudUser) {
			// Com login, a nuvem é a fonte da verdade (vale para todos os dispositivos)
			await window.cloud.save("resume", { resume: currentResume });
			writeLocalResume(null);
			notify("Currículo salvo na sua conta.", "success");
			return;
		}
		const res = await fetch("/api/resume", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(currentResume),
		});
		const data = await res.json();
		if (res.status === 501 && data.storage === "browser") {
			if (!writeLocalResume(currentResume))
				throw new Error("Não foi possível salvar no navegador.");
			notify("Currículo base salvo neste navegador.", "success");
			return;
		}
		if (!res.ok) throw new Error(data.error || "Erro ao salvar.");
		writeLocalResume(null); // o servidor passa a ser a fonte da verdade
		notify("Currículo base salvo.", "success");
	} catch (err) {
		notify("Erro ao salvar currículo base: " + err.message, "error");
	} finally {
		hideLoader();
	}
}

async function syncPortfolioCv() {
	showLoader("Buscando dados do portfólio no GitHub…", true);
	try {
		const res = await fetch("/api/sync-portfolio", { method: "POST" });
		const data = await res.json();
		if (!res.ok || !data.success)
			throw new Error(data.error || "Erro na resposta do servidor.");
		writeLocalResume(null); // dados novos do portfólio substituem a versão antiga do navegador
		currentResume = data.resume;
		jsonEditor.value = JSON.stringify(currentResume, null, 2);
		populateForm();
		await renderPreviewNow();
		if (cloudUser) await window.cloud.save("resume", { resume: currentResume });
		const portfolioCount = data.portfolio_projects_count ?? data.projects_count ?? 0;
		notify(
			`Portfólio sincronizado: ${data.experiences_count} experiências no currículo (${portfolioCount} projetos mantidos no portfólio).`,
			"success",
		);
	} catch (err) {
		notify("Erro ao sincronizar com o portfólio: " + err.message, "error");
	} finally {
		hideLoader();
	}
}

// A prévia é renderizada no servidor; o debounce evita uma requisição por tecla digitada.
let previewTimer = null;
function renderPreview() {
	clearTimeout(previewTimer);
	return new Promise((resolve) => {
		previewTimer = setTimeout(() => renderPreviewNow().then(resolve), 300);
	});
}

async function renderPreviewNow() {
	if (!currentResume) return;
	try {
		const res = await fetch("/api/render", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(currentResume),
		});
		if (!res.ok) throw new Error("Erro ao montar o currículo.");
		const html = await res.text();
		const doc = cvPreview.contentWindow.document;
		doc.open();
		doc.write(html);
		doc.close();
		await new Promise((r) => setTimeout(r, 50)); // aguarda o layout para medir
		lastPageCount = measurePages(doc);

		// Exibe a folha em proporção real A4 (794px) sem borda cinza duplicada; @media print fica intacto.
		const screenStyle = doc.createElement("style");
		screenStyle.id = "preview-screen-style";
		screenStyle.textContent = `
      @media screen {
        html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; width: 794px !important; overflow: hidden !important; }
        .container { width: 794px !important; max-width: 794px !important; margin: 0 !important; padding: 28px 36px !important; }
      }
    `;
		doc.head.appendChild(screenStyle);
		fitPreviewSheet();
		updateResumeMetrics();
	} catch (err) {
		console.error("Erro de renderização:", err);
	}
}

function fitPreviewSheet() {
	const container = document.getElementById("iframeContainer");
	const wrap = document.getElementById("previewSheetWrap");
	if (!container || !wrap || !cvPreview) return;
	const doc = cvPreview.contentWindow?.document;
	if (!doc || !doc.body) return;

	const SHEET_W = 794; // A4 (210mm a 96dpi)
	const cs = getComputedStyle(container);
	const availW =
		container.clientWidth -
		parseFloat(cs.paddingLeft) -
		parseFloat(cs.paddingRight);
	if (availW <= 0) return;

	const scale = Math.min(1, availW / SHEET_W);
	cvPreview.style.width = `${SHEET_W}px`;
	// Mede a altura real do documento em 794px antes de aplicar a altura final
	cvPreview.style.height = "1px";
	const naturalH = Math.max(
		1123,
		doc.documentElement.scrollHeight || doc.body.scrollHeight || 1123,
	);

	cvPreview.style.height = `${naturalH}px`;
	cvPreview.style.transform = `scale(${scale})`;
	wrap.style.width = `${Math.round(SHEET_W * scale)}px`;
	wrap.style.height = `${Math.round(naturalH * scale)}px`;
}

// -----------------------------------------------------------------------------
// Métricas da prévia: páginas e nota ATS
// -----------------------------------------------------------------------------
let lastPageCount = null;
let lastAts = null;

// Estima as páginas do PDF A4 aplicando, por um instante, as mesmas medidas da impressão
// (A4 = 8,27 × 11,69 pol; margens do template: 0,28 pol vertical e 0,35 pol horizontal).
function measurePages(doc) {
	const container = doc.querySelector(".container") || doc.body;
	if (!container) return null;
	const style = doc.createElement("style");
	style.textContent =
		"body{padding:0!important;background:#fff!important}.container{padding:0!important;margin:0!important;max-width:none!important;width:726px!important}";
	doc.head.appendChild(style);
	const height = container.scrollHeight;
	style.remove();
	const pageHeight = (11.69 - 0.56) * 96;
	return Math.max(1, Math.ceil((height - 8) / pageHeight));
}

let metricsTimer = null;
function updateResumeMetrics() {
	const pc = document.getElementById("pageCount");
	if (pc && lastPageCount) {
		pc.querySelector("span").textContent =
			`${lastPageCount} ${lastPageCount === 1 ? "página" : "páginas"}`;
		pc.classList.toggle("warn", lastPageCount > 2);
	}
	clearTimeout(metricsTimer);
	metricsTimer = setTimeout(fetchAtsScore, 250);
}

async function fetchAtsScore() {
	if (!currentResume) return;
	try {
		const res = await fetch("/api/ats-score", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				resume: currentResume,
				pages: lastPageCount,
				jobDescription: jobDescriptionInput.value,
			}),
		});
		if (!res.ok) return;
		lastAts = await res.json();
		const btn = document.getElementById("atsScoreBtn");
		const level =
			lastAts.score >= 85 ? "ok" : lastAts.score >= 70 ? "mid" : "warn";
		btn.className = `metric metric-btn ${level}`;
		btn.querySelector("span").textContent = `ATS ${lastAts.score}`;
		if (!document.getElementById("atsPanel").classList.contains("hidden"))
			renderAtsPanel();
	} catch (err) {
		console.warn("Nota ATS indisponível:", err.message);
	}
}

function renderAtsPanel() {
	const panel = document.getElementById("atsPanel");
	if (!lastAts) {
		panel.innerHTML =
			'<div class="empty-state small"><div class="spinner"></div></div>';
		return;
	}
	const groups = {};
	lastAts.checks.forEach((c) =>
		(groups[c.group] = groups[c.group] || []).push(c),
	);
	const statusIcon = { ok: "check", warn: "alert", fail: "x" };
	panel.innerHTML = `
    <header class="ats-head">
      <div class="ats-score ${lastAts.score >= 85 ? "ok" : lastAts.score >= 70 ? "mid" : "warn"}"><strong>${lastAts.score}</strong><span>/100</span></div>
      <div>
        <div class="ats-grade">${escapeHtml(lastAts.grade)}</div>
        <p class="muted">Estimativa baseada em critérios que sistemas ATS e recrutadores avaliam.
        ${lastAts.mode === "vaga" ? "Palavras-chave medidas contra a vaga colada em “Adaptar com IA”." : "Palavras-chave medidas contra as tecnologias mais pedidas nas vagas ativas — cole uma vaga para medir a aderência a ela."}</p>
      </div>
      <button type="button" class="toast-close" id="atsClose" aria-label="Fechar">${icon("x")}</button>
    </header>
    ${Object.entries(groups)
			.map(
				([g, items]) => `
      <div class="ats-group">
        <div class="idea-label">${escapeHtml(g)}</div>
        ${items
					.map(
						(c) => `
          <div class="ats-check ${c.status}">
            <span class="ats-icon">${icon(statusIcon[c.status])}</span>
            <div class="ats-text">
              <div class="ats-label">${escapeHtml(c.label)}<span class="ats-pts">${c.points}/${c.max}</span></div>
              <div class="ats-detail">${escapeHtml(c.detail)}</div>
              ${c.tip && c.status !== "ok" ? `<div class="ats-tip">${escapeHtml(c.tip)}</div>` : ""}
            </div>
          </div>`,
					)
					.join("")}
      </div>`,
			)
			.join("")}`;
	panel.querySelector("#atsClose").addEventListener("click", toggleAtsPanel);
}

function toggleAtsPanel() {
	const panel = document.getElementById("atsPanel");
	const btn = document.getElementById("atsScoreBtn");
	const open = panel.classList.toggle("hidden") === false;
	btn.setAttribute("aria-expanded", String(open));
	if (open) renderAtsPanel();
}

async function copyHtmlToClipboard() {
	try {
		await renderPreviewNow();
		const html = cvPreview.contentWindow.document.documentElement.outerHTML;
		await navigator.clipboard.writeText(html);
		notify("HTML copiado para a área de transferência.", "success");
	} catch (err) {
		notify("Erro ao copiar HTML: " + err.message, "error");
	}
}

function printResume() {
	cvPreview.contentWindow?.focus();
	cvPreview.contentWindow?.print();
}

// PDF A4 gerado no servidor local; na versão online (sem gerador de PDF) usa a impressão do navegador.
async function exportPdf() {
	if (!currentResume) return;
	showLoader("Gerando PDF em formato A4…");
	try {
		const res = await fetch("/api/export-pdf", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(currentResume),
		});
		if (res.status === 404 || res.status === 405) {
			hideLoader();
			notify(
				"Na versão online, escolha “Salvar como PDF” na janela de impressão.",
				"info",
			);
			await renderPreviewNow();
			printResume();
			return;
		}
		const data = await res.json();
		if (!res.ok) throw new Error(data.error || "Erro de exportação.");
		window.location.href = "/api/download-pdf";
		notify("PDF gerado.", "success");
	} catch (err) {
		notify("Erro ao exportar PDF: " + err.message, "error");
	} finally {
		hideLoader();
	}
}

async function optimizeCv() {
	if (!currentResume) return;
	const desc = jobDescriptionInput.value;
	if (!desc.trim()) {
		notify("Cole a descrição da vaga antes de continuar.", "error");
		jobDescriptionInput.focus();
		return;
	}

	showLoader("A IA está analisando a vaga e reescrevendo o currículo…");
	try {
		const res = await fetch("/api/optimize", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				resume: currentResume,
				jobDescription: desc,
				language: languageModeSelect.value,
				customApiKey: customApiKeyInput.value || null,
			}),
		});
		const data = await res.json();
		if (!res.ok)
			throw new Error(data.error || "Erro desconhecido na otimização.");

		currentResume = data;
		jsonEditor.value = JSON.stringify(currentResume, null, 2);
		populateForm();
		await renderPreviewNow();
		activeCvVersionLabel = "Adaptado com IA";
		const badge = document.getElementById("activeCvVersionBadge");
		if (badge) badge.textContent = activeCvVersionLabel;
		updateApplyKit();
		updatePreApplyAnalysis();
		notify(
			"Currículo adaptado. Revise na prévia e use “Salvar como base” se quiser manter.",
			"success",
			{ timeout: 7000 },
		);
	} catch (err) {
		notify("Erro ao adaptar currículo: " + err.message, "error");
	} finally {
		hideLoader();
	}
}

async function exportDocx() {
	if (!currentResume) return;
	showLoader("Gerando currículo Word (.docx) compatível com ATS…", true);
	try {
		const res = await fetch("/api/export-docx", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(currentResume),
		});
		const ct = res.headers.get("content-type") || "";
		if (!res.ok || ct.includes("text/html")) {
			throw new Error(
				ct.includes("text/html")
					? "Servidor local desatualizado para /api/export-docx. Reinicie o `npm run server`."
					: "Não foi possível gerar o arquivo DOCX.",
			);
		}
		const blob = await res.blob();
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		const lang = currentResume.language === "en" ? "en" : "pt";
		a.href = url;
		a.download = `curriculo-${lang}-ats.docx`;
		document.body.appendChild(a);
		a.click();
		a.remove();
		URL.revokeObjectURL(url);
		notify("Currículo Word (.docx) baixado — pronto para Gupy, Greenhouse e Workday.", "success");
	} catch (err) {
		notify("Erro ao exportar DOCX: " + err.message, "error");
	} finally {
		hideLoader();
	}
}

// =============================================================================
// Estratégia ATS: 3 versões de CV, Pré-Análise, Kit Gupy/LinkedIn e Checklist
// =============================================================================
let activeCvVersionKey = store.get("active_cv_version", "fullstack");
let activeCvVersionLabel = "CV 01 — Full Stack & Backend";

const CV_VERSIONS = {
	fullstack: {
		label: "CV 01 — Full Stack & Backend",
		title: "Software Engineer | Full Stack Developer",
		summary:
			"Engenheira de Software Full Stack com foco em Backend, arquitetura de sistemas, integrações corporativas e aplicações web em produção. Atuação prática com TypeScript, Node.js, React.js, PHP (Moodle LMS), Python, APIs REST, PostgreSQL, Redis e Continuous Integration and Continuous Delivery (CI/CD) com AWS e Docker. Aberta a PJ ou CLT (presencial/híbrido em Belo Horizonte, MG ou 100% remoto Brasil/Global, inglês B2–C1).",
		skillOrder: [
			"Full Stack",
			"Arquitetura",
			"Cloud",
			"Qualidade",
		],
		headline:
			"Software Engineer | Full Stack & Backend | TypeScript | Node.js | React | Python | AWS & Cloud",
		gupyIntro:
			"Sou Engenheira de Software Full Stack com foco em Backend, integrações e sistemas em produção utilizando TypeScript, Node.js, React.js, PHP (Moodle LMS), APIs REST e PostgreSQL. Atuei na integração de sistemas corporativos (HubSpot, Stripe, Intercom e BigQuery), no Design System institucional via NPM com CI/CD e em automações com Node.js, Selenium e GitHub Actions.",
	},
	backend_ai: {
		label: "CV 02 — Backend & AI Application",
		title: "Software Engineer | Backend & AI Applications",
		summary:
			"Engenheira de Software com foco em Backend, integração de sistemas, automação de workflows e aplicações práticas com APIs de IA/LLMs. Experiência com Node.js, TypeScript, Python, Representational State Transfer (REST APIs), webhooks, PostgreSQL, Redis, qualidade de software (testes automatizados e code review) e evolução de plataformas digitais em produção. Aberta a PJ ou CLT (BH ou 100% remoto Brasil/Global, inglês B2–C1).",
		skillOrder: [
			"Arquitetura",
			"Qualidade",
			"Full Stack",
			"Cloud",
		],
		headline:
			"Backend & AI Application Software Engineer | Node.js | TypeScript | Python | REST APIs | LLMs & AWS",
		gupyIntro:
			"Sou Engenheira de Software com foco em Backend, integrações via APIs REST e Webhooks, automação de processos e construção de funcionalidades práticas com APIs de IA/LLMs. Trabalho com Node.js, TypeScript, Python, PostgreSQL, Redis e esteiras de qualidade e CI/CD para colocar sistemas confiáveis em produção.",
	},
	cloud: {
		label: "CV 03 — Cloud Software Engineer",
		title: "Software Engineer | Full Stack & Cloud",
		summary:
			"Engenheira de Software Full Stack combinando experiência prática em sistemas web em produção com especialização complementar em Cloud e Platform Engineering (Pós Tech DevOps & Arquitetura Cloud na FIAP). Atuação com TypeScript, Node.js, React, Python, Infrastructure as Code (IaC) com Terraform, AWS (EC2, S3, EKS, RDS, Lambda, SQS, IAM), Docker, Kubernetes, Continuous Integration and Continuous Delivery (CI/CD) e observabilidade. Aberta a PJ ou CLT (BH ou 100% remoto Brasil/Global, inglês B2–C1).",
		skillOrder: [
			"Cloud",
			"Arquitetura",
			"Full Stack",
			"Qualidade",
		],
		headline:
			"Cloud Software Engineer | Full Stack | TypeScript | Node.js | AWS | Docker | Kubernetes | Terraform",
		gupyIntro:
			"Sou Engenheira de Software Full Stack com especialização complementar em Cloud e DevOps (Pós Tech FIAP), unindo experiência real em desenvolvimento e integrações em produção (TypeScript, Node.js, React, Python) com automação de CI/CD (GitHub Actions), Docker, Kubernetes, Terraform e serviços AWS (EC2, S3, EKS, RDS, Lambda e SQS).",
	},
};

const PRE_APPLY_TECHS = [
	["React", /\breact(\.js|js)?\b(?! native)/i],
	["TypeScript", /\btypescript\b/i],
	["JavaScript", /\bjavascript\b/i],
	["Next.js", /\bnext\.?js\b/i],
	["Node.js", /\bnode(\.js|js)?\b/i],
	["Python", /\bpython\b/i],
	["PHP", /\bphp\b/i],
	["Moodle", /\bmoodle\b|\blms\b/i],
	["Java", /\bjava\b(?!script)/i],
	["C#/.NET", /\bc#|\.net\b|\bdotnet\b/i],
	["Go", /\bgolang\b|\bgo developer\b|\bgo engineer\b/i],
	["Ruby/Rails", /\bruby\b|\brails\b/i],
	["Angular", /\bangular\b/i],
	["Vue.js", /\bvue(\.js|js)?\b/i],
	["PostgreSQL", /\bpostgres(ql)?\b/i],
	["MySQL", /\bmysql\b/i],
	["MongoDB", /\bmongo(db)?\b/i],
	["Redis", /\bredis\b/i],
	["REST APIs", /\brest(ful)?\b|\bapis? rest/i],
	["GraphQL", /\bgraphql\b/i],
	["Kafka", /\bkafka\b/i],
	["RabbitMQ", /\brabbit ?mq\b/i],
	["AWS", /\baws\b|amazon web services/i],
	["GCP", /\bgcp\b|google cloud/i],
	["Azure", /\bazure\b/i],
	["Docker", /\bdocker\b/i],
	["Kubernetes", /\bkubernetes\b|\bk8s\b|\beks\b/i],
	["Terraform", /\bterraform\b|\biac\b/i],
	["CI/CD", /\bci\s*\/\s*cd\b|github actions|gitlab ci/i],
	["Observabilidade", /observabil|prometheus|grafana|opentelemetry|datadog/i],
	["Testes automatizados", /\b(jest|vitest|playwright|cypress|pytest|tdd)\b|testes? (unit|automatiz|e2e)/i],
	["System Design", /system design|clean architecture|\bsolid\b|micros?servi[cç]|microservices?/i],
	["IA / LLMs", /\bllms?\b|\brag\b|\bmcp\b|generative ai|ia generativa|ai agents?/i],
];

const APPLY_CHECKLIST_ITEMS = [
	"Li a descrição completa da vaga.",
	"Atendo aos requisitos técnicos essenciais.",
	"Verifiquei se a empresa aceita candidatos do Brasil.",
	"Adaptei o resumo profissional à oportunidade.",
	"Incluí as palavras-chave relevantes que realmente domino.",
	"Revisei as descrições das experiências.",
	"Conferi se o ATS consegue ler o documento (DOCX ou PDF textual em 1 coluna).",
	"Atualizei e revisei os campos da plataforma de recrutamento (ex.: Gupy).",
	"Revisei LinkedIn, GitHub e portfólio.",
	"Registrei a candidatura na aba Candidaturas para acompanhar o processo.",
];

const CHECKLIST_LOCAL_KEY = "apply_checklist_v1";

function setupAtsToolkit() {
	// 3 versões de currículo
	document.querySelectorAll("[data-cv-version]").forEach((btn) => {
		btn.addEventListener("click", () => applyCvVersion(btn.dataset.cvVersion));
	});

	// Botões de copiar do Kit Gupy/LinkedIn
	document.querySelectorAll("[data-copy-target]").forEach((btn) => {
		btn.addEventListener("click", async () => {
			const el = document.getElementById(btn.dataset.copyTarget);
			if (!el) return;
			try {
				await navigator.clipboard.writeText(el.value || "");
				notify("Texto copiado para a área de transferência.", "success", { timeout: 2500 });
			} catch {
				notify("Não foi possível copiar automaticamente.", "error");
			}
		});
	});

	// Atualiza análise pré-candidatura e kit ao colar/editar a descrição da vaga
	let preTimer = null;
	jobDescriptionInput.addEventListener("input", () => {
		clearTimeout(preTimer);
		preTimer = setTimeout(() => {
			updatePreApplyAnalysis();
			updateApplyKit();
		}, 220);
	});

	// Checklist 0/10
	document.getElementById("btnResetChecklist")?.addEventListener("click", () => {
		store.set(CHECKLIST_LOCAL_KEY, {});
		renderApplyChecklist();
		notify("Checklist limpo para a próxima candidatura.", "info", { timeout: 2500 });
	});
	renderApplyChecklist();
	syncCvVersionButtons();
}

function syncCvVersionButtons() {
	const preset = CV_VERSIONS[activeCvVersionKey] || CV_VERSIONS.fullstack;
	activeCvVersionLabel = preset.label;
	const badge = document.getElementById("activeCvVersionBadge");
	if (badge) badge.textContent = activeCvVersionLabel;
	document.querySelectorAll("[data-cv-version]").forEach((btn) => {
		const isActive = btn.dataset.cvVersion === activeCvVersionKey;
		btn.classList.toggle("active", isActive);
		btn.setAttribute("aria-pressed", String(isActive));
	});
}

function applyCvVersion(key) {
	const preset = CV_VERSIONS[key];
	if (!preset || !currentResume) return;
	activeCvVersionKey = key;
	store.set("active_cv_version", key);
	syncCvVersionButtons();

	currentResume.title = preset.title;
	currentResume.summary = preset.summary;
	if (Array.isArray(currentResume.skills) && currentResume.skills.length) {
		const rankOf = (group = "") => {
			const idx = preset.skillOrder.findIndex((prefix) =>
				group.toLowerCase().startsWith(prefix.toLowerCase()),
			);
			return idx === -1 ? 99 : idx;
		};
		currentResume.skills = [...currentResume.skills].sort(
			(a, b) => rankOf(a.group) - rankOf(b.group),
		);
	}

	jsonEditor.value = JSON.stringify(currentResume, null, 2);
	populateForm();
	renderPreview();
	updateApplyKit();
	updatePreApplyAnalysis();
	notify(`Versão aplicada: ${preset.label} (prévia atualizada).`, "success", { timeout: 2800 });
}

function resumeSearchBlob(resume = {}) {
	const parts = [resume.title, resume.summary];
	(resume.skills || []).forEach((g) => parts.push(g.group, ...(g.items || [])));
	(resume.experience || []).forEach((e) => parts.push(e.role, ...(e.bullets || []), ...(e.stacks || [])));
	(resume.projects || []).forEach((p) => parts.push(p.title, p.stack, ...(p.bullets || [])));
	return parts.filter(Boolean).join(" \n ");
}

function analyzeJobMatchLocal(jobText, resume) {
	const text = String(jobText || "").trim();
	if (text.length < 30 || !resume) return null;
	const cvBlob = resumeSearchBlob(resume);
	const matched = [];
	const missing = [];
	for (const [name, re] of PRE_APPLY_TECHS) {
		if (re.test(text)) {
			if (re.test(cvBlob)) matched.push(name);
			else missing.push(name);
		}
	}
	const total = matched.length + missing.length;
	const pct = total ? Math.round((matched.length / total) * 100) : null;
	const isEnglish =
		/\b(requirements|responsibilities|experience with|we are looking|qualifications|software engineer)\b/i.test(
			text,
		);
	return { matched, missing, total, pct, isEnglish };
}

function updatePreApplyAnalysis() {
	const box = document.getElementById("preApplyAnalysis");
	if (!box) return;
	const res = analyzeJobMatchLocal(jobDescriptionInput?.value, currentResume);
	if (!res || !res.total) {
		box.classList.add("hidden");
		box.innerHTML = "";
		return;
	}
	const tone = res.pct >= 70 ? "text-ok" : res.pct >= 45 ? "text-warn" : "text-danger";
	const warning =
		res.pct < 45
			? `<div class="pre-apply-alert">${icon("alert")} <strong>Atenção à aderência (${res.pct}%):</strong> a vaga pede requisitos centrais ausentes no seu currículo (${escapeHtml(res.missing.slice(0, 4).join(", "))}). Avalie se vale investir tempo nela ou priorizar vagas mais alinhadas ao seu stack.</div>`
			: "";
	box.classList.remove("hidden");
	box.innerHTML = `
    <div class="pre-apply-head">
      <strong>Análise pré-candidatura (${res.isEnglish ? "vaga em Inglês" : "vaga em Português"})</strong>
      <span class="meta-chip ${tone}">Aderência real: ${res.pct}% (${res.matched.length}/${res.total} requisitos)</span>
    </div>
    ${res.matched.length ? `<div><span class="idea-label">Você já domina (destaque na vaga)</span><div class="tag-row" style="margin-top:4px">${res.matched.map((t) => `<span class="skill-tag strong">${escapeHtml(t)}</span>`).join("")}</div></div>` : ""}
    ${res.missing.length ? `<div><span class="idea-label">Lacunas desta vaga (não inventar)</span><div class="tag-row" style="margin-top:4px">${res.missing.map((t) => `<span class="skill-tag">${escapeHtml(t)}</span>`).join("")}</div></div>` : ""}
    ${warning}`;
}

function updateApplyKit() {
	const gupyEl = document.getElementById("kitGupyIntro");
	const msgEl = document.getElementById("kitRecruiterMsg");
	const headEl = document.getElementById("kitLinkedinHeadline");
	if (!gupyEl || !msgEl || !headEl) return;

	const preset = CV_VERSIONS[activeCvVersionKey] || CV_VERSIONS.fullstack;
	const match = analyzeJobMatchLocal(jobDescriptionInput?.value, currentResume);
	const matchedTerms = match?.matched?.slice(0, 6) || [];

	const gupySuffix = matchedTerms.length
		? ` Para esta oportunidade, destaco minha vivência direta com ${matchedTerms.join(", ")}.`
		: " Busco atuar construindo e evoluindo sistemas confiáveis em produção (remoto Brasil/Global ou híbrido em Belo Horizonte).";
	gupyEl.value = `${preset.gupyIntro}${gupySuffix}`;

	const stackSummary = matchedTerms.length
		? matchedTerms.slice(0, 4).join(", ")
		: activeCvVersionKey === "cloud"
			? "AWS, Docker, Kubernetes and CI/CD"
			: "React, TypeScript, Node.js and AWS";

	if (match?.isEnglish) {
		msgEl.value = `Hi [Name], I just applied for the [Role] position at [Company]. I'm a Software Engineer based in Brazil (remote worldwide, no visa required) with hands-on production experience in ${stackSummary}. I'd love to connect and share more about how my background aligns with the team's goals. Portfolio: ${currentResume?.website_url || ""}`;
	} else {
		msgEl.value = `Olá [Nome], tudo bem? Acabei de me candidatar para a vaga de [Cargo] na [Empresa]. Atuo como Engenheira de Software com experiência prática em produção com ${stackSummary}, integrações corporativas e automação de entregas. Fico à disposição para conversar sobre como posso contribuir com o time! Portfólio: ${currentResume?.website_url || ""}`;
	}

	headEl.value = preset.headline;
}

function renderApplyChecklist() {
	const ul = document.getElementById("applyChecklist");
	const progress = document.getElementById("checklistProgress");
	const fill = document.getElementById("checklistBarFill");
	if (!ul) return;

	const state = store.get(CHECKLIST_LOCAL_KEY, {});
	const checkedCount = APPLY_CHECKLIST_ITEMS.filter((_, idx) => Boolean(state[idx])).length;
	const total = APPLY_CHECKLIST_ITEMS.length;
	if (progress) progress.textContent = `${checkedCount}/${total}`;
	if (fill) fill.style.width = `${Math.round((checkedCount / total) * 100)}%`;

	ul.innerHTML = APPLY_CHECKLIST_ITEMS.map((text, idx) => {
		const checked = Boolean(state[idx]);
		return `<li>
      <label class="${checked ? "checked" : ""}">
        <input type="checkbox" data-check-idx="${idx}" ${checked ? "checked" : ""}>
        <span>${escapeHtml(text)}</span>
      </label>
    </li>`;
	}).join("");

	ul.querySelectorAll("[data-check-idx]").forEach((cb) => {
		cb.addEventListener("change", () => {
			const next = { ...store.get(CHECKLIST_LOCAL_KEY, {}), [cb.dataset.checkIdx]: cb.checked };
			store.set(CHECKLIST_LOCAL_KEY, next);
			renderApplyChecklist();
		});
	});
}

// =============================================================================
// Formulário do currículo
// =============================================================================
// Populate the visual form from currentResume state
function populateForm() {
	if (!currentResume) return;

	formFields.name.value = currentResume.name || "";
	formFields.title.value = currentResume.title || "";
	formFields.email.value = currentResume.email || "";
	formFields.phoneDisplay.value = currentResume.phone_display || "";
	formFields.phoneE164.value = currentResume.phone_e164 || "";
	formFields.location.value = currentResume.location || "";
	formFields.linkedin.value = currentResume.linkedin_url || "";
	formFields.github.value = currentResume.github_url || "";
	formFields.website.value = currentResume.website_url || "";
	formFields.summary.value = currentResume.summary || "";

	renderSkillsList();
	renderExperienceList();
	renderProjectsList();
	renderEducationList();
	renderLanguagesList();
}

// Set up listeners for form text inputs
function setupFormListeners() {
	const inputs = [
		{ el: formFields.name, key: "name" },
		{ el: formFields.title, key: "title" },
		{ el: formFields.email, key: "email" },
		{ el: formFields.phoneDisplay, key: "phone_display" },
		{ el: formFields.phoneE164, key: "phone_e164" },
		{ el: formFields.location, key: "location" },
		{ el: formFields.linkedin, key: "linkedin_url" },
		{ el: formFields.github, key: "github_url" },
		{ el: formFields.website, key: "website_url" },
		{ el: formFields.summary, key: "summary" },
	];

	inputs.forEach((item) => {
		item.el.addEventListener("input", () => {
			if (!currentResume) return;
			currentResume[item.key] = item.el.value;
			renderPreview();
		});
	});

	// Buttons for adding items
	document.getElementById("add-skill-group").onclick = addSkillGroup;
	document.getElementById("add-experience").onclick = addExperience;
	document.getElementById("add-project").onclick = addProject;
	document.getElementById("add-education").onclick = addEducation;
	document.getElementById("add-language").onclick = addLanguage;
}

// Sync JSON raw edits back to state
function syncJsonEditorToState() {
	try {
		const val = jsonEditor.value;
		const parsed = JSON.parse(val);
		currentResume = parsed;
		renderPreview();
	} catch (err) {
		notify(
			"Erro de sintaxe no JSON. Verifique o formato antes de prosseguir.",
			"error",
		);
	}
}

// Helper: Escape HTML
function escapeHtml(str) {
	if (!str) return "";
	return String(str)
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}

// --- Dynamic Form Lists Builders ---

// 1. Skills
function renderSkillsList() {
	const container = document.getElementById("skills-list");
	container.innerHTML = "";

	const skills = currentResume.skills || [];
	skills.forEach((s, idx) => {
		const item = document.createElement("div");
		item.className = "visual-item";
		item.innerHTML = `
      <div class="visual-item-header">
        <span class="visual-item-title">Grupo de Habilidades ${idx + 1}</span>
        <button type="button" class="btn-remove-item" data-idx="${idx}" title="Remover" aria-label="Remover"><svg class="ic"><use href="#i-x"/></svg></button>
      </div>
      <div class="form-group">
        <label>Nome do Grupo (ex: Frontend, DevOps)</label>
        <input type="text" class="s-group" data-idx="${idx}" value="${escapeHtml(s.group)}">
      </div>
      <div class="form-group">
        <label>Habilidades (separadas por vírgula)</label>
        <input type="text" class="s-items" data-idx="${idx}" value="${escapeHtml((s.items || []).join(", "))}">
      </div>
    `;

		// Remove group
		item.querySelector(".btn-remove-item").onclick = () => {
			currentResume.skills.splice(idx, 1);
			populateForm();
			renderPreview();
		};

		// Update group name
		item.querySelector(".s-group").oninput = (e) => {
			currentResume.skills[idx].group = e.target.value;
			renderPreview();
		};

		// Update items
		item.querySelector(".s-items").oninput = (e) => {
			currentResume.skills[idx].items = e.target.value
				.split(",")
				.map((x) => x.trim())
				.filter(Boolean);
			renderPreview();
		};

		container.appendChild(item);
	});
}

function addSkillGroup() {
	if (!currentResume) return;
	if (!currentResume.skills) currentResume.skills = [];
	currentResume.skills.push({ group: "Nova Seção", items: ["Habilidade 1"] });
	populateForm();
	renderPreview();
}

// 2. Experience
function renderExperienceList() {
	const container = document.getElementById("experience-list");
	container.innerHTML = "";

	const exps = currentResume.experience || [];
	exps.forEach((e, idx) => {
		const item = document.createElement("div");
		item.className = "visual-item";

		const bulletsHtml = (e.bullets || [])
			.map(
				(b, bIdx) => `
      <div class="bullet-input-row" data-bidx="${bIdx}">
        <input type="text" class="e-bullet-text" value="${escapeHtml(b)}">
        <button type="button" class="btn-remove-item remove-bullet" title="Remover" aria-label="Remover"><svg class="ic"><use href="#i-x"/></svg></button>
      </div>
    `,
			)
			.join("");

		item.innerHTML = `
      <div class="visual-item-header">
        <span class="visual-item-title">Experiência ${idx + 1}</span>
        <button type="button" class="btn-remove-item remove-exp" title="Remover" aria-label="Remover"><svg class="ic"><use href="#i-x"/></svg></button>
      </div>
      <div class="grid-2">
        <div class="form-group">
          <label>Cargo</label>
          <input type="text" class="e-role" value="${escapeHtml(e.role)}">
        </div>
        <div class="form-group">
          <label>Empresa</label>
          <input type="text" class="e-company" value="${escapeHtml(e.company)}">
        </div>
      </div>
      <div class="form-group">
        <label>Período (ex: Abr 2023 — Presente)</label>
        <input type="text" class="e-date" value="${escapeHtml(e.date)}">
      </div>
      <div class="form-group">
        <label>Destaques / Atribuições (Bullets)</label>
        <div class="bullet-list-builder">
          ${bulletsHtml}
          <button type="button" class="btn btn-ghost btn-sm add-bullet-btn"><svg class="ic"><use href="#i-plus"/></svg>Adicionar Linha</button>
        </div>
      </div>
    `;

		// Remove Experience
		item.querySelector(".remove-exp").onclick = () => {
			currentResume.experience.splice(idx, 1);
			populateForm();
			renderPreview();
		};

		// Text listeners
		item.querySelector(".e-role").oninput = (evt) => {
			currentResume.experience[idx].role = evt.target.value;
			renderPreview();
		};
		item.querySelector(".e-company").oninput = (evt) => {
			currentResume.experience[idx].company = evt.target.value;
			renderPreview();
		};
		item.querySelector(".e-date").oninput = (evt) => {
			currentResume.experience[idx].date = evt.target.value;
			renderPreview();
		};

		// Bullets listeners
		const bulletRows = item.querySelectorAll(".bullet-input-row");
		bulletRows.forEach((row, bIdx) => {
			row.querySelector(".e-bullet-text").oninput = (evt) => {
				currentResume.experience[idx].bullets[bIdx] = evt.target.value;
				renderPreview();
			};
			row.querySelector(".remove-bullet").onclick = () => {
				currentResume.experience[idx].bullets.splice(bIdx, 1);
				populateForm();
				renderPreview();
			};
		});

		item.querySelector(".add-bullet-btn").onclick = () => {
			if (!currentResume.experience[idx].bullets)
				currentResume.experience[idx].bullets = [];
			currentResume.experience[idx].bullets.push("Nova realização...");
			populateForm();
			renderPreview();
		};

		container.appendChild(item);
	});
}

function addExperience() {
	if (!currentResume) return;
	if (!currentResume.experience) currentResume.experience = [];
	currentResume.experience.push({
		role: "Novo Cargo",
		company: "Nova Empresa",
		date: "Período",
		bullets: ["Destaque da experiência"],
	});
	populateForm();
	renderPreview();
}

// 3. Projects
function renderProjectsList() {
	const container = document.getElementById("projects-list");
	container.innerHTML = "";

	const projects = currentResume.projects || [];
	projects.forEach((p, idx) => {
		const item = document.createElement("div");
		item.className = "visual-item";

		const bulletsHtml = (p.bullets || [])
			.map(
				(b, bIdx) => `
      <div class="bullet-input-row" data-bidx="${bIdx}">
        <input type="text" class="p-bullet-text" value="${escapeHtml(b)}">
        <button type="button" class="btn-remove-item remove-p-bullet" title="Remover" aria-label="Remover"><svg class="ic"><use href="#i-x"/></svg></button>
      </div>
    `,
			)
			.join("");

		const linksHtml = (p.links || [])
			.map(
				(l, lIdx) => `
      <div class="grid-2 bullet-input-row" style="margin-bottom: 6px;">
        <input type="text" class="p-link-label" placeholder="Rótulo (ex: GitHub)" value="${escapeHtml(l.label)}">
        <div class="flex-center">
          <input type="text" class="p-link-url" placeholder="URL" value="${escapeHtml(l.url)}">
          <button type="button" class="btn-remove-item remove-p-link" title="Remover" aria-label="Remover"><svg class="ic"><use href="#i-x"/></svg></button>
        </div>
      </div>
    `,
			)
			.join("");

		item.innerHTML = `
      <div class="visual-item-header">
        <span class="visual-item-title">Projeto ${idx + 1}</span>
        <button type="button" class="btn-remove-item remove-proj" title="Remover" aria-label="Remover"><svg class="ic"><use href="#i-x"/></svg></button>
      </div>
      <div class="grid-2">
        <div class="form-group">
          <label>Nome do Projeto</label>
          <input type="text" class="p-title" value="${escapeHtml(p.title)}">
        </div>
        <div class="form-group">
          <label>Stack Tecnológica (separada por vírgula)</label>
          <input type="text" class="p-stack" value="${escapeHtml(p.stack)}">
        </div>
      </div>
      <div class="form-group">
        <label>Bullets / Descrição do Projeto</label>
        <div class="bullet-list-builder" style="margin-bottom:12px;">
          ${bulletsHtml}
          <button type="button" class="btn btn-ghost btn-sm add-p-bullet-btn"><svg class="ic"><use href="#i-plus"/></svg>Adicionar Bullet</button>
        </div>
      </div>
      <div class="form-group">
        <label>Links do Projeto</label>
        <div class="bullet-list-builder">
          ${linksHtml}
          <button type="button" class="btn btn-ghost btn-sm add-p-link-btn"><svg class="ic"><use href="#i-plus"/></svg>Adicionar Link</button>
        </div>
      </div>
    `;

		// Remove Project
		item.querySelector(".remove-proj").onclick = () => {
			currentResume.projects.splice(idx, 1);
			populateForm();
			renderPreview();
		};

		// Text fields
		item.querySelector(".p-title").oninput = (evt) => {
			currentResume.projects[idx].title = evt.target.value;
			renderPreview();
		};
		item.querySelector(".p-stack").oninput = (evt) => {
			currentResume.projects[idx].stack = evt.target.value;
			renderPreview();
		};

		// Bullets listeners
		const bulletRows = item.querySelectorAll(".remove-p-bullet");
		bulletRows.forEach((btn, bIdx) => {
			const input = btn.previousElementSibling;
			input.oninput = (evt) => {
				currentResume.projects[idx].bullets[bIdx] = evt.target.value;
				renderPreview();
			};
			btn.onclick = () => {
				currentResume.projects[idx].bullets.splice(bIdx, 1);
				populateForm();
				renderPreview();
			};
		});

		item.querySelector(".add-p-bullet-btn").onclick = () => {
			if (!currentResume.projects[idx].bullets)
				currentResume.projects[idx].bullets = [];
			currentResume.projects[idx].bullets.push(
				"Descreva uma feature ou realização no projeto...",
			);
			populateForm();
			renderPreview();
		};

		// Links listeners
		const linkRows = item.querySelectorAll(".remove-p-link");
		linkRows.forEach((btn, lIdx) => {
			const row = btn.closest(".grid-2");
			const labelInput = row.querySelector(".p-link-label");
			const urlInput = row.querySelector(".p-link-url");

			labelInput.oninput = () => {
				currentResume.projects[idx].links[lIdx].label = labelInput.value;
				renderPreview();
			};
			urlInput.oninput = () => {
				currentResume.projects[idx].links[lIdx].url = urlInput.value;
				renderPreview();
			};
			btn.onclick = () => {
				currentResume.projects[idx].links.splice(lIdx, 1);
				populateForm();
				renderPreview();
			};
		});

		item.querySelector(".add-p-link-btn").onclick = () => {
			if (!currentResume.projects[idx].links)
				currentResume.projects[idx].links = [];
			currentResume.projects[idx].links.push({
				label: "Repositório",
				url: "https://github.com/...",
			});
			populateForm();
			renderPreview();
		};

		container.appendChild(item);
	});
}

function addProject() {
	if (!currentResume) return;
	if (!currentResume.projects) currentResume.projects = [];
	currentResume.projects.push({
		title: "Novo Projeto",
		stack: "React, Node.js",
		bullets: ["Implementei as principais funcionalidades..."],
		links: [],
	});
	populateForm();
	renderPreview();
}

// 4. Education
function renderEducationList() {
	const container = document.getElementById("education-list");
	container.innerHTML = "";

	const eds = currentResume.education || [];
	eds.forEach((e, idx) => {
		const item = document.createElement("div");
		item.className = "visual-item";
		item.innerHTML = `
      <div class="visual-item-header">
        <span class="visual-item-title">Educação ${idx + 1}</span>
        <button type="button" class="btn-remove-item remove-edu" title="Remover" aria-label="Remover"><svg class="ic"><use href="#i-x"/></svg></button>
      </div>
      <div class="grid-2">
        <div class="form-group">
          <label>Curso/Título</label>
          <input type="text" class="e-title" value="${escapeHtml(e.title)}">
        </div>
        <div class="form-group">
          <label>Instituição</label>
          <input type="text" class="e-sub" value="${escapeHtml(e.subtitle)}">
        </div>
      </div>
      <div class="form-group">
        <label>Período (ex: 2022 — 2025)</label>
        <input type="text" class="e-date" value="${escapeHtml(e.date)}">
      </div>
    `;

		item.querySelector(".remove-edu").onclick = () => {
			currentResume.education.splice(idx, 1);
			populateForm();
			renderPreview();
		};

		item.querySelector(".e-title").oninput = (evt) => {
			currentResume.education[idx].title = evt.target.value;
			renderPreview();
		};
		item.querySelector(".e-sub").oninput = (evt) => {
			currentResume.education[idx].subtitle = evt.target.value;
			renderPreview();
		};
		item.querySelector(".e-date").oninput = (evt) => {
			currentResume.education[idx].date = evt.target.value;
			renderPreview();
		};

		container.appendChild(item);
	});
}

function addEducation() {
	if (!currentResume) return;
	if (!currentResume.education) currentResume.education = [];
	currentResume.education.push({
		title: "Nova Formação",
		subtitle: "Universidade",
		date: "Período",
	});
	populateForm();
	renderPreview();
}

// 5. Languages
function renderLanguagesList() {
	const container = document.getElementById("languages-list");
	container.innerHTML = "";

	const langs = currentResume.languages || [];
	langs.forEach((l, idx) => {
		const item = document.createElement("div");
		item.className = "visual-item";
		item.innerHTML = `
      <div class="visual-item-header">
        <span class="visual-item-title">Idioma ${idx + 1}</span>
        <button type="button" class="btn-remove-item remove-lang" title="Remover" aria-label="Remover"><svg class="ic"><use href="#i-x"/></svg></button>
      </div>
      <div class="grid-2">
        <div class="form-group">
          <label>Idioma</label>
          <input type="text" class="l-name" value="${escapeHtml(l.name)}">
        </div>
        <div class="form-group">
          <label>Nível</label>
          <input type="text" class="l-level" value="${escapeHtml(l.level)}">
        </div>
      </div>
      <div class="form-group">
        <label>Observação/Nota</label>
        <input type="text" class="l-note" value="${escapeHtml(l.note)}">
      </div>
    `;

		item.querySelector(".remove-lang").onclick = () => {
			currentResume.languages.splice(idx, 1);
			populateForm();
			renderPreview();
		};

		item.querySelector(".l-name").oninput = (evt) => {
			currentResume.languages[idx].name = evt.target.value;
			renderPreview();
		};
		item.querySelector(".l-level").oninput = (evt) => {
			currentResume.languages[idx].level = evt.target.value;
			renderPreview();
		};
		item.querySelector(".l-note").oninput = (evt) => {
			currentResume.languages[idx].note = evt.target.value;
			renderPreview();
		};

		container.appendChild(item);
	});
}

function addLanguage() {
	if (!currentResume) return;
	if (!currentResume.languages) currentResume.languages = [];
	currentResume.languages.push({
		name: "Novo Idioma",
		level: "Fluência",
		note: "Nota adicional",
	});
	populateForm();
	renderPreview();
}

// =============================================================================
// Vagas: carregadas uma vez e filtradas no navegador (filtros combináveis)
// =============================================================================
let allJobs = [];
let jobsMeta = {};
let jobsShown = 40;
const JOBS_PAGE = 40;

const norm = (s) =>
	String(s || "")
		.toLowerCase()
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "");
const stripEmoji = (s) =>
	String(s || "")
		.replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\uFE0F]/gu, "")
		.replace(/\s+/g, " ")
		.trim();
const jobText = (j) =>
	norm(
		`${j.title} ${j.company} ${(j.tags || []).join(" ")} ${j.description || ""}`,
	);

function jobPlace(j) {
	if (j.location_type === "bh") return "bh";
	return /internacional|aceita brasil|pais nao informado|confirme o pais/.test(
		norm(j.location),
	)
		? "intl"
		: "remote_br";
}

const TECH_RE = {
	fde_ai: /forward[- ]deployed|\bfde\b|applied ai|ai engineer|agentic|ai agents?|\bmcp\b|\brag\b|\bllms?\b|generative ai|ia generativa|evals|platform engineer/,
	data: /\bdata\b|dados|machine learning|\bml\b|\bai\b|\bia\b|\bllm|\brag\b|databricks|analytics/,
	fullstack: /full[ -]?stack/,
	backend:
		/back[ -]?end|\bnode|\btypescript\b|python|golang|\bgo\b|\bjava\b|\.net|\bc#|kotlin/,
	devops:
		/devops|\bsre\b|site reliability|cloud|platform engineer|kubernetes|\baws\b|\bgcp\b|azure|terraform|infra/,
	frontend: /front[ -]?end|\breact\b|next\.?js|typescript|angular|\bvue\b/,
	mobile: /mobile|android|\bios\b|react native|flutter|kotlin|swift/,
};

const JOB_FACETS = [
	{
		key: "sector",
		label: "Setor",
		options: [
			["all", "Todos"],
			["saude", "Saúde"],
			["edtech", "Educação"],
			["tech", "Tecnologia"],
		],
		test: (j, v) => (j.sector || "tech") === v,
	},
	{
		key: "place",
		label: "Local",
		options: [
			["all", "Todos"],
			["remote_br", "Remoto no Brasil"],
			["intl", "Remoto internacional"],
			["bh", "Grande BH"],
		],
		test: (j, v) => jobPlace(j) === v,
	},
	{
		key: "tech",
		label: "Tecnologia & Tendências",
		options: [
			["all", "Todas"],
			["fde_ai", "Tendências IA & FDE 2027"],
			["data", "Dados & IA"],
			["fullstack", "Full Stack"],
			["backend", "Back-end"],
			["devops", "DevOps & Cloud"],
			["frontend", "Front-end"],
			["mobile", "Mobile"],
		],
		test: (j, v) => Boolean(TECH_RE[v]?.test(jobText(j))),
	},
	{
		key: "source",
		label: "Origem",
		options: [
			["all", "Todas"],
			["empresa", "Site da empresa"],
			["agregador", "Agregadores"],
			["comunidade", "Comunidades"],
		],
		test: (j, v) => j.source_type === v,
	},
	// Vagas salvas, candidaturas e currículos adaptados (no navegador ou, com login, na nuvem)
	{
		key: "track",
		label: "Minhas vagas",
		options: [
			["all", "Todas"],
			["saved", "Salvas"],
			["applied", "Apliquei"],
			["adapted", "Adaptei o currículo"],
		],
		test: (j, v) => {
			const t = jobTracking[j.id] || {};
			return v === "saved"
				? !!t.saved
				: v === "applied"
					? !!t.applied_at
					: !!t.adapted_at;
		},
	},
];
const activeFacets = () =>
	JOB_FACETS.filter((f) => !f.requiresLogin || cloudUser);

const DEFAULT_JOB_FILTERS = {
	sector: "all",
	place: "all",
	tech: "all",
	source: "all",
	track: "all",
	q: "",
	sort: "match",
};
let jobFilters = { ...DEFAULT_JOB_FILTERS, ...store.get("job_filters", {}) };
// Limpa filtro obsoleto "php" caso estivesse salvo no navegador
if (jobFilters.tech && jobFilters.tech !== "all" && !TECH_RE[jobFilters.tech]) {
	jobFilters.tech = "all";
	store.set("job_filters", jobFilters);
}

function setupJobSearchListeners() {
	const input = document.getElementById("jobSearchQuery");
	const sort = document.getElementById("jobSort");
	input.value = jobFilters.q;
	sort.value = jobFilters.sort;

	let t = null;
	input.addEventListener("input", () => {
		clearTimeout(t);
		t = setTimeout(() => {
			jobFilters.q = input.value.trim();
			jobsShown = JOBS_PAGE;
			applyJobFilters();
		}, 200);
	});
	sort.addEventListener("change", () => {
		jobFilters.sort = sort.value;
		applyJobFilters();
	});

	document.getElementById("jobFacets").addEventListener("click", (e) => {
		const chip = e.target.closest("[data-facet]");
		if (!chip || chip.disabled) return;
		jobFilters[chip.dataset.facet] = chip.dataset.value;
		jobsShown = JOBS_PAGE;
		applyJobFilters();
	});

	document.getElementById("btnClearFilters").addEventListener("click", () => {
		jobFilters = { ...DEFAULT_JOB_FILTERS, sort: jobFilters.sort };
		input.value = "";
		applyJobFilters();
	});

	document
		.getElementById("btnRefreshJobs")
		.addEventListener("click", () => loadJobs(true));
}

async function loadJobs(forceRefresh = false) {
	const list = document.getElementById("jobsList");
	if (forceRefresh)
		showLoader(
			"Coletando vagas de todas as fontes… pode levar alguns minutos.",
			true,
		);
	else if (!allJobs.length) list.innerHTML = skeletonCards(3);
	try {
		const res = await fetch(
			`/api/jobs?search=todas&limit=1000&refresh=${forceRefresh}${forceRefresh ? `&_t=${Date.now()}` : ""}`,
			forceRefresh ? { cache: "no-store" } : undefined,
		);
		const data = await res.json();
		if (!res.ok || !data.success)
			throw new Error(data.error || "Erro ao carregar vagas.");
		allJobs = data.jobs || [];
		jobsMeta = data;
		const navCount = document.getElementById("jobsNavCount");
		if (navCount) navCount.textContent = allJobs.length || "";
		const discarded = Object.values(data.discarded || {}).reduce(
			(a, b) => a + b,
			0,
		);
		const updated = document.getElementById("jobsLastUpdated");
		if (updated && data.last_updated) {
			updated.innerHTML =
				`Vagas reais e ativas, coletadas diariamente às 07:00. Última coleta: <strong>${escapeHtml(data.last_updated)}</strong>` +
				(discarded
					? ` · <span class="has-tip" title="${escapeHtml(
							Object.entries(data.discarded)
								.map(([k, v]) => `${v}: ${k}`)
								.join("\n"),
						)}">${discarded} vagas fantasmas, antigas ou duplicadas descartadas</span>`
					: "");
		}
		if (forceRefresh) {
			notify(
				data.cooldown_notice || `${allJobs.length} vagas ativas atualizadas agora.`,
				data.cooldown_notice ? "info" : "success",
			);
		}
		applyJobFilters();
	} catch (err) {
		list.innerHTML = `<div class="empty-state">${icon("alert")}<h3>Não foi possível carregar as vagas</h3><p>${escapeHtml(err.message)}</p></div>`;
	} finally {
		if (forceRefresh) hideLoader();
	}
}

function skeletonCards(n) {
	return Array.from(
		{ length: n },
		() =>
			'<div class="job-card skeleton"><div class="sk sk-title"></div><div class="sk sk-line"></div><div class="sk sk-line short"></div></div>',
	).join("");
}

// Vagas acompanhadas que saíram da coleta (encerradas) continuam visíveis em "Minhas vagas".
function jobsUniverse(includeClosed = (jobFilters.track || "all") !== "all") {
	if (!includeClosed) return allJobs;
	const ids = new Set(allJobs.map((j) => j.id));
	const closed = Object.entries(jobTracking)
		.filter(([id]) => !ids.has(id))
		.map(([id, t]) => ({
			id,
			title: t.title || "Vaga",
			company: t.company || "",
			url: t.url || "#",
			location: t.location || "",
			source: t.source,
			source_type: t.source_type,
			sector: t.sector,
			modalities: [],
			tags: [],
			description: "",
			days_ago: null,
			closed: true,
		}));
	return allJobs.concat(closed);
}

function jobMatchesFilters(j, except = null) {
	for (const f of activeFacets()) {
		if (f.key === except) continue;
		const v = jobFilters[f.key];
		if (v && v !== "all" && !f.test(j, v)) return false;
	}
	if (jobFilters.q) {
		const text = jobText(j) + " " + norm(j.location);
		if (
			!norm(jobFilters.q)
				.split(/\s+/)
				.every((tok) => text.includes(tok))
		)
			return false;
	}
	return true;
}

function renderFacets() {
	const box = document.getElementById("jobFacets");
	box.innerHTML = activeFacets()
		.map((f) => {
			// Contagem de cada opção considerando os demais filtros ativos.
			// Em "Minhas vagas", as contagens incluem vagas acompanhadas que já foram encerradas.
			const base = jobsUniverse(f.key === "track" ? true : undefined).filter(
				(j) => jobMatchesFilters(j, f.key),
			);
			const chips = f.options
				.map(([value, label]) => {
					const count =
						value === "all"
							? base.filter((j) => !j.closed).length
							: base.filter((j) => f.test(j, value)).length;
					const active = (jobFilters[f.key] || "all") === value;
					const disabled = !active && value !== "all" && count === 0;
					return `<button type="button" class="chip${active ? " active" : ""}" data-facet="${f.key}" data-value="${value}" ${disabled ? "disabled" : ""}>
        ${escapeHtml(label)}<span class="chip-count">${count}</span></button>`;
				})
				.join("");
			return `<div class="facet-row"><span class="facet-label">${f.label}</span><div class="facet-chips">${chips}</div></div>`;
		})
		.join("");
}

function applyJobFilters() {
	store.set("job_filters", jobFilters);
	renderFacets();

	const candidateSkills = getCandidateSkillsList();
	const visible = jobsUniverse()
		.filter((j) => jobMatchesFilters(j))
		.map((j) => ({ ...j, ...evaluateJobMatch(j, candidateSkills) }));

	visible.sort(
		jobFilters.sort === "recent"
			? (a, b) => (a.days_ago ?? 99) - (b.days_ago ?? 99) || b.score - a.score
			: (a, b) => b.score - a.score || (a.days_ago ?? 99) - (b.days_ago ?? 99),
	);

	const isFiltered =
		JSON.stringify({ ...jobFilters, sort: "" }) !==
		JSON.stringify({ ...DEFAULT_JOB_FILTERS, sort: "" });
	document
		.getElementById("btnClearFilters")
		.classList.toggle("hidden", !isFiltered);
	const fromCompanies = visible.filter(
		(j) => j.source_type === "empresa",
	).length;
	const highMatch = visible.filter((j) => j.score >= 98).length;
	document.getElementById("jobsCount").innerHTML = allJobs.length
		? `<strong>${visible.length}</strong> de ${allJobs.length} vagas · ${fromCompanies} direto do site da empresa${highMatch ? ` · <strong>🔥 ${highMatch} com 98%+ match</strong>` : ""}`
		: "Nenhuma vaga no banco ainda.";

	const list = document.getElementById("jobsList");
	if (!visible.length) {
		list.innerHTML = `<div class="empty-state">${icon("search")}<h3>Nenhuma vaga com esses filtros</h3>
      <p>${jobFilters.tech === "php" ? "Vagas de PHP/Moodle são raras: as fontes específicas (Moodle.org, ProgramaThor, phpdevbr) são verificadas todo dia." : "Tente remover algum filtro ou buscar outro termo."}</p></div>`;
		return;
	}

	list.innerHTML =
		visible
			.slice(0, jobsShown)
			.map((j, idx) => jobCardHtml(j, idx))
			.join("") +
		(visible.length > jobsShown
			? `<button type="button" class="btn btn-secondary btn-block" id="btnMoreJobs">Mostrar mais ${Math.min(JOBS_PAGE, visible.length - jobsShown)} vagas</button>`
			: "");

	list.querySelectorAll("[data-adapt]").forEach((btn) => {
		btn.addEventListener("click", () =>
			transferJobToOptimizer(visible[Number(btn.dataset.adapt)]),
		);
	});
	list.querySelectorAll("[data-track]").forEach((btn) => {
		btn.addEventListener("click", () =>
			toggleJobTrack(visible[Number(btn.dataset.job)], btn.dataset.track),
		);
	});
	document.getElementById("btnMoreJobs")?.addEventListener("click", () => {
		jobsShown += JOBS_PAGE;
		applyJobFilters();
	});
}

function getCandidateSkillsList() {
	const skills = [];
	if (Array.isArray(careerProfile?.skills)) {
		careerProfile.skills.forEach((s) => {
			const clean = String(s || "").trim();
			if (clean.length > 1) skills.push(clean);
		});
	}
	(currentResume?.skills || []).forEach((group) => {
		(group.items || []).forEach((item) =>
			skills.push(
				...item
					.split(/[&,/()]+|\be\b|\band\b/)
					.map((s) => s.trim())
					.filter((s) => s.length > 1),
			),
		);
	});
	if (!skills.length)
		skills.push(
			"React",
			"TypeScript",
			"Node.js",
			"Python",
			"AWS",
			"Docker",
			"DevOps",
			"PostgreSQL",
			"CI/CD",
		);
	return [...new Set(skills)];
}

const JOB_REQUIREMENT_PATTERNS = [
	["TypeScript", /\btypescript\b/i],
	["JavaScript", /\bjavascript\b|\bes6\b/i],
	["Python", /\bpython\b/i],
	["Java", /\bjava\b(?!script)/i],
	["Kotlin", /\bkotlin\b/i],
	["Go", /\bgolang\b|\bgo (developer|engineer)\b|\b(?:with|in|com|em) go\b(?![- ](?:to|live|beyond))/i],
	["C#/.NET", /\bc#|\.net\b|\bdotnet\b|asp\.net/i],
	["PHP", /\bphp\b/i],
	["Ruby/Rails", /\bruby\b|\brails\b/i],
	["Rust", /\brust\b/i],
	["SQL", /\bsql\b/i],
	["React", /\breact(\.js|js)?\b(?! native)/i],
	["Next.js", /\bnext\.?js\b/i],
	["Angular", /\bangular\b/i],
	["Vue.js", /\bvue(\.js|js)?\b/i],
	["React Native", /\breact native\b|\bexpo\b/i],
	["Flutter", /\bflutter\b/i],
	["Tailwind CSS", /\btailwind/i],
	["Node.js", /\bnode(\.js|js)?\b/i],
	["NestJS", /\bnest(\.js|js)?\b/i],
	["Express", /\bexpress(\.js|js)?\b/i],
	["FastAPI", /\bfastapi\b/i],
	["Django", /\bdjango\b/i],
	["Spring Boot", /\bspring( boot)?\b/i],
	["Laravel", /\blaravel\b/i],
	["GraphQL", /\bgraphql\b/i],
	["gRPC", /\bgrpc\b/i],
	["REST APIs", /\brest(ful)?\b|\bapis? rest/i],
	["Microsserviços", /micro-?servi[cç]|microservices?/i],
	["PostgreSQL", /\bpostgres(ql)?\b/i],
	["MySQL", /\bmysql\b/i],
	["MongoDB", /\bmongo(db)?\b/i],
	["Redis", /\bredis\b/i],
	["DynamoDB", /\bdynamodb\b/i],
	["Elasticsearch", /\belastic(search)?\b|\bopensearch\b/i],
	["Kafka", /\bkafka\b/i],
	["RabbitMQ", /\brabbit ?mq\b/i],
	["AWS SQS/SNS", /\bsqs\b|\bsns\b/i],
	["Supabase", /\bsupabase\b/i],
	["BigQuery", /\bbigquery\b/i],
	["Spark", /\bspark\b/i],
	["Airflow", /\bairflow\b/i],
	["AWS", /\baws\b|amazon web services/i],
	["GCP", /\bgcp\b|google cloud/i],
	["Azure", /\bazure\b/i],
	["Docker", /\bdocker\b|containers?\b/i],
	["Kubernetes", /\bkubernetes\b|\bk8s\b|\beks\b|\bgke\b|\baks\b/i],
	["Terraform", /\bterraform\b|infrastructure as code|\biac\b/i],
	["CI/CD", /\bci\s*\/\s*cd\b|github actions|gitlab ci|jenkins/i],
	["Observabilidade", /observabil|prometheus|grafana|opentelemetry|datadog|new relic/i],
	["Serverless", /serverless|\blambda\b|cloud functions/i],
	["Testes automatizados", /\b(unit|integration|e2e) tests?|testes? (unit|automatizad|de integra)|\bjest\b|\bvitest\b|\bcypress\b|\bplaywright\b|\bpytest\b|\btdd\b/i],
	["System Design", /system design|arquitetura de software|\bsolid\b|escalabilidade/i],
	["Event-driven", /event[- ]driven|orientad[oa] a eventos|event sourcing|\bcqrs\b/i],
	["Segurança/OWASP", /\bowasp\b|devsecops|appsec|oauth|\bjwt\b|\bsso\b|keycloak/i],
	["LLMs / GenAI", /\bllms?\b|generative ai|ia generativa|genai|openai|gemini|anthropic|langchain/i],
	["RAG / Vector DB", /\brag\b|retrieval[- ]augmented|pgvector|vector (db|database)|embeddings?/i],
	["AI Agents / MCP", /\bmcp\b|model context protocol|ai agents?|agentes? de ia|agentic|tool calling/i],
	["Machine Learning", /machine learning|\bmlops\b|pytorch|tensorflow/i],
	["HL7/FHIR", /\bfhir\b|\bhl7\b|\bdicom\b/i],
	["LGPD/HIPAA", /\blgpd\b|\bhipaa\b|\bgdpr\b/i],
	["Moodle/LMS", /\bmoodle\b|\blms\b|\blti\b|\bscorm\b/i],
	["Pagamentos/Stripe", /\bpix\b|payments?|pagamentos?|stripe/i],
];

function evaluateJobMatch(job, candidateSkills) {
	const rawJobText = `${job.title || ""} ${(job.tags || []).join(" ")} ${job.description || ""}`;
	const text = ` ${norm(rawJobText)} `;
	const matched = candidateSkills.filter((skill) => {
		const s = norm(skill);
		if (s.length < 2 || s.split(" ").length > 3) return false;
		const re = new RegExp(
			`(^|[^a-z0-9])${s.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}([^a-z0-9]|$)`,
		);
		return re.test(text);
	});
	const uniqueMatches = [...new Set(matched)];

	// Detecta requisitos pedidos pela vaga que NÃO aparecem no currículo atual
	const cvFullText = `${resumeSearchBlob(currentResume || {})} ${candidateSkills.join(" ")}`;
	const missingSkills = [];
	const matchedNormSet = new Set(uniqueMatches.map((m) => norm(m)));
	for (const [label, re] of JOB_REQUIREMENT_PATTERNS) {
		if (!re.test(rawJobText)) continue;
		if (re.test(cvFullText) || matchedNormSet.has(norm(label))) continue;
		missingSkills.push(label);
	}

	// Score explicável: recompensa alta cobertura real da stack + zero requisitos faltantes + alinhamento de cargo/localidade
	const totalDetected = uniqueMatches.length + missingSkills.length;
	const coverage = totalDetected > 0 ? uniqueMatches.length / totalDetected : 0.65;
	let score = 52 + Math.min(28, uniqueMatches.length * 6);
	if (uniqueMatches.length >= 2 && missingSkills.length === 0) {
		score += 14; // 100% dos requisitos detectados estão no perfil
	} else if (coverage >= 0.8 && uniqueMatches.length >= 2) {
		score += 9;
	} else {
		score -= Math.min(18, missingSkills.length * 4);
	}

	// Bônus por alinhamento com o cargo-alvo do perfil/currículo
	const targetRoleText = norm(`${careerProfile?.role || ""} ${careerProfile?.area || ""} ${currentResume?.title || ""}`);
	const titleNorm = norm(job.title || "");
	const roleKeywords = ["full stack", "fullstack", "software engineer", "backend", "back-end", "frontend", "front-end", "cloud", "devops", "ai engineer", "node", "react", "python", "typescript"];
	if (roleKeywords.some((kw) => targetRoleText.includes(kw) && titleNorm.includes(kw))) {
		score += 5;
	}

	const isHealthcare = job.sector === "saude";
	const isEdTech = job.sector === "edtech";
	if (isHealthcare || isEdTech) score += 6;
	if (job.location_type === "bh") score += 6;
	else if (job.location_type === "remote") score += 5;
	if (job.source_type === "empresa") score += 2;
	score = Math.max(35, Math.min(99, Math.round(score)));
	return {
		score,
		matchedSkills: uniqueMatches.slice(0, 6),
		missingSkills: missingSkills.slice(0, 6),
		isHealthcare,
		isEdTech,
		isInternational: jobPlace(job) === "intl",
	};
}

function relativeDays(d) {
	if (d === null || d === undefined) return null;
	return d === 0 ? "hoje" : d === 1 ? "ontem" : `há ${d} dias`;
}

function jobCardHtml(job, idx) {
	const place = jobPlace(job);
	const loc = stripEmoji(job.location);
	const chips = [];
	if (job.source_type === "empresa")
		chips.push(
			`<span class="meta-chip verified" title="Lida direto da página de carreiras oficial da empresa">${icon("shield")}Site da empresa</span>`,
		);
	else if (job.source_type === "comunidade")
		chips.push(
			`<span class="meta-chip" title="${escapeHtml(job.source || "")}">${icon("users")}${escapeHtml(job.source?.replace(/^Comunidade /, "") || "Comunidade")}</span>`,
		);
	else
		chips.push(
			`<span class="meta-chip" title="${job.verified ? "Link conferido na coleta" : "Agregador de vagas"}">${icon("link")}${escapeHtml(job.source || "Agregador")}</span>`,
		);
	const rel = relativeDays(job.days_ago);
	if (rel)
		chips.push(
			`<span class="meta-chip ${job.days_ago <= 7 ? "fresh" : ""}">${icon("clock")}Publicada ${rel}</span>`,
		);
	(job.modalities || [])
		.slice(0, 2)
		.forEach((m) =>
			chips.push(
				`<span class="meta-chip">${icon("briefcase")}${escapeHtml(m)}</span>`,
			),
		);
	if (job.expires_at) {
		const d = new Date(job.expires_at);
		if (!Number.isNaN(d.getTime()))
			chips.push(
				`<span class="meta-chip">${icon("calendar")}Inscrições até ${d.toLocaleDateString("pt-BR", { timeZone: "UTC" })}</span>`,
			);
	}
	if (job.isHealthcare)
		chips.push(`<span class="meta-chip sector">Saúde</span>`);
	if (job.isEdTech)
		chips.push(`<span class="meta-chip sector">Educação</span>`);
	if (job.niche)
		chips.push(
			`<span class="meta-chip niche" title="Fonte de nicho: anúncios ficam até 60 dias — confirme se ainda está aberta">${icon("target")}Nicho ${escapeHtml(job.niche)}</span>`,
		);

	// Acompanhamento (com login)
	const track = jobTracking[job.id] || {};
	const trackChips = [];
	if (job.closed)
		trackChips.push(
			`<span class="meta-chip niche" title="A vaga saiu da coleta diária (encerrada ou expirada)">${icon("alert")}Não está mais ativa</span>`,
		);
	if (track.applied_at)
		trackChips.push(
			`<span class="meta-chip verified" title="Etapa atual do processo">${icon("send")}${escapeHtml(stageLabel(track.stage))} · inscrição em ${formatDateBR(track.applied_at)}</span>`,
		);
	if (track.adapted_at)
		trackChips.push(
			`<span class="meta-chip sector">${icon("sparkles")}Currículo adaptado em ${formatDateBR(track.adapted_at)}</span>`,
		);
	chips.unshift(...trackChips);

	const salary =
		job.salary && !/^(PJ|CLT|Freelance|Contrato)/.test(job.salary)
			? `<span class="job-salary">${escapeHtml(job.salary)}</span>`
			: "";
	const scoreCls = job.score >= 85 ? "high" : job.score >= 70 ? "mid" : "low";

	return `
    <article class="job-card">
      <div class="job-head">
        <div class="job-heading">
          <h3 class="job-title">${escapeHtml(job.title)}</h3>
          <div class="job-sub">
            <span class="job-company">${icon("building")}${escapeHtml(job.company)}</span>
            <span class="job-loc">${icon(place === "bh" ? "pin" : place === "intl" ? "globe" : "home")}${escapeHtml(loc)}</span>
          </div>
        </div>
        <div class="match ${scoreCls}" title="Compatibilidade com seu currículo, setores e localidade">
          <span class="match-value">${job.score}%</span><span class="match-label">match</span>
        </div>
      </div>
      <div class="job-meta">${chips.join("")}</div>
      ${job.description ? `<p class="job-excerpt">${escapeHtml(job.description)}</p>` : ""}
      <div class="job-foot">
        <div class="job-skills-stack">
          ${job.matchedSkills.length ? `<div class="job-skills"><span class="skills-label">Você tem:</span>${job.matchedSkills.map((s) => `<span class="skill-tag">${escapeHtml(s)}</span>`).join("")}</div>` : ""}
          ${(job.missingSkills || []).length ? `<div class="job-skills job-skills-missing"><span class="skills-label missing">Falta no CV:</span>${job.missingSkills.map((s) => `<span class="skill-tag missing" title="Pedido na vaga, não encontrado no seu currículo atual">${escapeHtml(s)}</span>`).join("")}</div>` : ""}
          ${salary ? `<div class="job-skills">${salary}</div>` : ""}
        </div>
        <div class="job-actions">
          <button type="button" class="btn btn-icon-only toggle${track.saved ? " on" : ""}" data-track="saved" data-job="${idx}" aria-pressed="${!!track.saved}" title="${track.saved ? "Remover das vagas salvas" : "Salvar vaga"}">${icon("bookmark")}</button>
          <button type="button" class="btn btn-secondary btn-sm toggle${track.applied_at ? " on" : ""}" data-track="applied" data-job="${idx}" title="${track.applied_at ? "Abrir o acompanhamento desta candidatura" : "Marque quando enviar sua candidatura: ela entra na planilha de acompanhamento"}">${icon(track.applied_at ? "table" : "send")}${track.applied_at ? "Ver candidatura" : "Apliquei"}</button>
          <a href="${escapeHtml(job.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Ver vaga ${icon("external")}</a>
          ${job.closed ? "" : `<button type="button" class="btn btn-primary btn-sm" data-adapt="${idx}">${icon("sparkles")}Adaptar currículo</button>`}
        </div>
      </div>
    </article>`;
}

function transferJobToOptimizer(job) {
	trackJob(job, { adapted_at: new Date().toISOString() }).catch((err) =>
		console.warn("[tracking] adaptar:", err.message),
	);
	jobDescriptionInput.value = `VAGA: ${job.title} — ${job.company}\nLOCAL: ${stripEmoji(job.location)}\nLINK: ${job.url}\n\nDESCRIÇÃO:\n${job.description || ""}`;
	switchTab("tab-optimize");
	jobDescriptionInput.focus();
	notify(
		"Descrição da vaga preenchida. Abra o link para colar o texto completo, se quiser mais precisão.",
		"info",
		{ timeout: 6000 },
	);
}

// =============================================================================
// Ideias de projetos (backlog automático, persistente e evolutivo)
// =============================================================================
const IDEAS_LOCAL_KEY = "project_ideas_state";
let ideasLoaded = false;
let ideasStatusFilter = "all";
let ideasState = store.get(IDEAS_LOCAL_KEY, {
	ideas: [],
	statuses: {}, // id -> "planned" | "in_progress" | "done"
	dismissed: [], // lista de { id, title } descartados pelo usuário
	analysis: null,
	jobs_updated_at: "",
	updated_at: "",
	generated_by: "catalogo",
});

function saveIdeasState() {
	store.set(IDEAS_LOCAL_KEY, ideasState);
	updateIdeasBadge();
}

function updateIdeasBadge() {
	const badge = document.getElementById("ideasNavCount");
	if (!badge) return;
	const activeCount = (ideasState.ideas || []).filter(
		(i) => ideasState.statuses?.[i.id] !== "done",
	).length;
	badge.textContent = activeCount ? String(activeCount) : "";
}

function ideaSlug(title = "") {
	return String(title || "")
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 72);
}

function mergeIdeasLists(localList = [], serverList = [], dismissed = []) {
	const dismissedIds = new Set(
		(dismissed || []).map((d) => (typeof d === "string" ? d : d.id)),
	);
	const byId = new Map();
	for (const raw of [...serverList, ...localList]) {
		if (!raw || !raw.title) continue;
		const id = raw.id || ideaSlug(raw.title);
		if (dismissedIds.has(id)) continue;
		const item = { ...raw, id, version: Math.max(1, Number(raw.version) || 1) };
		const prev = byId.get(id);
		if (!prev) {
			byId.set(id, item);
		} else {
			const pickNew =
				item.version > prev.version ||
				(item.version === prev.version &&
					String(item.updated_at || "") > String(prev.updated_at || ""));
			if (pickNew) byId.set(id, item);
		}
	}
	return [...byId.values()];
}

async function fetchIdeasApi(payload) {
	const res = await fetch("/api/project-ideas", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(payload),
	});
	const contentType = res.headers.get("content-type") || "";
	if (!contentType.includes("application/json")) {
		throw new Error(
			"Servidor local desatualizado para /api/project-ideas. Reinicie o `npm run server`.",
		);
	}
	const data = await res.json();
	if (!res.ok || !data.success) {
		throw new Error(data.error || "Erro ao processar ideias de projetos.");
	}
	return data;
}

async function loadProjectIdeas() {
	const container = document.getElementById("ideasResult");
	if (!container) return;

	// Exibe imediatamente o que já existe salvo no navegador enquanto sincroniza lacunas
	if (ideasState.ideas?.length && ideasState.analysis) {
		updateIdeasBadge();
		renderProjectIdeas(container);
	}

	try {
		const data = await fetchIdeasApi({
			action: "sync",
			resume: currentResume,
		});
		ideasLoaded = true;
		ideasState.ideas = mergeIdeasLists(
			ideasState.ideas,
			data.ideas || [],
			ideasState.dismissed,
		);
		ideasState.analysis = data.analysis;
		ideasState.jobs_updated_at = data.jobs_updated_at || ideasState.jobs_updated_at;
		ideasState.updated_at = data.updated_at || ideasState.updated_at;
		if (!ideasState.generated_by) ideasState.generated_by = data.generated_by || "catalogo";
		saveIdeasState();
		renderProjectIdeas(container);
	} catch (err) {
		if (!ideasState.ideas?.length) {
			container.innerHTML = `<div class="empty-state">${icon("alert")}<h3>Não foi possível carregar as ideias</h3><p>${escapeHtml(err.message)}</p></div>`;
		}
	}
}

async function generateNewProjectIdeas() {
	const container = document.getElementById("ideasResult");
	const btn = document.getElementById("btnGenerateIdeas");
	const useAi = document.getElementById("ideasUseAi")?.checked ?? true;
	if (!currentResume) return;

	const existingTitles = [
		...(ideasState.ideas || []).map((i) => i.title),
		...(ideasState.dismissed || []).map((d) => (typeof d === "string" ? d : d.title)),
	].filter(Boolean);

	btn.disabled = true;
	showLoader(
		useAi
			? "Gerando novas ideias inéditas com IA…"
			: "Buscando novas ideias diferentes no catálogo…",
		true,
	);
	try {
		const data = await fetchIdeasApi({
			action: "new",
			resume: currentResume,
			customApiKey: customApiKeyInput.value || null,
			useAi,
			count: 3,
			existingTitles,
		});
		const existingIds = new Set((ideasState.ideas || []).map((i) => i.id));
		const fresh = (data.ideas || []).filter((i) => !existingIds.has(i.id));
		ideasState.analysis = data.analysis || ideasState.analysis;
		ideasState.jobs_updated_at = data.jobs_updated_at || ideasState.jobs_updated_at;
		ideasState.updated_at = data.updated_at || new Date().toISOString();
		ideasState.generated_by = data.generated_by || ideasState.generated_by;
		ideasState.warning = data.warning || "";
		if (fresh.length) {
			ideasState.ideas = [...fresh, ...(ideasState.ideas || [])];
			saveIdeasState();
			renderProjectIdeas(container);
			notify(
				`${fresh.length} ${fresh.length === 1 ? "nova ideia adicionada" : "novas ideias adicionadas"} à sua lista.`,
				"success",
			);
		} else {
			saveIdeasState();
			renderProjectIdeas(container);
			notify(
				"Todas as ideias do catálogo já estão na sua lista. Ative a IA ou clique em “Melhorar” em uma ideia existente.",
				"info",
			);
		}
	} catch (err) {
		notify(err.message, "error");
	} finally {
		btn.disabled = false;
		hideLoader();
	}
}

async function improveProjectIdeaById(id) {
	const container = document.getElementById("ideasResult");
	const idx = (ideasState.ideas || []).findIndex((i) => i.id === id);
	if (idx < 0 || !currentResume) return;
	const target = ideasState.ideas[idx];
	const useAi = document.getElementById("ideasUseAi")?.checked ?? true;

	const cardBtn = container.querySelector(`[data-improve-idea="${CSS.escape(id)}"]`);
	const headerBtn = document.getElementById("btnImproveNextIdea");
	if (cardBtn) cardBtn.disabled = true;
	if (headerBtn) headerBtn.disabled = true;

	showLoader(`Evoluindo "${target.title}" para v${(target.version || 1) + 1}…`, true);
	try {
		const data = await fetchIdeasApi({
			action: "improve",
			idea: target,
			resume: currentResume,
			customApiKey: customApiKeyInput.value || null,
			useAi,
		});
		if (data.idea) {
			ideasState.ideas[idx] = data.idea;
			ideasState.analysis = data.analysis || ideasState.analysis;
			ideasState.updated_at = data.updated_at || new Date().toISOString();
			ideasState.warning = data.warning || "";
			saveIdeasState();
			renderProjectIdeas(container);
			notify(
				`Ideia evoluída para v${data.idea.version}: ${data.idea.improved_note || "escopo técnico aprofundado."}`,
				"success",
			);
		}
	} catch (err) {
		notify(err.message, "error");
	} finally {
		if (cardBtn) cardBtn.disabled = false;
		if (headerBtn) headerBtn.disabled = false;
		hideLoader();
	}
}

function improveNextProjectIdea() {
	const candidates = (ideasState.ideas || []).filter(
		(i) => ideasState.statuses?.[i.id] !== "done",
	);
	if (!candidates.length) {
		return generateNewProjectIdeas();
	}
	candidates.sort((a, b) => {
		const dv = (a.version || 1) - (b.version || 1);
		if (dv !== 0) return dv;
		return String(a.updated_at || "").localeCompare(String(b.updated_at || ""));
	});
	return improveProjectIdeaById(candidates[0].id);
}

const ROADMAP_12M_KEY = "career_roadmap_12m_v1";
const CORE_STACK_12 = [
	"TypeScript",
	"Node.js",
	"React",
	"Python",
	"PostgreSQL",
	"Redis",
	"AWS",
	"Docker",
	"Kubernetes",
	"Terraform",
	"LLMs / IA generativa",
	"RAG / Vector DB",
];
const ROADMAP_12M = [
	{ id: "m12", period: "Meses 1–2", focus: "Backend e System Design", delivery: "API robusta, autenticação, filas e testes automatizados" },
	{ id: "m34", period: "Meses 3–4", focus: "AI Engineering", delivery: "Plataforma RAG com citações e avaliação de respostas (evals)" },
	{ id: "m56", period: "Meses 5–6", focus: "Cloud e DevOps", delivery: "Deploy AWS, Docker, Terraform e CI/CD automatizado" },
	{ id: "m78", period: "Meses 7–8", focus: "Segurança e Observabilidade", delivery: "Logs, tracing (OpenTelemetry), métricas e controle de acesso" },
	{ id: "m910", period: "Meses 9–10", focus: "Produto e Arquitetura", delivery: "Evoluir um projeto flagship para SaaS multi-tenant" },
	{ id: "m1112", period: "Meses 11–12", focus: "Mercado Internacional", delivery: "Portfólio em inglês, entrevistas técnicas e candidaturas globais" },
];

function renderProjectIdeas(container) {
	const a = ideasState.analysis;
	if (!a) return;

	const maxJobs = Math.max(1, ...(a.top_demand || []).map((s) => s.jobs));
	const STATUS_GAP = {
		proven: "Comprovado por projeto",
		unproven: "No currículo, sem projeto",
		missing: "Falta no currículo",
	};
	const statusOf = (s) =>
		s.proven_by_project ? "proven" : s.in_resume ? "unproven" : "missing";

	const rows = (a.top_demand || [])
		.slice(0, 15)
		.map((s) => {
			const st = statusOf(s);
			return `<div class="demand-row" title="${escapeHtml((s.sample_jobs || []).join("\n"))}">
      <span class="demand-tech">${escapeHtml(s.tech)}</span>
      <span class="demand-bar"><span class="demand-fill ${st}" style="width:${Math.round((s.jobs / maxJobs) * 100)}%"></span></span>
      <span class="demand-count">${s.jobs}</span>
      <span class="status-pill ${st}"><span class="dot"></span>${STATUS_GAP[st]}</span>
    </div>`;
		})
		.join("");

	const allIdeas = ideasState.ideas || [];
	const getStatus = (id) => ideasState.statuses?.[id] || "planned";
	const filteredIdeas =
		ideasStatusFilter === "all"
			? allIdeas
			: allIdeas.filter((i) => getStatus(i.id) === ideasStatusFilter);

	const counts = {
		all: allIdeas.length,
		planned: allIdeas.filter((i) => getStatus(i.id) === "planned").length,
		in_progress: allIdeas.filter((i) => getStatus(i.id) === "in_progress").length,
		done: allIdeas.filter((i) => getStatus(i.id) === "done").length,
	};

	const filterChips = [
		["all", `Todas (${counts.all})`],
		["planned", `Planejadas (${counts.planned})`],
		["in_progress", `Construindo (${counts.in_progress})`],
		["done", `Concluídas (${counts.done})`],
	]
		.map(
			([key, label]) =>
				`<button type="button" class="chip ${ideasStatusFilter === key ? "active" : ""}" data-ideas-filter="${key}" aria-pressed="${ideasStatusFilter === key}">${escapeHtml(label)}</button>`,
		)
		.join("");

	const ideasHtml = filteredIdeas
		.map((idea) => {
			const st = getStatus(idea.id);
			const ver = Math.max(1, Number(idea.version) || 1);
			return `
    <article class="idea-card" data-idea-id="${escapeHtml(idea.id)}">
      <header class="idea-header">
        <h3>${escapeHtml(idea.title)}</h3>
        <div class="idea-badges">
          <span class="idea-version" title="Versão desta ideia">v${ver}</span>
          <span class="meta-chip sector">${escapeHtml(idea.sector || "")}</span>
        </div>
      </header>
      <p class="idea-problem">${escapeHtml(idea.problem || "")}</p>
      ${idea.improved_note ? `<div class="idea-improved">${icon("sparkles")}<span><strong>Evolução v${ver}:</strong> ${escapeHtml(idea.improved_note)}</span></div>` : ""}
      <div class="idea-block"><span class="idea-label">Comprova</span><div class="tag-row">${(idea.covers || []).map((c) => `<span class="skill-tag strong">${escapeHtml(c)}</span>`).join("")}</div></div>
      <div class="idea-block"><span class="idea-label">Stack</span><span class="idea-stack">${escapeHtml((idea.stack || []).join(" · "))}</span></div>
      <ul class="idea-features">${(idea.features || []).map((f) => `<li>${escapeHtml(f)}</li>`).join("")}</ul>
      <footer class="idea-footer">
        <span class="idea-effort">${icon("clock")}~${escapeHtml(String(idea.weeks || "?"))} semanas · ${escapeHtml(idea.difficulty || "")}</span>
        <div class="idea-footer-actions">
          <select class="idea-status-select" data-idea-status="${escapeHtml(idea.id)}" aria-label="Status do projeto ${escapeHtml(idea.title)}">
            <option value="planned" ${st === "planned" ? "selected" : ""}>Planejada</option>
            <option value="in_progress" ${st === "in_progress" ? "selected" : ""}>Construindo</option>
            <option value="done" ${st === "done" ? "selected" : ""}>Concluída</option>
          </select>
          <button type="button" class="btn btn-secondary btn-sm" data-improve-idea="${escapeHtml(idea.id)}" title="Evolui esta ideia com mais profundidade arquitetural e lacunas atuais">${icon("sparkles")}Melhorar</button>
          <button type="button" class="btn btn-secondary btn-sm" data-copy-idea="${escapeHtml(idea.id)}" title="Copia um bullet pronto para o currículo (use quando o projeto estiver publicado)">${icon("copy")}Bullet</button>
          <button type="button" class="btn btn-ghost btn-sm" data-dismiss-idea="${escapeHtml(idea.id)}" aria-label="Remover ideia ${escapeHtml(idea.title)}" title="Remover da lista (não será sugerida novamente)">${icon("x")}</button>
        </div>
      </footer>
    </article>`;
		})
		.join("");

	const roadmapState = store.get(ROADMAP_12M_KEY, {});
	const roadmapDone = ROADMAP_12M.filter((s) => Boolean(roadmapState[s.id])).length;
	const byTech = new Map((a.top_demand || []).map((s) => [s.tech, s]));
	const provenSet = new Set(a.proven || []);
	const cvBlob = resumeSearchBlob(currentResume || {});
	const corePills = CORE_STACK_12.map((tech) => {
		const info = byTech.get(tech);
		const st = info
			? statusOf(info)
			: provenSet.has(tech)
				? "proven"
				: new RegExp(`\\b${tech.split(/[ /]/)[0].replace(/[.+?^${}()|[\]\\]/g, "\\$&")}`, "i").test(cvBlob)
					? "unproven"
					: "missing";
		const shortName = tech.replace(" / IA generativa", "").replace(" / Vector DB", "");
		return `<span class="core-pill ${st}" title="${escapeHtml(STATUS_GAP[st])}"><span class="dot"></span>${escapeHtml(shortName)}</span>`;
	}).join("");

	const roadmapHtml = ROADMAP_12M.map((step) => {
		const done = Boolean(roadmapState[step.id]);
		return `<label class="roadmap-step ${done ? "done" : ""}">
      <input type="checkbox" data-roadmap-id="${step.id}" ${done ? "checked" : ""}>
      <div>
        <strong>${escapeHtml(step.period)} · ${escapeHtml(step.focus)}</strong>
        <span>${escapeHtml(step.delivery)}</span>
      </div>
    </label>`;
	}).join("");

	container.innerHTML = `
    <div class="stats-row">
      <div class="stat"><span class="stat-value">${a.jobs_analyzed}</span><span class="stat-label">vagas analisadas</span></div>
      <div class="stat"><span class="stat-value">${allIdeas.length}</span><span class="stat-label">ideias no backlog</span></div>
      <div class="stat"><span class="stat-value text-danger">${(a.missing || []).length}</span><span class="stat-label">tecnologias faltando</span></div>
      <div class="stat"><span class="stat-value text-warn">${(a.unproven || []).length}</span><span class="stat-label">sem projeto que comprove</span></div>
    </div>
    ${ideasState.warning ? `<div class="notice">${icon("alert")}<span>${escapeHtml(ideasState.warning)}</span></div>` : ""}
    <section class="card" style="margin-bottom:18px">
      <div class="cv-versions-head" style="margin-bottom:4px">
        <div>
          <h2 class="card-title">Foco de evolução: Full Stack + Backend + AI + Cloud</h2>
          <p class="card-sub">Stack central de 12 tecnologias (evita dispersar em 10 stacks paralelas). Verde = comprovada em projeto · Amarelo = no CV sem projeto · Vermelho = prioridade.</p>
        </div>
        <span class="meta-chip sector">${roadmapDone}/${ROADMAP_12M.length} marcos (12m)</span>
      </div>
      <div class="core-stack-row">${corePills}</div>
      <div class="roadmap-grid">${roadmapHtml}</div>
    </section>
    <div class="ideas-toolbar-row">
      <h2 class="section-title">Backlog de projetos sugeridos</h2>
      <div class="facet-chips" role="group" aria-label="Filtrar ideias por status">${filterChips}</div>
    </div>
    <div class="ideas-grid">${ideasHtml || '<div class="empty-state small"><p>Nenhuma ideia neste filtro. Clique em “+ Novas ideias” ou mude o filtro.</p></div>'}</div>
    <section class="card" style="margin-top:20px">
      <h2 class="card-title">Tecnologias mais pedidas × seu currículo</h2>
      <p class="card-sub">Coleta de ${escapeHtml(ideasState.jobs_updated_at || "—")}. Passe o mouse para ver vagas de exemplo.</p>
      <div class="demand-chart">${rows || '<p class="muted">Poucas vagas para analisar.</p>'}</div>
    </section>`;

	container.querySelectorAll("[data-roadmap-id]").forEach((cb) => {
		cb.addEventListener("change", () => {
			const next = { ...store.get(ROADMAP_12M_KEY, {}), [cb.dataset.roadmapId]: cb.checked };
			store.set(ROADMAP_12M_KEY, next);
			renderProjectIdeas(container);
		});
	});

	container.querySelectorAll("[data-ideas-filter]").forEach((btn) => {
		btn.addEventListener("click", () => {
			ideasStatusFilter = btn.dataset.ideasFilter;
			renderProjectIdeas(container);
		});
	});

	container.querySelectorAll("[data-idea-status]").forEach((sel) => {
		sel.addEventListener("change", () => {
			const id = sel.dataset.ideaStatus;
			ideasState.statuses = { ...(ideasState.statuses || {}), [id]: sel.value };
			saveIdeasState();
			renderProjectIdeas(container);
		});
	});

	container.querySelectorAll("[data-improve-idea]").forEach((btn) => {
		btn.addEventListener("click", () => improveProjectIdeaById(btn.dataset.improveIdea));
	});

	container.querySelectorAll("[data-copy-idea]").forEach((btn) => {
		btn.addEventListener("click", async () => {
			const idea = (ideasState.ideas || []).find((i) => i.id === btn.dataset.copyIdea);
			if (!idea) return;
			try {
				await navigator.clipboard.writeText(idea.resume_bullet || idea.title);
				notify("Bullet copiado.", "success", { timeout: 2500 });
			} catch {
				notify("Não foi possível copiar automaticamente.", "error");
			}
		});
	});

	container.querySelectorAll("[data-dismiss-idea]").forEach((btn) => {
		btn.addEventListener("click", () => {
			const id = btn.dataset.dismissIdea;
			const target = (ideasState.ideas || []).find((i) => i.id === id);
			ideasState.ideas = (ideasState.ideas || []).filter((i) => i.id !== id);
			if (target) {
				ideasState.dismissed = [
					...(ideasState.dismissed || []),
					{ id: target.id, title: target.title },
				];
			}
			saveIdeasState();
			renderProjectIdeas(container);
			notify("Ideia removida da lista.", "info", { timeout: 2500 });
		});
	});
}

// =============================================================================
// Cadastros em sites de talentos
// =============================================================================
const TALENT_LOCAL_KEY = "talent_status";
let talentState = {
	platforms: [],
	categories: {},
	status: {},
	portfolio: null,
	persist: false,
};

// Junta o estado do servidor com o do navegador, ficando com a marcação mais recente de cada site.
function mergeTalentStatus(server = {}, local = {}) {
	const stamp = (s) =>
		new Date(s?.changed_at || s?.updated_at || s?.registered_at || 0).getTime();
	const out = { ...server };
	Object.entries(local).forEach(([id, s]) => {
		if (!out[id] || stamp(s) > stamp(out[id])) out[id] = s;
	});
	return out;
}

function isTalentOutdated(entry) {
	const changed = talentState.portfolio?.last_change_at;
	if (!entry?.registered || !changed) return false;
	return (
		new Date(entry.updated_at || entry.registered_at || 0) < new Date(changed)
	);
}

async function loadTalentTracker() {
	try {
		const res = await fetch("/api/talent");
		const data = await res.json();
		if (!res.ok) throw new Error(data.error || "Erro ao carregar sites.");
		// Junta servidor + navegador + o que já veio da nuvem (se o login terminou antes)
		const merged = mergeTalentStatus(
			mergeTalentStatus(data.status, store.get(TALENT_LOCAL_KEY, {})),
			talentState.status,
		);
		talentState = { ...data, status: merged };
		renderTalentTracker();
	} catch (err) {
		document.getElementById("talentList").innerHTML =
			`<div class="empty-state">${icon("alert")}<h3>Não foi possível carregar</h3><p>${escapeHtml(err.message)}</p></div>`;
	}
}

async function saveTalentStatus() {
	store.set(TALENT_LOCAL_KEY, talentState.status);
	if (cloudUser) {
		window.cloud
			.save("talent", { status: talentState.status })
			.catch((err) =>
				notify("Erro ao salvar cadastros na nuvem: " + err.message, "error"),
			);
	}
	if (!talentState.persist) return; // versão online: fica no navegador
	try {
		await fetch("/api/talent", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ status: talentState.status }),
		});
	} catch (err) {
		console.warn("Não foi possível salvar no servidor:", err.message);
	}
}

function updateTalentEntry(id, changes) {
	const now = new Date().toISOString();
	const prev = talentState.status[id] || {};
	const next = { ...prev, ...changes, changed_at: now };
	if (changes.registered === true && !prev.registered) {
		next.registered_at = now;
		next.updated_at = now;
	}
	if (changes.registered === false) {
		next.registered_at = null;
		next.updated_at = null;
	}
	if (changes.touch) {
		delete next.touch;
		next.updated_at = now;
	}
	talentState.status[id] = next;
	saveTalentStatus();
	renderTalentTracker();
}

const formatDateBR = (iso) => {
	const d = new Date(iso);
	return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-BR");
};

let talentFilterByArea = true;

function platformMatchesCareerProfile(p) {
	if (!careerProfile) return true;
	const userArea = careerProfile.area || "";
	const userScope = careerProfile.job_scope || "both";
	if (userScope === "national" && p.category === "internacional") return false;
	if (userScope === "international" && p.category === "brasil") return false;

	const areas = Array.isArray(p.areas) ? p.areas : null;
	if (areas) {
		if (areas.includes("all")) return true;
		return !userArea || areas.includes(userArea);
	}
	// Plataformas legadas sem tag explícita: vitrines dev são para áreas de engenharia; bancos gerais servem para todas
	if (p.category === "brasil" || p.category === "freelance" || p.id === "linkedin") return true;
	if (userArea === "Produto & Design") return false;
	return true;
}

function renderTalentTracker() {
	const { platforms, categories, status, portfolio } = talentState;
	const registered = platforms.filter((p) => status[p.id]?.registered);
	const outdated = registered.filter((p) => isTalentOutdated(status[p.id]));

	const counter = document.getElementById("talentOutdatedCount");
	counter.textContent = outdated.length;
	counter.classList.toggle("hidden", outdated.length === 0);

	document.getElementById("talentSummary").innerHTML = `
    <div class="stat"><span class="stat-value">${registered.length}<small>/${platforms.length}</small></span><span class="stat-label">cadastros feitos</span>
      <span class="progress"><span style="width:${platforms.length ? Math.round((registered.length / platforms.length) * 100) : 0}%"></span></span></div>
    <div class="stat"><span class="stat-value ${outdated.length ? "text-warn" : "text-ok"}">${outdated.length}</span><span class="stat-label">${outdated.length ? "perfis desatualizados" : "tudo em dia"}</span></div>
    <div class="stat"><span class="stat-value">${portfolio?.last_change_at ? formatDateBR(portfolio.last_change_at) : "—"}</span>
      <span class="stat-label">${portfolio?.url ? `<a href="${escapeHtml(portfolio.url)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(portfolio.message || "")}">última alteração do portfólio</a>` : "portfólio indisponível agora"}</span></div>
    <div class="stat"><span class="stat-value small">${cloudUser ? "Sua conta (nuvem)" : talentState.persist ? "Arquivo no git" : "Este navegador"}</span><span class="stat-label">${cloudUser ? "sincronizado em todos os dispositivos" : "onde o progresso fica salvo — entre para sincronizar"}</span></div>`;

	const visiblePlatforms =
		careerProfile && talentFilterByArea
			? platforms.filter((p) => platformMatchesCareerProfile(p))
			: platforms;

	const filterBarHtml = careerProfile
		? `<div class="profile-banner" style="margin-bottom:14px">
				<div><strong>🎯 Sites filtrados para sua área:</strong> ${escapeHtml(careerProfile.area || "Geral")}${careerProfile.job_scope === "national" ? " · Somente Nacionais" : careerProfile.job_scope === "international" ? " · Somente Internacionais" : " · Nacionais e Internacionais"} (${visiblePlatforms.length} de ${platforms.length})</div>
				<button type="button" class="btn btn-secondary btn-sm" id="btnToggleTalentArea">${talentFilterByArea ? "Mostrar todos os sites" : `Filtrar para ${escapeHtml(careerProfile.area || "minha área")}`}</button>
			</div>`
		: "";

	const byCat = {};
	visiblePlatforms.forEach((p) =>
		(byCat[p.category] = byCat[p.category] || []).push(p),
	);

	document.getElementById("talentList").innerHTML = filterBarHtml + Object.entries(byCat)
		.map(([cat, items]) => {
			const done = items.filter((p) => status[p.id]?.registered).length;
			return `<section class="card card-flush">
      <header class="list-header"><h2 class="card-title">${escapeHtml(categories[cat] || cat)}</h2><span class="muted">${done}/${items.length}</span></header>
      ${items
				.map((p) => {
					const s = status[p.id] || {};
					const isOut = isTalentOutdated(s);
					const state = !s.registered ? "todo" : isOut ? "outdated" : "ok";
					const pill =
						state === "todo"
							? '<span class="status-pill neutral"><span class="dot"></span>Não cadastrado</span>'
							: state === "outdated"
								? `<span class="status-pill warn"><span class="dot"></span>Desatualizado desde ${formatDateBR(s.updated_at || s.registered_at)}</span>`
								: `<span class="status-pill ok"><span class="dot"></span>Em dia · ${formatDateBR(s.updated_at || s.registered_at)}</span>`;
					return `<div class="talent-item ${state}">
          <label class="checkbox" title="${s.registered ? "Desmarcar" : "Marcar como cadastrado"}">
            <input type="checkbox" data-talent-check="${escapeHtml(p.id)}" ${s.registered ? "checked" : ""}><span class="checkmark">${icon("check")}</span>
          </label>
          <div class="talent-body">
            <div class="talent-title"><a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.name)}</a>${pill}</div>
            <p class="talent-why">${escapeHtml(p.why)}</p>
            <p class="talent-tip">${icon("bulb")}${escapeHtml(p.tip)}</p>
          </div>
          <div class="talent-actions">
            ${
							s.registered
								? `<button type="button" class="btn btn-sm ${isOut ? "btn-warn" : "btn-secondary"}" data-talent-touch="${escapeHtml(p.id)}" title="Marque depois de atualizar este perfil com as novidades do portfólio">${icon("refresh")}Atualizei</button>`
								: `<a class="btn btn-secondary btn-sm" href="${escapeHtml(p.signup_url || p.url)}" target="_blank" rel="noopener noreferrer">Cadastrar ${icon("external")}</a>`
						}
          </div>
        </div>`;
				})
				.join("")}
    </section>`;
		})
		.join("");

	document.getElementById("btnToggleTalentArea")?.addEventListener("click", () => {
		talentFilterByArea = !talentFilterByArea;
		renderTalentTracker();
	});
	document.querySelectorAll("[data-talent-check]").forEach((cb) => {
		cb.addEventListener("change", () =>
			updateTalentEntry(cb.dataset.talentCheck, { registered: cb.checked }),
		);
	});
	document.querySelectorAll("[data-talent-touch]").forEach((btn) => {
		btn.addEventListener("click", () =>
			updateTalentEntry(btn.dataset.talentTouch, { touch: true }),
		);
	});
}

// =============================================================================
// Conta e sincronização na nuvem (Firebase — ver cloud.js)
// Sem login, tudo continua funcionando com o armazenamento local.
// =============================================================================
const EMPTY_RESUME = {
	name: "Seu nome",
	title: "Seu cargo",
	email: "",
	phone_display: "",
	phone_e164: "",
	location: "",
	linkedin_url: "",
	github_url: "",
	website_url: "",
	language: "pt",
	summary:
		"Resumo profissional: cargo-alvo, principais tecnologias e o tipo de problema que você resolve.",
	skills: [],
	projects: [],
	experience: [],
	education: [],
	languages: [],
};
let cloudUnsubs = [];
let authMode = "signin";
let landingAuthMode = "signin";
let careerProfile = null;
let onboardingContext = { isEdit: false, hasExistingResume: false };
let onboardingAiKit = null;
let onboardingKitLang = "pt";
let onboardingUploadedResume = null;
let onboardingStep = 1;
let profilePopupSnoozed = false;
const OB_TOTAL_STEPS = 5;

function computeProfileCompleteness(profile) {
	if (!profile) return { pct: 0, isComplete: false, missing: [] };
	const checks = [
		{
			id: "basic",
			ok: Boolean(profile.name && profile.role && profile.area),
			label: "Objetivo e área de atuação",
			step: 1,
		},
		{
			id: "skills",
			ok: Array.isArray(profile.skills) && profile.skills.length >= 2,
			label: "Principais habilidades (mín. 2)",
			step: 2,
		},
		{
			id: "education",
			ok: Boolean(profile.education && String(profile.education).trim().length > 2),
			label: "Formação ou curso principal",
			step: 2,
		},
		{
			id: "location",
			ok: Boolean(profile.city && String(profile.city).trim().length > 1),
			label: "Cidade / localização e preferências de vagas",
			step: 3,
		},
		{
			id: "experiences",
			ok:
				(Array.isArray(profile.experiences_raw) && profile.experiences_raw.length > 0) ||
				Boolean(profile.top_project || profile.highlight),
			label: "Experiências com suas palavras",
			step: 4,
		},
		{
			id: "links_ai",
			ok: Boolean(profile.linkedin || profile.portfolio || profile.github || profile.ai_kit),
			label: "Links profissionais ou Kit IA (PT/EN)",
			step: 5,
		},
	];
	const doneCount = checks.filter((c) => c.ok).length;
	const pct = Math.round((doneCount / checks.length) * 100);
	const missing = checks.filter((c) => !c.ok);
	return { pct, isComplete: missing.length === 0, missing };
}

function updateProfileCompletionUI() {
	const dot = document.getElementById("profileIncompleteDot");
	const popup = document.getElementById("profileReminderPopup");
	const isReadyScreen = document.body.classList.contains("auth-ready");

	if (!cloudUser || !careerProfile) {
		dot?.classList.add("hidden");
		popup?.classList.add("hidden");
		return;
	}

	const { pct, isComplete, missing } = computeProfileCompleteness(careerProfile);
	if (dot) {
		dot.classList.toggle("hidden", isComplete);
		dot.title = isComplete
			? "Perfil completo"
			: `Perfil ${pct}% completo — faltam ${missing.length} ${missing.length === 1 ? "item" : "itens"}`;
	}

	if (!popup) return;
	if (isComplete || !isReadyScreen || profilePopupSnoozed) {
		popup.classList.add("hidden");
		return;
	}

	const titleEl = document.getElementById("prpTitle");
	const fillEl = document.getElementById("prpProgressFill");
	const listEl = document.getElementById("prpMissingList");
	if (titleEl) titleEl.textContent = `Complete seu perfil (${pct}%)`;
	if (fillEl) fillEl.style.width = `${pct}%`;
	if (listEl) {
		listEl.innerHTML = missing
			.map(
				(m) => `<li><button type="button" class="prp-missing-btn" data-prp-step="${m.step}"><span>${escapeHtml(m.label)}</span><span class="muted">Passo ${m.step} →</span></button></li>`,
			)
			.join("");
		listEl.querySelectorAll("[data-prp-step]").forEach((btn) => {
			btn.addEventListener("click", () => {
				const step = Number(btn.dataset.prpStep) || 1;
				openOnboarding({ isEdit: true, hasExistingResume: true, initialStep: step });
			});
		});
	}
	popup.classList.remove("hidden");
}

const AREA_SKILL_PRESETS = {
	"Administração & Gestão": ["Excel Avançado", "Power BI", "Gestão de Projetos", "SAP / ERP", "Indicadores (KPIs)", "Planejamento Estratégico", "Processos / BPM", "Atendimento ao Cliente", "Liderança", "Pacote Office"],
	"Finanças & Contabilidade": ["Excel Avançado / VBA", "Power BI", "Fluxo de Caixa", "DRE / Balanço", "Contas a Pagar/Receber", "Conciliação Bancária", "SAP / TOTVS", "Fiscal / Tributário", "Controladoria", "Auditoria"],
	"RH & Recrutamento": ["Recrutamento & Seleção", "LinkedIn Recruiter", "Gupy / ATS", "Departamento Pessoal", "Treinamento & Desenvolvimento", "Onboarding", "Clima & Cultura", "People Analytics", "Folha de Pagamento", "Comunicação Interna"],
	"Comercial & Vendas": ["Prospecção B2B / SDR", "Negociação & Fechamento", "CRM (HubSpot / Pipedrive / Salesforce)", "Inside Sales", "Customer Success", "Pós-venda", "Metas & KPIs", "Atendimento Consultivo", "Funil de Vendas", "Excel"],
	"Marketing & Comunicação": ["Meta Ads / Google Ads", "Social Media / Reels", "Copywriting", "SEO", "Canva", "Google Analytics (GA4)", "RD Station / HubSpot", "Email Marketing", "Branding", "Gestão de Tráfego"],
	"Logística & Operações": ["Gestão de Estoque", "Compras / Suprimentos", "WMS / SAP / TOTVS", "Roteirização / Frota", "Excel / Power BI", "Lean / 5S", "Negociação com Fornecedores", "KPIs Logísticos", "Expedição", "Comércio Exterior"],
	"Jurídico & Compliance": ["Contratos", "Direito Trabalhista", "Direito Civil / Empresarial", "LGPD / Proteção de Dados", "Compliance", "PJe / Gestão de Processos", "Consultivo / Preventivo", "Audiências", "Pesquisa Jurídica", "Redação Jurídica"],
	"Saúde": ["Assistência / Triagem", "Prontuário Eletrônico (Tasy / MV)", "Atendimento Humanizado", "Gestão Hospitalar", "Protocolos Clínicos", "Faturamento SUS / TISS", "Qualidade / Segurança do Paciente", "LGPD em Saúde", "Educação em Saúde", "Trabalho Multidisciplinar"],
	"Educação": ["Planejamento Pedagógico", "Didática & Avaliação", "Ensino EAD / Moodle / Classroom", "Produção de Material Didático", "Mentoria / Tutoria", "Gestão de Sala de Aula", "Inclusão / Acessibilidade", "Oratória", "Coordenação Pedagógica", "Canva / Apresentações"],
	"Engenharias & Arquitetura": ["AutoCAD", "Revit / BIM", "SolidWorks", "MS Project", "Orçamento de Obras", "Lean / Six Sigma", "Normas ABNT / NRs", "Gestão de Obras", "Manutenção Industrial", "Excel / Power BI"],
	"Design & Audiovisual": ["Figma", "Canva", "Photoshop", "Illustrator", "Premiere / CapCut", "After Effects", "Identidade Visual", "Social Media Design", "Edição de Vídeo", "Direção de Arte"],
	"Full Stack": ["React", "TypeScript", "JavaScript", "Node.js", "Python", "Java", "PHP", "C# / .NET", "SQL / PostgreSQL", "AWS", "Docker", "Git / CI-CD", "APIs REST", "IA / LLMs"],
	"Cloud & DevOps": ["AWS", "Azure / GCP", "Docker", "Kubernetes", "Terraform", "CI/CD (GitHub Actions)", "Linux", "Observabilidade", "Segurança Cloud", "Redes / DNS", "Python / Bash", "GitOps"],
	"IA & Dados": ["Python", "SQL", "Power BI", "Looker / Tableau", "Machine Learning", "LLMs / RAG / Agentes", "ETL / Pipelines", "Spark / Airflow", "Estatística", "Excel Avançado", "BigQuery / Snowflake"],
	"Mobile": ["React Native", "Flutter", "Swift / iOS", "Kotlin / Android", "TypeScript", "Firebase", "APIs REST", "Publicação App Store / Play Store", "Testes Mobile", "UI/UX Mobile"],
	"QA & Segurança": ["Testes Automatizados", "Playwright / Cypress", "Selenium", "Testes de API (Postman)", "AppSec / OWASP", "Pentest", "LGPD / ISO 27001", "CI/CD", "Jira / Gestão de Bugs", "SQL"],
	"Produto & Design": ["Figma", "UX Research", "Design Systems", "Prototipação", "Product Discovery", "OKRs & Métricas", "Jira / Scrum / Kanban", "Acessibilidade (WCAG)", "Testes de Usabilidade", "SQL / Analytics"],
	"Outra": ["Pacote Office / Excel", "Comunicação", "Atendimento ao Cliente", "Organização & Gestão de Tempo", "Resolução de Problemas", "Trabalho em Equipe", "Canva", "Vendas / Negociação", "Gestão de Projetos", "Inglês"],
};

function renderObSkillChipsForArea(area, selectedSkills = []) {
	const box = document.getElementById("obSkillChips");
	if (!box) return;
	const presets = AREA_SKILL_PRESETS[area] || AREA_SKILL_PRESETS["Outra"];
	const selectedLower = new Set((selectedSkills || []).map((s) => String(s).toLowerCase()));
	const hint = document.getElementById("obSkillsHint");
	if (hint) {
		hint.textContent = `Sugestões para ${area || "sua área"} — clique nas que você domina ou adicione outras abaixo.`;
	}
	box.innerHTML = presets
		.map((skill) => {
			const active = selectedLower.has(skill.toLowerCase());
			return `<button type="button" class="chip ${active ? "active" : ""}" aria-pressed="${active}" data-ob-skill="${escapeHtml(skill)}">${escapeHtml(skill)}</button>`;
		})
		.join("");

	box.querySelectorAll("[data-ob-skill]").forEach((btn) => {
		btn.addEventListener("click", () => {
			const next = !btn.classList.contains("active");
			btn.classList.toggle("active", next);
			btn.setAttribute("aria-pressed", String(next));
		});
	});
}

function setObStep(step) {
	onboardingStep = Math.max(1, Math.min(OB_TOTAL_STEPS, Number(step) || 1));
	document.querySelectorAll("#onboardingView .ob-step-pane").forEach((pane) => {
		pane.classList.toggle("active", Number(pane.dataset.obStep) === onboardingStep);
	});
	document.querySelectorAll("#obStepper [data-ob-goto]").forEach((pill) => {
		const n = Number(pill.dataset.obGoto);
		pill.classList.toggle("active", n === onboardingStep);
		pill.classList.toggle("done", n < onboardingStep);
		if (n === onboardingStep) pill.setAttribute("aria-current", "step");
		else pill.removeAttribute("aria-current");
	});
	document.getElementById("btnObPrev")?.classList.toggle("hidden", onboardingStep === 1);
	document.getElementById("btnObNext")?.classList.toggle("hidden", onboardingStep === OB_TOTAL_STEPS);
	document.getElementById("btnSaveOnboarding")?.classList.toggle("hidden", onboardingStep !== OB_TOTAL_STEPS);
	const errEl = document.getElementById("onboardingError");
	if (errEl) errEl.hidden = true;
}

const CAREER_PROFILE_LOCAL_PREFIX = "cs_career_profile_v1_";

function setAppAuthState(state) {
	document.body.classList.remove("auth-checking", "auth-required", "auth-onboarding", "auth-ready");
	document.body.classList.add(`auth-${state}`);
	document.getElementById("authLanding")?.classList.toggle("hidden", state !== "required");
	document.getElementById("onboardingView")?.classList.toggle("hidden", state !== "onboarding");
	updateProfileCompletionUI();
}

function onCloud(cb) {
	if (window.cloud) cb(window.cloud);
	else
		window.addEventListener("cloud-ready", () => cb(window.cloud), {
			once: true,
		});
}

function setLandingAuthMode(mode) {
	landingAuthMode = mode;
	const isSignup = mode === "signup";
	const isReset = mode === "reset";
	document.querySelectorAll("[data-landing-mode]").forEach((b) => {
		const on = b.dataset.landingMode === mode;
		b.classList.toggle("active", on);
		b.setAttribute("aria-selected", String(on));
	});
	const title = document.getElementById("landingAuthTitle");
	if (title) {
		title.textContent = isSignup
			? "Criar sua conta"
			: isReset
				? "Recuperar senha"
				: "Entrar no Career Studio";
	}
	const nameGroup = document.getElementById("landingNameGroup");
	const passGroup = document.getElementById("landingPasswordGroup");
	const passHint = document.getElementById("landingPasswordHint");
	const passInput = document.getElementById("landingAuthPassword");
	const submitBtn = document.getElementById("landingAuthSubmit");
	const forgotBtn = document.getElementById("landingBtnForgot");
	const googleBtn = document.getElementById("landingBtnGoogle");
	const divider = document.querySelector("#authLanding .divider");
	const seg = document.querySelector("#authLanding .segmented");

	if (nameGroup) nameGroup.hidden = !isSignup;
	if (passGroup) passGroup.hidden = isReset;
	if (passHint) passHint.hidden = !isSignup;
	if (passInput) passInput.autocomplete = isSignup ? "new-password" : "current-password";
	if (submitBtn) {
		submitBtn.textContent = isSignup
			? "Criar conta com e-mail"
			: isReset
				? "Enviar link de recuperação"
				: "Entrar com e-mail";
	}
	if (forgotBtn) {
		forgotBtn.textContent = isReset ? "Voltar para o login" : "Esqueci minha senha";
		forgotBtn.hidden = isSignup;
	}
	if (googleBtn) googleBtn.hidden = isReset;
	if (divider) divider.hidden = isReset;
	if (seg) seg.hidden = isReset;
	showLandingAuthError("");
}

function showLandingAuthError(msg) {
	const el = document.getElementById("landingAuthError");
	if (!el) return;
	el.textContent = msg;
	el.hidden = !msg;
}

async function runLandingAuth(action, onSuccess) {
	const submit = document.getElementById("landingAuthSubmit");
	const google = document.getElementById("landingBtnGoogle");
	if (submit) submit.disabled = true;
	if (google) google.disabled = true;
	showLandingAuthError("");
	try {
		if (!window.cloud) throw new Error("Serviço de login indisponível no momento. Recarregue a página.");
		const result = await action();
		if (result === null) return;
		if (onSuccess) onSuccess();
	} catch (err) {
		showLandingAuthError(err.message || "Não foi possível concluir. Tente novamente.");
		if (err?.code === "auth/configuration-not-found" || err?.code === "auth/operation-not-allowed" || err?.code === "auth/unauthorized-domain") {
			document.getElementById("landingBtnLocalDemo")?.classList.remove("hidden");
		}
	} finally {
		if (submit) submit.disabled = false;
		if (google) google.disabled = false;
	}
}

function setupLandingAuth() {
	document.querySelectorAll("[data-landing-mode]").forEach((b) =>
		b.addEventListener("click", () => setLandingAuthMode(b.dataset.landingMode)),
	);
	document.getElementById("landingBtnGoogle")?.addEventListener("click", () =>
		runLandingAuth(() => window.cloud.signInWithGoogle()),
	);
	document.getElementById("landingBtnForgot")?.addEventListener("click", () =>
		setLandingAuthMode(landingAuthMode === "reset" ? "signin" : "reset"),
	);
	document.getElementById("landingBtnLocalDemo")?.addEventListener("click", () => {
		cloudUser = {
			uid: "local-user",
			name: "Visitante Local",
			email: "modo-local@navegador",
			photo: null,
			verified: true,
			provider: "local",
			isOwner: true,
			isLocalFallback: true,
		};
		renderAccount();
		const localProfile = store.get(`${CAREER_PROFILE_LOCAL_PREFIX}${cloudUser.uid}`, null);
		careerProfile = localProfile;
		window.careerProfile = localProfile;
		if (!careerProfile) {
			openOnboarding({ isEdit: false, hasExistingResume: false });
		} else {
			applyCareerProfileToUI();
			setAppAuthState("ready");
		}
		notify("Modo local ativado neste navegador. Ative o Firebase Auth no console para login Google na nuvem.", "info", { timeout: 8000 });
	});
	document.getElementById("landingAuthForm")?.addEventListener("submit", (e) => {
		e.preventDefault();
		const name = document.getElementById("landingAuthName")?.value || "";
		const email = document.getElementById("landingAuthEmail")?.value || "";
		const password = document.getElementById("landingAuthPassword")?.value || "";
		if (landingAuthMode === "reset") {
			return runLandingAuth(
				() => window.cloud.resetPassword(email),
				() => {
					notify("Enviamos um link para redefinir a senha. Confira seu e-mail.", "success", { timeout: 8000 });
					setLandingAuthMode("signin");
				},
			);
		}
		if (landingAuthMode === "signup" && password.length < 6) {
			return showLandingAuthError("A senha precisa ter pelo menos 6 caracteres.");
		}
		runLandingAuth(() =>
			landingAuthMode === "signup"
				? window.cloud.signUp(name, email, password)
				: window.cloud.signInWithEmail(email, password),
		);
	});
}

function buildResumeFromProfile(profile, user) {
	const base = JSON.parse(JSON.stringify(EMPTY_RESUME));
	const locParts = [profile.city, profile.state].filter(Boolean).join(", ");
	const modText = (profile.modalities || []).join(" | ");
	const aiPt = profile.ai_kit?.pt || null;
	base.name = (profile.name || user?.name || "Seu nome").toUpperCase();
	base.title = aiPt?.title || profile.role || `${profile.area || "Tecnologia"} (${profile.seniority || "Pleno"})`;
	base.email = user?.email || "";
	base.location = [locParts, modText].filter(Boolean).join(" · ");
	base.linkedin_url = profile.linkedin || "";
	base.github_url = profile.github || "";
	base.website_url = profile.portfolio || "";
	base.modalities = (profile.contracts || []).join(", ");
	base.skills = profile.skills?.length
		? [{ group: profile.area || "Principais Tecnologias", items: [profile.skills.join(", ")] }]
		: [];
	base.languages = (profile.languages || []).map((lang) => ({ language: lang, level: "" }));
	if (profile.education) {
		base.education = [{ degree: profile.education, institution: "", date: "" }];
	}
	const skillsSnippet = (profile.skills || []).slice(0, 6).join(", ");
	base.summary =
		aiPt?.summary ||
		[
			`${profile.role || "Profissional de Tecnologia"} (${profile.seniority || "Pleno"})`,
			skillsSnippet ? `com foco em ${skillsSnippet}.` : ".",
			modText ? `Disponível para atuação ${modText}.` : "",
		]
			.filter(Boolean)
			.join(" ")
			.replace(/\s+\./g, ".");

	if (Array.isArray(aiPt?.experiences) && aiPt.experiences.length) {
		base.experience = aiPt.experiences.map((ex) => ({
			role: ex.role || profile.role || "Experiência",
			company: ex.company || "",
			date: ex.date || "",
			bullets: Array.isArray(ex.bullets) ? ex.bullets.filter(Boolean) : [],
		}));
	} else if (Array.isArray(profile.experiences_raw) && profile.experiences_raw.length) {
		base.experience = profile.experiences_raw
			.filter((ex) => ex.role || ex.company || ex.what_i_did || ex.impact)
			.map((ex) => ({
				role: ex.role || profile.role || "Experiência",
				company: ex.company || "",
				date: ex.period || "",
				bullets: [ex.what_i_did, ex.impact].map((s) => String(s || "").trim()).filter(Boolean),
			}));
	}
	return base;
}

function createObExpCard(data = {}, idx = 0) {
	const card = document.createElement("div");
	card.className = "ob-exp-card";
	card.innerHTML = `
		<div class="ob-exp-card-head">
			<span>Experiência #${idx + 1}</span>
			<button type="button" class="btn btn-danger-ghost btn-sm" data-del-ob-exp>Remover</button>
		</div>
		<div class="grid-3">
			<div class="form-group"><label>Cargo / Papel</label><input type="text" data-ob-exp-role placeholder="Ex.: Desenvolvedora Full Stack" value="${escapeHtml(data.role || "")}"></div>
			<div class="form-group"><label>Empresa ou Projeto</label><input type="text" data-ob-exp-company placeholder="Ex.: Empresa X ou Projeto Freelance" value="${escapeHtml(data.company || "")}"></div>
			<div class="form-group"><label>Período</label><input type="text" data-ob-exp-period placeholder="Ex.: 2024 – Atual" value="${escapeHtml(data.period || "")}"></div>
		</div>
		<div class="form-group">
			<label>Descreva com suas palavras o que você fazia no dia a dia</label>
			<textarea rows="2" data-ob-exp-what placeholder="Ex.: Eu criava telas em React, corrigia bugs na API em Node.js, integrava pagamentos e ajudava nas entregas...">${escapeHtml(data.what_i_did || "")}</textarea>
		</div>
		<div class="form-group">
			<label>Qual problema você resolveu ou resultado gerou? (opcional)</label>
			<textarea rows="2" data-ob-exp-impact placeholder="Ex.: Automatizei um processo manual que levava horas, reduzi erros em produção ou lancei um módulo novo...">${escapeHtml(data.impact || "")}</textarea>
		</div>
	`;
	card.querySelector("[data-del-ob-exp]")?.addEventListener("click", () => {
		const list = document.getElementById("obExperiencesList");
		if (list && list.children.length > 1) {
			card.remove();
			renumberObExpCards();
		} else {
			card.querySelectorAll("input, textarea").forEach((el) => (el.value = ""));
		}
	});
	return card;
}

function renumberObExpCards() {
	document.querySelectorAll("#obExperiencesList .ob-exp-card").forEach((c, i) => {
		const span = c.querySelector(".ob-exp-card-head span");
		if (span) span.textContent = `Experiência #${i + 1}`;
	});
}

function renderObExperienceRows(list = []) {
	const box = document.getElementById("obExperiencesList");
	if (!box) return;
	box.innerHTML = "";
	const rows = Array.isArray(list) && list.length ? list : [{}];
	rows.forEach((item, idx) => box.appendChild(createObExpCard(item, idx)));
}

function collectObExperiences() {
	const rows = [];
	document.querySelectorAll("#obExperiencesList .ob-exp-card").forEach((c) => {
		const role = c.querySelector("[data-ob-exp-role]")?.value.trim() || "";
		const company = c.querySelector("[data-ob-exp-company]")?.value.trim() || "";
		const period = c.querySelector("[data-ob-exp-period]")?.value.trim() || "";
		const what_i_did = c.querySelector("[data-ob-exp-what]")?.value.trim() || "";
		const impact = c.querySelector("[data-ob-exp-impact]")?.value.trim() || "";
		if (role || company || period || what_i_did || impact) {
			rows.push({ role, company, period, what_i_did, impact });
		}
	});
	return rows;
}

function buildFallbackCareerKit(profile, experiences) {
	const name = profile.name || "Profissional";
	const role = profile.role || profile.area || "Tecnologia";
	const skillsStr = (profile.skills || []).slice(0, 6).join(", ");
	const modStr = (profile.modalities || []).join(" / ");
	const ptExps = experiences.map((ex) => ({
		role: ex.role || role,
		company: ex.company || "Projeto / Empresa",
		date: ex.period || "",
		bullets: [ex.what_i_did, ex.impact].filter(Boolean),
	}));
	const enExps = ptExps.map((ex) => ({ ...ex }));
	return {
		pt: {
			title: `${role}${profile.seniority ? ` (${profile.seniority})` : ""}`,
			summary: `${role} (${profile.seniority || "Pleno"})${skillsStr ? ` com atuação prática em ${skillsStr}` : ""}. ${profile.highlight || "Foco em entregas confiáveis, qualidade de código e resolução de problemas reais."}${modStr ? ` Disponível para ${modStr}.` : ""}`,
			linkedin_headline: `${role}${skillsStr ? ` | ${skillsStr}` : ""}`,
			gupy_intro: `Olá! Sou ${name}, ${role} (${profile.seniority || "Pleno"}).${skillsStr ? ` Trabalho com ${skillsStr}.` : ""} ${profile.highlight || "Busco desafios onde eu possa gerar impacto técnico e evoluir continuamente."}`,
			cover_letter: `Olá,\n\nMeu nome é ${name} e atuo como ${role} (${profile.seniority || "Pleno"})${skillsStr ? `, com experiência prática em ${skillsStr}` : ""}.\n\n${experiences[0]?.what_i_did || profile.highlight || "Ao longo da minha trajetória, participei do desenvolvimento e melhoria de soluções focadas em resultado e qualidade."}\n\nTenho grande interesse em contribuir com a equipe${modStr ? ` em formato ${modStr}` : ""} e fico à disposição para conversarmos sobre como minha experiência pode agregar ao time.\n\nAtenciosamente,\n${name}`,
			interview_pitch: `Sou ${name}, ${role} com ${profile.years_experience || "experiência prática"} na área${skillsStr ? `, atuando principalmente com ${skillsStr}` : ""}. ${profile.top_project || profile.highlight || "Meu foco é entregar soluções confiáveis e evoluir continuamente com o time."}`,
			challenge_star: profile.biggest_challenge ? `Em um desafio recente: ${profile.biggest_challenge}` : "",
			why_moving_answer: profile.why_moving || "",
			experiences: ptExps,
		},
		en: {
			title: `${role}${profile.seniority ? ` (${profile.seniority})` : ""}`,
			summary: `${role} (${profile.seniority || "Mid-level"})${skillsStr ? ` experienced with ${skillsStr}` : ""}. Focused on delivering reliable software and solving real business problems.${modStr ? ` Open to ${modStr}.` : ""}`,
			linkedin_headline: `${role}${skillsStr ? ` | ${skillsStr}` : ""}`,
			gupy_intro: `Hi! I'm ${name}, a ${role}${skillsStr ? ` focused on ${skillsStr}` : ""}. I enjoy building reliable products and collaborating with teams to solve real-world engineering challenges.`,
			cover_letter: `Hello Hiring Team,\n\nMy name is ${name}, and I am a ${role}${skillsStr ? ` working with ${skillsStr}` : ""}.\n\nThroughout my experience, I have contributed to building, maintaining, and improving production systems with a focus on quality and practical impact.\n\nI would love the opportunity to discuss how my background aligns with your team's goals.\n\nBest regards,\n${name}`,
			interview_pitch: `I'm ${name}, a ${role}${skillsStr ? ` working with ${skillsStr}` : ""}. I focus on building reliable solutions and collaborating closely with teams to solve real business and technical problems.`,
			challenge_star: "",
			why_moving_answer: "",
			experiences: enExps,
		},
	};
}

function renderObAiKitPreview() {
	const box = document.getElementById("obAiKitPreview");
	const content = document.getElementById("obAiKitContent");
	if (!box || !content) return;
	if (!onboardingAiKit) {
		box.classList.add("hidden");
		return;
	}
	box.classList.remove("hidden");
	document.querySelectorAll("[data-ob-kit-lang]").forEach((btn) => {
		const on = btn.dataset.obKitLang === onboardingKitLang;
		btn.classList.toggle("active", on);
		btn.setAttribute("aria-selected", String(on));
	});

	const langData = onboardingAiKit[onboardingKitLang] || onboardingAiKit.pt || {};
	const isEn = onboardingKitLang === "en";
	const blocks = [
		{ id: "summary", title: isEn ? "ATS Professional Summary (Resume)" : "Resumo Profissional ATS (Currículo)", text: langData.summary || "" },
		{ id: "headline", title: isEn ? "LinkedIn Headline" : "Headline para LinkedIn", text: langData.linkedin_headline || "" },
		{ id: "gupy", title: isEn ? "About / Tell Us About Yourself (Greenhouse, Lever, Workday, LinkedIn)" : "Texto “Apresente-se / Sobre” (Gupy, LinkedIn, Greenhouse, Workday)", text: langData.gupy_intro || "" },
		{ id: "cover", title: isEn ? "Cover Letter (Ready to Send)" : "Carta de Apresentação (Pronta para Enviar)", text: langData.cover_letter || "" },
		{ id: "pitch", title: isEn ? "30s Interview Pitch (“Tell me about yourself”)" : "Pitch de Entrevista (“Fale sobre você” em 30s)", text: langData.interview_pitch || "" },
		{ id: "challenge", title: isEn ? "STAR Answer — Biggest Challenge" : "Resposta STAR — Maior Desafio Superado", text: langData.challenge_star || "" },
		{ id: "why_moving", title: isEn ? "Interview Answer — Why Looking for a New Role" : "Resposta de Entrevista — Por que busca nova oportunidade", text: langData.why_moving_answer || "" },
	];

	const exps = Array.isArray(langData.experiences) ? langData.experiences : [];
	const expPlainText = exps
		.map((ex) => `${ex.role || ""}${ex.company ? ` — ${ex.company}` : ""}${ex.date ? ` (${ex.date})` : ""}\n${(ex.bullets || []).map((b) => `• ${b}`).join("\n")}`)
		.join("\n\n");

	content.innerHTML =
		blocks
			.filter((b) => b.text)
			.map(
				(b) => `
			<div class="ob-kit-block">
				<div class="ob-kit-block-head">
					<strong>${escapeHtml(b.title)}</strong>
					<button type="button" class="btn btn-ghost btn-sm" data-copy-kit="${b.id}">${icon("copy")}<span>Copiar</span></button>
				</div>
				<p class="ob-kit-text">${escapeHtml(b.text)}</p>
			</div>`,
			)
			.join("") +
		(exps.length
			? `<div class="ob-kit-block">
				<div class="ob-kit-block-head">
					<strong>${isEn ? "ATS-Optimized Experience Bullets" : "Experiências Otimizadas para Currículo ATS"}</strong>
					<button type="button" class="btn btn-ghost btn-sm" data-copy-kit="experiences">${icon("copy")}<span>Copiar</span></button>
				</div>
				${exps
					.map(
						(ex) => `<div class="ob-kit-exp">
					<strong>${escapeHtml(ex.role || "")}${ex.company ? ` · ${escapeHtml(ex.company)}` : ""}</strong>${ex.date ? ` <span class="muted">(${escapeHtml(ex.date)})</span>` : ""}
					<ul>${(ex.bullets || []).map((b) => `<li>${escapeHtml(b)}</li>`).join("")}</ul>
				</div>`,
					)
					.join("")}
			</div>`
			: "");

	const copyMap = {
		summary: langData.summary || "",
		headline: langData.linkedin_headline || "",
		gupy: langData.gupy_intro || "",
		cover: langData.cover_letter || "",
		pitch: langData.interview_pitch || "",
		challenge: langData.challenge_star || "",
		why_moving: langData.why_moving_answer || "",
		experiences: expPlainText,
	};
	content.querySelectorAll("[data-copy-kit]").forEach((btn) => {
		btn.addEventListener("click", async () => {
			const txt = copyMap[btn.dataset.copyKit] || "";
			if (!txt) return;
			try {
				await navigator.clipboard.writeText(txt);
				notify("Texto copiado!", "success");
			} catch {
				notify("Não foi possível copiar automaticamente.", "error");
			}
		});
	});
}

function openOnboarding({ isEdit = false, hasExistingResume = false, initialStep = 1 } = {}) {
	onboardingContext = { isEdit, hasExistingResume };
	const emailEl = document.getElementById("onboardingUserEmail");
	if (emailEl && cloudUser) emailEl.textContent = cloudUser.email;

	const src = careerProfile || {};
	const nameEl = document.getElementById("obName");
	const roleEl = document.getElementById("obRole");
	const areaEl = document.getElementById("obArea");
	const senEl = document.getElementById("obSeniority");
	const cityEl = document.getElementById("obCity");
	const stateEl = document.getElementById("obState");
	const liEl = document.getElementById("obLinkedin");
	const ghEl = document.getElementById("obGithub");
	const pfEl = document.getElementById("obPortfolio");
	const extraEl = document.getElementById("obSkillsExtra");
	const errEl = document.getElementById("onboardingError");

	if (errEl) {
		errEl.textContent = "";
		errEl.hidden = true;
	}
	if (nameEl) nameEl.value = src.name || cloudUser?.name || "";
	if (roleEl) roleEl.value = src.role || "";
	if (areaEl && src.area) areaEl.value = src.area;
	if (senEl && src.seniority) senEl.value = src.seniority;
	const yearsEl = document.getElementById("obYearsExp");
	if (yearsEl && src.years_experience) yearsEl.value = src.years_experience;
	const availEl = document.getElementById("obAvailability");
	if (availEl && src.availability) availEl.value = src.availability;
	const salCltEl = document.getElementById("obSalaryClt");
	if (salCltEl) salCltEl.value = src.salary_clt || "";
	const salPjEl = document.getElementById("obSalaryPj");
	if (salPjEl) salPjEl.value = src.salary_pj || "";
	const sizeEl = document.getElementById("obCompanySize");
	if (sizeEl && src.company_size) sizeEl.value = src.company_size;
	const eduEl = document.getElementById("obEducation");
	if (eduEl) eduEl.value = src.education || "";
	const certEl = document.getElementById("obCertifications");
	if (certEl) certEl.value = src.certifications || "";
	const learnEl = document.getElementById("obLearningGoals");
	if (learnEl) learnEl.value = src.learning_goals || "";
	const projEl = document.getElementById("obTopProject");
	if (projEl) projEl.value = src.top_project || "";
	const chalEl = document.getElementById("obBiggestChallenge");
	if (chalEl) chalEl.value = src.biggest_challenge || "";
	const whyEl = document.getElementById("obWhyMoving");
	if (whyEl) whyEl.value = src.why_moving || "";
	const selectedSectors = new Set(src.sectors || []);
	document.querySelectorAll("#obSectors [data-ob-sector]").forEach((btn) => {
		const active = selectedSectors.has(btn.dataset.obSector);
		btn.classList.toggle("active", active);
		btn.setAttribute("aria-pressed", String(active));
	});
	if (cityEl) cityEl.value = src.city || "";
	if (stateEl) stateEl.value = src.state || "";
	if (liEl) liEl.value = src.linkedin || "";
	if (ghEl) ghEl.value = src.github || "";
	if (pfEl) pfEl.value = src.portfolio || "";

	const activeArea = src.area || document.getElementById("obArea")?.value || "Full Stack";
	renderObSkillChipsForArea(activeArea, src.skills || []);
	const presetSkills = new Set((AREA_SKILL_PRESETS[activeArea] || AREA_SKILL_PRESETS["Outra"]).map((s) => s.toLowerCase()));
	if (extraEl) {
		extraEl.value = (src.skills || []).filter((s) => !presetSkills.has(s.toLowerCase())).join(", ");
	}

	const selectedLangs = new Set(src.languages?.length ? src.languages : ["Português"]);
	document.querySelectorAll("#obLanguages input[type='checkbox']").forEach((cb) => {
		cb.checked = selectedLangs.has(cb.value);
	});
	const selectedMods = new Set(src.modalities?.length ? src.modalities : ["Remoto"]);
	document.querySelectorAll("#obModalities input[type='checkbox']").forEach((cb) => {
		if (cb.value === "Freelance") {
			cb.checked = (src.contracts || []).includes("Freelance");
		} else {
			cb.checked = selectedMods.has(cb.value);
		}
	});
	const scopeEl = document.getElementById("obJobScope");
	if (scopeEl) scopeEl.value = src.job_scope || "both";
	const contractEl = document.getElementById("obContractPref");
	if (contractEl) {
		if (src.contract_pref) contractEl.value = src.contract_pref;
		else if ((src.contracts || []).includes("CLT") && !(src.contracts || []).includes("PJ")) contractEl.value = "clt";
		else if ((src.contracts || []).includes("PJ") && !(src.contracts || []).includes("CLT")) contractEl.value = "pj";
		else contractEl.value = "both";
	}

	const selectedInterests = new Set(src.interests || []);
	document.querySelectorAll("#obInterests [data-ob-interest]").forEach((btn) => {
		const active = selectedInterests.has(btn.dataset.obInterest);
		btn.classList.toggle("active", active);
		btn.setAttribute("aria-pressed", String(active));
	});

	renderObExperienceRows(src.experiences_raw || []);
	const hlEl = document.getElementById("obHighlight");
	if (hlEl) hlEl.value = src.highlight || "";
	onboardingAiKit = src.ai_kit || null;
	onboardingKitLang = "pt";
	onboardingUploadedResume = null;
	const uploadStatus = document.getElementById("obCvUploadStatus");
	if (uploadStatus) {
		uploadStatus.textContent = "";
		uploadStatus.className = "ob-upload-status hidden";
	}
	document.getElementById("btnObRemoveCv")?.classList.add("hidden");
	const cvFileInput = document.getElementById("obCvFileInput");
	if (cvFileInput) cvFileInput.value = "";
	const choiceTitle = document.getElementById("obResumeChoiceProfileTitle");
	if (choiceTitle) choiceTitle.textContent = "Gerar currículo inicial com IA a partir das minhas respostas";
	const aiStatusEl = document.getElementById("obAiStatus");
	if (aiStatusEl) aiStatusEl.textContent = onboardingAiKit ? "Kit PT e EN salvo no seu perfil." : "";
	renderObAiKitPreview();

	const choiceGroup = document.getElementById("obResumeChoiceGroup");
	if (choiceGroup) {
		choiceGroup.classList.toggle("hidden", isEdit || hasExistingResume);
		if (!isEdit && !hasExistingResume) {
			const defaultChoice = cloudUser?.isOwner ? "template" : "profile";
			const radio = choiceGroup.querySelector(`input[name="obResumeStart"][value="${defaultChoice}"]`);
			if (radio) radio.checked = true;
		}
	}

	document.getElementById("btnCancelOnboarding")?.classList.toggle("hidden", !isEdit);
	const saveBtn = document.getElementById("btnSaveOnboarding");
	if (saveBtn) {
		saveBtn.querySelector("span").textContent = isEdit ? "Salvar alterações" : "Salvar perfil e começar";
	}

	setObStep(initialStep);
	setAppAuthState("onboarding");
	window.scrollTo({ top: 0, behavior: "instant" });
}

function applyParsedResumeToOnboarding(parsed, fileName = "") {
	const r = parsed?.resume || parsed;
	const p = parsed?.profile || {};
	if (!r || typeof r !== "object") return;

	onboardingUploadedResume = {
		...JSON.parse(JSON.stringify(EMPTY_RESUME)),
		...r,
		name: r.name || cloudUser?.name || "Seu nome",
		email: r.email || cloudUser?.email || "",
	};

	const setIfVal = (id, val) => {
		const el = document.getElementById(id);
		if (el && val) el.value = val;
	};
	setIfVal("obName", p.name || r.name);
	setIfVal("obRole", p.role || r.title);
	setIfVal("obArea", p.area);
	setIfVal("obSeniority", p.seniority);
	setIfVal("obCity", p.city);
	setIfVal("obState", p.state);
	setIfVal("obEducation", p.education || (r.education?.[0] ? `${r.education[0].degree || ""}${r.education[0].institution ? ` — ${r.education[0].institution}` : ""}` : ""));
	setIfVal("obCertifications", p.certifications);
	setIfVal("obLinkedin", p.linkedin || r.linkedin_url);
	setIfVal("obGithub", p.github || r.github_url);
	setIfVal("obPortfolio", p.portfolio || r.website_url);

	const extractedSkills = Array.isArray(p.skills) && p.skills.length
		? p.skills
		: (r.skills || []).flatMap((g) => (g.items || []).flatMap((i) => String(i).split(/[,;]+/).map((s) => s.trim()).filter(Boolean)));
	const detectedArea = document.getElementById("obArea")?.value || "Full Stack";
	renderObSkillChipsForArea(detectedArea, extractedSkills);
	if (extractedSkills.length) {
		const preset = new Set((AREA_SKILL_PRESETS[detectedArea] || AREA_SKILL_PRESETS["Outra"]).map((s) => s.toLowerCase()));
		const extras = [...new Set(extractedSkills.filter((s) => !preset.has(s.toLowerCase())))].slice(0, 15);
		const extraEl = document.getElementById("obSkillsExtra");
		if (extraEl && extras.length) extraEl.value = extras.join(", ");
	}

	if (Array.isArray(p.languages) && p.languages.length) {
		const langSet = new Set(p.languages.map((l) => l.toLowerCase()));
		document.querySelectorAll("#obLanguages input[type='checkbox']").forEach((cb) => {
			if (langSet.has(cb.value.toLowerCase())) cb.checked = true;
		});
	}

	const exps = Array.isArray(p.experiences_raw) && p.experiences_raw.length
		? p.experiences_raw
		: (r.experience || []).map((ex) => ({
			role: ex.role || "",
			company: ex.company || "",
			period: ex.date || "",
			what_i_did: (ex.bullets || []).join(" "),
			impact: "",
		}));
	if (exps.length) renderObExperienceRows(exps);

	const choiceTitle = document.getElementById("obResumeChoiceProfileTitle");
	if (choiceTitle) {
		choiceTitle.textContent = `Usar o currículo enviado (${fileName || "CV importado"}) como base`;
	}
	const profileRadio = document.querySelector('input[name="obResumeStart"][value="profile"]');
	if (profileRadio) profileRadio.checked = true;
}

async function handleOnboardingCvFile(file) {
	if (!file) return;
	const statusEl = document.getElementById("obCvUploadStatus");
	const removeBtn = document.getElementById("btnObRemoveCv");
	const uploadBtn = document.getElementById("btnObUploadCv");
	const setStatus = (msg, cls = "") => {
		if (!statusEl) return;
		statusEl.textContent = msg;
		statusEl.className = `ob-upload-status ${cls}`.trim();
	};

	if (file.size > 4 * 1024 * 1024) {
		setStatus("Arquivo muito grande (máximo 4 MB).", "error");
		return;
	}

	const lowerName = file.name.toLowerCase();
	if (lowerName.endsWith(".json")) {
		try {
			const text = await file.text();
			const json = JSON.parse(text);
			applyParsedResumeToOnboarding({ resume: json }, file.name);
			setStatus(`✅ Currículo JSON "${file.name}" importado! Revise os campos preenchidos abaixo.`, "ok");
			removeBtn?.classList.remove("hidden");
		} catch {
			setStatus("Arquivo JSON inválido.", "error");
		}
		return;
	}

	if (uploadBtn) uploadBtn.disabled = true;
	setStatus(`Lendo "${file.name}" com IA para preencher seu perfil automaticamente…`);
	try {
		const payload = {
			mode: "parse_cv",
			fileName: file.name,
			mimeType: file.type || "",
			customApiKey: customApiKeyInput?.value?.trim() || undefined,
		};
		if (lowerName.endsWith(".txt") || lowerName.endsWith(".md")) {
			payload.textContent = await file.text();
		} else {
			payload.fileBase64 = await new Promise((resolve, reject) => {
				const reader = new FileReader();
				reader.onload = () => resolve(String(reader.result || ""));
				reader.onerror = () => reject(new Error("Falha ao ler arquivo."));
				reader.readAsDataURL(file);
			});
		}

		const res = await fetch("/api/optimize", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(payload),
		});
		const data = await res.json().catch(() => null);
		if (!res.ok || !data?.resume) {
			throw new Error(data?.error || "Não foi possível extrair os dados do currículo.");
		}
		applyParsedResumeToOnboarding(data, file.name);
		setStatus(`✅ Currículo "${file.name}" analisado com sucesso! Os campos abaixo foram preenchidos automaticamente.`, "ok");
		removeBtn?.classList.remove("hidden");
	} catch (err) {
		setStatus(`Não foi possível ler "${file.name}": ${err.message}. Você pode preencher os campos abaixo e a IA gera seu currículo inicial.`, "error");
	} finally {
		if (uploadBtn) uploadBtn.disabled = false;
	}
}

function setupOnboarding() {
	const cvInput = document.getElementById("obCvFileInput");
	const dropzone = document.getElementById("obCvDropzone");
	document.getElementById("btnObUploadCv")?.addEventListener("click", () => cvInput?.click());
	cvInput?.addEventListener("change", () => {
		if (cvInput.files?.[0]) handleOnboardingCvFile(cvInput.files[0]);
	});
	document.getElementById("btnObRemoveCv")?.addEventListener("click", () => {
		onboardingUploadedResume = null;
		if (cvInput) cvInput.value = "";
		document.getElementById("btnObRemoveCv")?.classList.add("hidden");
		const st = document.getElementById("obCvUploadStatus");
		if (st) st.className = "ob-upload-status hidden";
		const choiceTitle = document.getElementById("obResumeChoiceProfileTitle");
		if (choiceTitle) choiceTitle.textContent = "Gerar currículo inicial com IA a partir das minhas respostas";
	});
	if (dropzone) {
		dropzone.addEventListener("dragover", (e) => {
			e.preventDefault();
			dropzone.classList.add("dragover");
		});
		dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
		dropzone.addEventListener("drop", (e) => {
			e.preventDefault();
			dropzone.classList.remove("dragover");
			const f = e.dataTransfer?.files?.[0];
			if (f) handleOnboardingCvFile(f);
		});
	}
	document.getElementById("obArea")?.addEventListener("change", (e) => {
		const currentlySelected = [...document.querySelectorAll("#obSkillChips [data-ob-skill].active")].map((b) => b.dataset.obSkill);
		renderObSkillChipsForArea(e.target.value, currentlySelected);
	});
	document.querySelectorAll("#obStepper [data-ob-goto]").forEach((pill) => {
		pill.addEventListener("click", () => {
			const target = Number(pill.dataset.obGoto);
			if (target > 1) {
				const name = document.getElementById("obName")?.value.trim();
				const role = document.getElementById("obRole")?.value.trim();
				if (!name || !role) {
					const errEl = document.getElementById("onboardingError");
					if (errEl) {
						errEl.textContent = "Preencha seu nome e cargo/profissão no Passo 1 para avançar.";
						errEl.hidden = false;
					}
					setObStep(1);
					return;
				}
			}
			setObStep(target);
		});
	});
	document.getElementById("btnObPrev")?.addEventListener("click", () => setObStep(onboardingStep - 1));
	document.getElementById("btnObSkipLater")?.addEventListener("click", () => {
		const name = document.getElementById("obName")?.value.trim();
		const role = document.getElementById("obRole")?.value.trim();
		if (!name || !role) {
			const errEl = document.getElementById("onboardingError");
			if (errEl) {
				errEl.textContent = "Preencha apenas seu nome e cargo/profissão (Passo 1) para entrar agora e completar o resto depois.";
				errEl.hidden = false;
			}
			setObStep(1);
			return;
		}
		profilePopupSnoozed = false;
		document.getElementById("onboardingForm")?.requestSubmit();
	});
	document.getElementById("btnPrpMinimize")?.addEventListener("click", () => {
		profilePopupSnoozed = true;
		updateProfileCompletionUI();
	});
	document.getElementById("btnPrpLater")?.addEventListener("click", () => {
		profilePopupSnoozed = true;
		updateProfileCompletionUI();
	});
	document.getElementById("btnPrpCompleteNow")?.addEventListener("click", () => {
		const { missing } = computeProfileCompleteness(careerProfile);
		openOnboarding({ isEdit: true, hasExistingResume: true, initialStep: missing[0]?.step || 2 });
	});
	document.getElementById("btnObNext")?.addEventListener("click", () => {
		if (onboardingStep === 1) {
			const name = document.getElementById("obName")?.value.trim();
			const role = document.getElementById("obRole")?.value.trim();
			if (!name || !role) {
				const errEl = document.getElementById("onboardingError");
				if (errEl) {
					errEl.textContent = "Informe seu nome completo e o cargo/profissão antes de avançar.";
					errEl.hidden = false;
				}
				return;
			}
		}
		setObStep(onboardingStep + 1);
		window.scrollTo({ top: 0, behavior: "smooth" });
	});
	document.querySelectorAll("#obInterests [data-ob-interest]").forEach((btn) => {
		btn.addEventListener("click", () => {
			const next = !btn.classList.contains("active");
			btn.classList.toggle("active", next);
			btn.setAttribute("aria-pressed", String(next));
		});
	});
	document.querySelectorAll("#obSectors [data-ob-sector]").forEach((btn) => {
		btn.addEventListener("click", () => {
			const next = !btn.classList.contains("active");
			btn.classList.toggle("active", next);
			btn.setAttribute("aria-pressed", String(next));
		});
	});
	document.getElementById("btnOnboardingSignOut")?.addEventListener("click", async () => {
		if (cloudUser?.isLocalFallback) {
			cloudUser = null;
			careerProfile = null;
			window.careerProfile = null;
			setAppAuthState("required");
			return;
		}
		await window.cloud.signOut();
	});
	document.getElementById("btnCancelOnboarding")?.addEventListener("click", () => {
		setAppAuthState("ready");
	});
	document.getElementById("btnAddObExp")?.addEventListener("click", () => {
		const list = document.getElementById("obExperiencesList");
		if (!list) return;
		list.appendChild(createObExpCard({}, list.children.length));
	});
	document.querySelectorAll("[data-ob-kit-lang]").forEach((btn) => {
		btn.addEventListener("click", () => {
			onboardingKitLang = btn.dataset.obKitLang || "pt";
			renderObAiKitPreview();
		});
	});
	document.getElementById("btnGenerateCareerKit")?.addEventListener("click", async () => {
		const btn = document.getElementById("btnGenerateCareerKit");
		const statusEl = document.getElementById("obAiStatus");
		const experiences = collectObExperiences();
		const chipSkills = [...document.querySelectorAll("#obSkillChips [data-ob-skill].active")].map((b) => b.dataset.obSkill);
		const extraSkills = (document.getElementById("obSkillsExtra")?.value || "")
			.split(/[,;]+/)
			.map((s) => s.trim())
			.filter(Boolean);
		const draftProfile = {
			name: document.getElementById("obName")?.value.trim() || cloudUser?.name || "",
			role: document.getElementById("obRole")?.value.trim() || "",
			area: document.getElementById("obArea")?.value || "Full Stack",
			seniority: document.getElementById("obSeniority")?.value || "Pleno",
			years_experience: document.getElementById("obYearsExp")?.value || "",
			availability: document.getElementById("obAvailability")?.value || "",
			skills: [...new Set([...chipSkills, ...extraSkills])],
			languages: [...document.querySelectorAll("#obLanguages input:checked")].map((cb) => cb.value),
			city: document.getElementById("obCity")?.value.trim() || "",
			state: (document.getElementById("obState")?.value.trim() || "").toUpperCase(),
			job_scope: document.getElementById("obJobScope")?.value || "both",
			contract_pref: document.getElementById("obContractPref")?.value || "both",
			salary_clt: document.getElementById("obSalaryClt")?.value.trim() || "",
			salary_pj: document.getElementById("obSalaryPj")?.value.trim() || "",
			company_size: document.getElementById("obCompanySize")?.value || "",
			sectors: [...document.querySelectorAll("#obSectors [data-ob-sector].active")].map((b) => b.dataset.obSector),
			education: document.getElementById("obEducation")?.value.trim() || "",
			certifications: document.getElementById("obCertifications")?.value.trim() || "",
			learning_goals: document.getElementById("obLearningGoals")?.value.trim() || "",
			top_project: document.getElementById("obTopProject")?.value.trim() || "",
			biggest_challenge: document.getElementById("obBiggestChallenge")?.value.trim() || "",
			why_moving: document.getElementById("obWhyMoving")?.value.trim() || "",
			modalities: [...document.querySelectorAll("#obModalities input:checked")].map((cb) => cb.value).filter((v) => v !== "Freelance"),
			contracts: (() => {
				const cp = document.getElementById("obContractPref")?.value || "both";
				const arr = cp === "clt" ? ["CLT"] : cp === "pj" ? ["PJ"] : ["CLT", "PJ"];
				if (document.getElementById("obFreelance")?.checked) arr.push("Freelance");
				return arr;
			})(),
			highlight: document.getElementById("obHighlight")?.value.trim() || "",
		};

		if (!draftProfile.role && !experiences.length && !draftProfile.highlight) {
			if (statusEl) statusEl.textContent = "Preencha ao menos o cargo-alvo ou uma experiência para a IA aprimorar.";
			return;
		}

		if (btn) btn.disabled = true;
		if (statusEl) statusEl.textContent = "A IA está gerando seu currículo ATS, carta e textos para sites em PT e EN…";
		try {
			const res = await fetch("/api/optimize", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					mode: "career_kit",
					profile: draftProfile,
					experiences,
					customApiKey: customApiKeyInput?.value?.trim() || undefined,
				}),
			});
			const data = await res.json().catch(() => null);
			if (!res.ok || !data?.pt) {
				throw new Error(data?.error || "IA indisponível");
			}
			onboardingAiKit = data;
			if (statusEl) statusEl.textContent = "Pronto! Kit gerado em Português e Inglês.";
			renderObAiKitPreview();
		} catch (err) {
			onboardingAiKit = buildFallbackCareerKit(draftProfile, experiences);
			if (statusEl) statusEl.textContent = `Rascunho estruturado localmente (${err.message || "sem IA no momento"}).`;
			renderObAiKitPreview();
		} finally {
			if (btn) btn.disabled = false;
		}
	});
	document.getElementById("onboardingForm")?.addEventListener("submit", async (e) => {
		e.preventDefault();
		const errEl = document.getElementById("onboardingError");
		const name = document.getElementById("obName")?.value.trim() || "";
		const role = document.getElementById("obRole")?.value.trim() || "";
		if (!name || !role) {
			if (errEl) {
				errEl.textContent = "Informe seu nome completo e o cargo-alvo para personalizar a plataforma.";
				errEl.hidden = false;
			}
			return;
		}
		if (errEl) errEl.hidden = true;

		const chipSkills = [...document.querySelectorAll("#obSkillChips [data-ob-skill].active")].map((b) => b.dataset.obSkill);
		const extraSkills = (document.getElementById("obSkillsExtra")?.value || "")
			.split(/[,;]+/)
			.map((s) => s.trim())
			.filter(Boolean);
		const skills = [...new Set([...chipSkills, ...extraSkills])];
		const languages = [...document.querySelectorAll("#obLanguages input:checked")].map((cb) => cb.value);
		const modalities = [...document.querySelectorAll("#obModalities input:checked")].map((cb) => cb.value).filter((v) => v !== "Freelance");
		const job_scope = document.getElementById("obJobScope")?.value || "both";
		const contract_pref = document.getElementById("obContractPref")?.value || "both";
		const contracts = contract_pref === "clt" ? ["CLT"] : contract_pref === "pj" ? ["PJ"] : ["CLT", "PJ"];
		if (document.getElementById("obFreelance")?.checked) contracts.push("Freelance");
		const interests = [...document.querySelectorAll("#obInterests [data-ob-interest].active")].map((b) => b.dataset.obInterest);

		const profile = {
			name,
			role,
			area: document.getElementById("obArea")?.value || "Full Stack",
			seniority: document.getElementById("obSeniority")?.value || "Pleno",
			years_experience: document.getElementById("obYearsExp")?.value || "",
			availability: document.getElementById("obAvailability")?.value || "",
			skills,
			languages,
			city: document.getElementById("obCity")?.value.trim() || "",
			state: (document.getElementById("obState")?.value.trim() || "").toUpperCase(),
			job_scope,
			contract_pref,
			salary_clt: document.getElementById("obSalaryClt")?.value.trim() || "",
			salary_pj: document.getElementById("obSalaryPj")?.value.trim() || "",
			company_size: document.getElementById("obCompanySize")?.value || "",
			sectors: [...document.querySelectorAll("#obSectors [data-ob-sector].active")].map((b) => b.dataset.obSector),
			education: document.getElementById("obEducation")?.value.trim() || "",
			certifications: document.getElementById("obCertifications")?.value.trim() || "",
			learning_goals: document.getElementById("obLearningGoals")?.value.trim() || "",
			top_project: document.getElementById("obTopProject")?.value.trim() || "",
			biggest_challenge: document.getElementById("obBiggestChallenge")?.value.trim() || "",
			why_moving: document.getElementById("obWhyMoving")?.value.trim() || "",
			modalities,
			contracts,
			interests,
			experiences_raw: collectObExperiences(),
			highlight: document.getElementById("obHighlight")?.value.trim() || "",
			ai_kit: onboardingAiKit || null,
			linkedin: document.getElementById("obLinkedin")?.value.trim() || "",
			github: document.getElementById("obGithub")?.value.trim() || "",
			portfolio: document.getElementById("obPortfolio")?.value.trim() || "",
			updated_at: new Date().toISOString(),
		};

		const saveBtn = document.getElementById("btnSaveOnboarding");
		if (saveBtn) saveBtn.disabled = true;
		try {
			const wantsProfileResume =
				!onboardingContext.isEdit &&
				!onboardingContext.hasExistingResume &&
				(document.querySelector('input[name="obResumeStart"]:checked')?.value || "profile") === "profile";

			// Se a pessoa NÃO subiu CV e ainda não rodou a IA, gera automaticamente pela IA antes de montar o CV inicial
			if (wantsProfileResume && !onboardingUploadedResume && !onboardingAiKit) {
				if (saveBtn) saveBtn.querySelector("span").textContent = "Gerando seu currículo com IA…";
				try {
					const aiRes = await fetch("/api/optimize", {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							mode: "career_kit",
							profile,
							experiences: profile.experiences_raw,
							customApiKey: customApiKeyInput?.value?.trim() || undefined,
						}),
					});
					const aiData = await aiRes.json().catch(() => null);
					if (aiRes.ok && aiData?.pt) {
						onboardingAiKit = aiData;
						profile.ai_kit = aiData;
					}
				} catch {
					// segue com fallback determinístico em buildResumeFromProfile
				}
			}

			careerProfile = profile;
			window.careerProfile = profile;
			if (cloudUser?.uid) {
				store.set(`${CAREER_PROFILE_LOCAL_PREFIX}${cloudUser.uid}`, profile);
			}
			if (!cloudUser?.isLocalFallback && window.cloud?.user) {
				await window.cloud.save("profile", { profile });
			}

			if (!onboardingContext.isEdit && !onboardingContext.hasExistingResume) {
				const resumeChoice = document.querySelector('input[name="obResumeStart"]:checked')?.value || "profile";
				if (resumeChoice === "profile") {
					currentResume = onboardingUploadedResume
						? {
							...onboardingUploadedResume,
							summary: profile.ai_kit?.pt?.summary || onboardingUploadedResume.summary,
							experience: profile.ai_kit?.pt?.experiences?.length
								? profile.ai_kit.pt.experiences
								: onboardingUploadedResume.experience,
						}
						: buildResumeFromProfile(profile, cloudUser);
					refreshResumeViews();
				}
				if (!cloudUser?.isLocalFallback && window.cloud?.user) {
					await window.cloud.save("resume", { resume: currentResume });
				}
			}

			applyCareerProfileToUI();
			window.dispatchEvent(new CustomEvent("career-profile-updated", { detail: profile }));
			const comp = computeProfileCompleteness(profile);
			if (comp.isComplete) profilePopupSnoozed = false;
			setAppAuthState("ready");
			notify(
				comp.isComplete
					? "Perfil 100% completo! Tudo personalizado para a sua carreira."
					: `Perfil salvo (${comp.pct}%)! Você pode completar os itens restantes quando quiser.`,
				"success",
			);
		} catch (err) {
			if (errEl) {
				errEl.textContent = "Não foi possível salvar seu perfil: " + (err.message || "tente novamente.");
				errEl.hidden = false;
			}
		} finally {
			if (saveBtn) saveBtn.disabled = false;
		}
	});
}

function applyCareerProfileToUI() {
	const jobsPane = document.getElementById("tab-jobs");
	if (jobsPane) {
		let bar = document.getElementById("jobsProfileBar");
		if (!bar) {
			bar = document.createElement("div");
			bar.id = "jobsProfileBar";
			bar.className = "profile-banner hidden";
			const toolbar = jobsPane.querySelector(".jobs-toolbar");
			if (toolbar) toolbar.before(bar);
		}
		if (careerProfile) {
			const scopeLabel =
				careerProfile.job_scope === "national"
					? "Vagas Nacionais (BR)"
					: careerProfile.job_scope === "international"
						? "Vagas Internacionais"
						: "Nacionais e Internacionais";
			const contractLabel = (careerProfile.contracts || []).join(" / ");
			const parts = [
				careerProfile.role,
				careerProfile.seniority,
				scopeLabel,
				contractLabel,
				[careerProfile.city, careerProfile.state].filter(Boolean).join("/"),
			].filter(Boolean);
			const topSkills = (careerProfile.skills || []).slice(0, 5).join(", ");
			bar.innerHTML = `
				<div><strong>🎯 Match personalizado:</strong> ${escapeHtml(parts.join(" · "))}${topSkills ? ` — <span class="muted">${escapeHtml(topSkills)}</span>` : ""}</div>
				<button type="button" class="link-btn" id="btnJobsEditProfile">Editar perfil</button>
			`;
			bar.classList.remove("hidden");
			bar.querySelector("#btnJobsEditProfile")?.addEventListener("click", () => openOnboarding({ isEdit: true, hasExistingResume: true }));
		} else {
			bar.classList.add("hidden");
		}
	}

	if (careerProfile?.ai_kit?.pt) {
		const gupyEl = document.getElementById("kitGupyIntro");
		const hlEl = document.getElementById("kitLinkedinHeadline");
		if (gupyEl && careerProfile.ai_kit.pt.gupy_intro) {
			gupyEl.value = careerProfile.ai_kit.pt.gupy_intro;
		}
		if (hlEl && careerProfile.ai_kit.pt.linkedin_headline) {
			hlEl.value = careerProfile.ai_kit.pt.linkedin_headline;
		}
	}

	if (allJobs.length) applyJobFilters();
	if (allEvents.length) renderEvents();
	if (talentState.platforms.length) renderTalentTracker();
	if (typeof allArticles !== "undefined" && allArticles.length) renderArticles();
}

function setupAccount() {
	setupLandingAuth();
	setupOnboarding();

	let cloudInitialized = false;
	onCloud((cloud) => {
		cloudInitialized = true;
		document.getElementById("accountBox")?.classList.remove("hidden");
		cloud.onAuthChange(handleAuthChange);
	});

	// Fallback caso Firebase não carregue (ex.: offline ou bloqueador)
	setTimeout(() => {
		if (!cloudInitialized && !window.cloud) {
			setAppAuthState("required");
			showLandingAuthError("Não foi possível conectar ao servidor de autenticação. Verifique sua conexão e recarregue.");
		}
	}, 5000);

	document
		.getElementById("btnSignIn")
		?.addEventListener("click", () => openAuthModal("signin"));
	document.getElementById("btnEditProfile")?.addEventListener("click", () =>
		openOnboarding({ isEdit: true, hasExistingResume: true }),
	);
	document.getElementById("btnSignOut")?.addEventListener("click", async () => {
		if (cloudUser?.isLocalFallback) {
			cloudUser = null;
			careerProfile = null;
			window.careerProfile = null;
			setAppAuthState("required");
			notify("Você saiu do modo local.", "info");
			return;
		}
		await window.cloud.signOut();
		notify("Você saiu da conta. Os dados continuam salvos nela.", "info");
	});

	// Modal de login/cadastro
	const modal = document.getElementById("authModal");
	modal.addEventListener("click", (e) => {
		if (e.target === modal || e.target.closest("[data-close-modal]"))
			closeModal(modal);
	});
	document
		.querySelectorAll("[data-auth-mode]")
		.forEach((b) =>
			b.addEventListener("click", () => setAuthMode(b.dataset.authMode)),
		);
	document
		.getElementById("btnGoogle")
		.addEventListener("click", () =>
			runAuth(() => window.cloud.signInWithGoogle()),
		);
	document.getElementById("authForm").addEventListener("submit", (e) => {
		e.preventDefault();
		const name = document.getElementById("authName").value;
		const email = document.getElementById("authEmail").value;
		const password = document.getElementById("authPassword").value;
		if (authMode === "reset") {
			return runAuth(
				() => window.cloud.resetPassword(email),
				() => {
					notify(
						"Enviamos um link para redefinir a senha. Confira seu e-mail (e a caixa de spam).",
						"success",
						{ timeout: 8000 },
					);
					setAuthMode("signin");
				},
			);
		}
		if (authMode === "signup" && password.length < 6)
			return showAuthError("A senha precisa ter pelo menos 6 caracteres.");
		runAuth(() =>
			authMode === "signup"
				? window.cloud.signUp(name, email, password)
				: window.cloud.signInWithEmail(email, password),
		);
	});
	document
		.getElementById("btnForgot")
		.addEventListener("click", () =>
			setAuthMode(authMode === "reset" ? "signin" : "reset"),
		);
	document.addEventListener("keydown", (e) => {
		if (e.key === "Escape" && !modal.classList.contains("hidden"))
			closeModal(modal);
	});
}

function openAuthModal(mode) {
	setAuthMode(mode);
	document.getElementById("authModal").classList.remove("hidden");
	setTimeout(
		() =>
			document
				.getElementById(mode === "signup" ? "authName" : "authEmail")
				.focus(),
		50,
	);
}

function closeModal(modal) {
	modal.classList.add("hidden");
}

function setAuthMode(mode) {
	authMode = mode;
	const isSignup = mode === "signup";
	const isReset = mode === "reset";
	document.querySelectorAll("[data-auth-mode]").forEach((b) => {
		const on = b.dataset.authMode === mode;
		b.classList.toggle("active", on);
		b.setAttribute("aria-selected", String(on));
	});
	document.getElementById("authTitle").textContent = isSignup
		? "Criar sua conta"
		: isReset
			? "Recuperar senha"
			: "Entrar no Career Studio";
	document.getElementById("nameGroup").hidden = !isSignup;
	document.getElementById("passwordGroup").hidden = isReset;
	document.getElementById("passwordHint").hidden = !isSignup;
	document.getElementById("authPassword").autocomplete = isSignup
		? "new-password"
		: "current-password";
	document.getElementById("authSubmit").textContent = isSignup
		? "Criar conta"
		: isReset
			? "Enviar link de recuperação"
			: "Entrar";
	document.getElementById("btnForgot").textContent = isReset
		? "Voltar para o login"
		: "Esqueci minha senha";
	document.getElementById("btnForgot").hidden = isSignup;
	document.getElementById("btnGoogle").hidden = isReset;
	document.querySelector("#authModal .divider").hidden = isReset;
	document.querySelector("#authModal .segmented").hidden = isReset;
	showAuthError("");
}

function showAuthError(msg) {
	const el = document.getElementById("authError");
	el.textContent = msg;
	el.hidden = !msg;
}

async function runAuth(action, onSuccess) {
	const submit = document.getElementById("authSubmit");
	const google = document.getElementById("btnGoogle");
	submit.disabled = google.disabled = true;
	showAuthError("");
	try {
		const result = await action();
		if (result === null) return; // janela do Google fechada pela pessoa
		if (onSuccess) onSuccess();
		else closeModal(document.getElementById("authModal"));
	} catch (err) {
		showAuthError(err.message || "Não foi possível concluir. Tente novamente.");
	} finally {
		submit.disabled = google.disabled = false;
	}
}

function renderAccount() {
	const info = document.getElementById("accountInfo");
	document.getElementById("btnSignIn")?.classList.toggle("hidden", !!cloudUser);
	document.getElementById("btnEditProfile")?.classList.toggle("hidden", !cloudUser);
	info?.classList.toggle("hidden", !cloudUser);
	// "Sincronizar portfólio" puxa o portfólio da dona do app: oculto para outras contas
	document
		.getElementById("btnSyncPortfolio")
		?.classList.toggle("hidden", !!cloudUser && !cloudUser.isOwner);
	if (!cloudUser) return;
	const avatar = document.getElementById("accountAvatar");
	const initials = (cloudUser.name || cloudUser.email || "?")
		.split(/[\s@.]+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((s) => s[0].toUpperCase())
		.join("");
	if (avatar) {
		avatar.innerHTML = cloudUser.photo
			? `<img src="${escapeHtml(cloudUser.photo)}" alt="" referrerpolicy="no-referrer">`
			: escapeHtml(initials);
	}
	const nameEl = document.getElementById("accountName");
	if (nameEl) {
		nameEl.textContent = careerProfile?.name || cloudUser.name || cloudUser.email;
		nameEl.title = cloudUser.email;
	}
}

function setSyncStatus(text, state = "ok") {
	const el = document.getElementById("accountStatus");
	if (!el) return;
	el.className = `account-status ${state}`;
	el.querySelector("span").textContent = text;
}

async function handleAuthChange() {
	cloudUnsubs.forEach((fn) => fn());
	cloudUnsubs = [];
	cloudUser = window.cloud.user;
	renderAccount();

	if (!cloudUser) {
		careerProfile = null;
		window.careerProfile = null;
		setAppAuthState("required");
		jobTracking = store.get(TRACK_LOCAL_KEY, {});
		return;
	}

	setSyncStatus("Sincronizando…", "busy");
	try {
		// 1) Carrega currículo e perfil de carreira da conta
		const [savedResume, savedProfile] = await Promise.all([
			window.cloud.load("resume").catch(() => null),
			window.cloud.load("profile").catch(() => null),
		]);

		const hasExistingResume = Boolean(savedResume?.resume);
		if (hasExistingResume) {
			currentResume = savedResume.resume;
			refreshResumeViews();
		}

		const localProfile = store.get(`${CAREER_PROFILE_LOCAL_PREFIX}${cloudUser.uid}`, null);
		careerProfile = savedProfile?.profile || localProfile || null;
		window.careerProfile = careerProfile;

		if (!careerProfile) {
			// Primeiro acesso: abre a página de cadastro de perfil de carreira
			openOnboarding({ isEdit: false, hasExistingResume });
		} else {
			if (!hasExistingResume) {
				await window.cloud.save("resume", { resume: currentResume });
			}
			renderAccount();
			applyCareerProfileToUI();
			setAppAuthState("ready");
		}

		// 2) Cadastros: junta navegador + nuvem e acompanha mudanças de outros dispositivos
		cloudUnsubs.push(
			window.cloud.watch("talent", (data, pending) => {
				if (pending) return;
				const remote = data?.status || {};
				const merged = mergeTalentStatus(remote, talentState.status);
				talentState.status = merged;
				store.set(TALENT_LOCAL_KEY, merged);
				if (talentState.platforms.length) renderTalentTracker();
				if (JSON.stringify(merged) !== JSON.stringify(remote)) {
					window.cloud
						.save("talent", { status: merged })
						.catch((e) => console.warn("[cloud] talent:", e.message));
				}
			}),
		);

		// 3) Learning Hub: sincroniza cursos, certificações e metas sob careerStudio/{uid}/data/learning
		cloudUnsubs.push(
			window.cloud.watch("learning", (data, pending) => {
				if (pending) return;
				if (data?.state) {
					window.learningHub?.onCloudSnapshot(data);
				} else {
					const localLearning = window.learningHub?.getState?.();
					if (localLearning?.items?.length) {
						window.cloud
							.save("learning", { state: localLearning })
							.catch((e) => console.warn("[cloud] learning:", e.message));
					}
				}
			}),
		);

		// 4) Vagas acompanhadas e candidaturas: o que estava só no navegador sobe para a conta
		await migrateLocalTracking();
		cloudUnsubs.push(
			window.cloud.watchJobs((map) => {
				jobTracking = map;
				renderApplications();
				if (allJobs.length) applyJobFilters();
			}),
		);

		setSyncStatus("Sincronizado", "ok");
		if (talentState.platforms.length) renderTalentTracker();
		if (allJobs.length) applyJobFilters();
	} catch (err) {
		setSyncStatus("Erro ao sincronizar", "error");
		const denied = /permission|insufficient/i.test(err.message);
		notify(
			denied
				? "Erro ao sincronizar: as regras do Firestore ainda não permitem o acesso. Publique o arquivo firestore.rules no console do Firebase."
				: "Erro ao sincronizar com a nuvem: " + err.message,
			"error",
			{ timeout: 12000 },
		);
	}
}

function refreshResumeViews() {
	jsonEditor.value = JSON.stringify(currentResume, null, 2);
	populateForm();
	renderPreviewNow();
	if (allJobs.length) applyJobFilters();
}

function askFirstResume() {
	return new Promise((resolve) => {
		const modal = document.getElementById("choiceModal");
		modal.classList.remove("hidden");
		modal.querySelectorAll("[data-choice]").forEach((btn) => {
			btn.onclick = () => {
				modal.classList.add("hidden");
				resolve(btn.dataset.choice);
			};
		});
	});
}

// =============================================================================
// Acompanhamento de vagas e candidaturas
// Sem login: salvo no navegador. Com login: Firestore (careerStudio/{uid}/jobs/{id}).
// Cada registro: { title, company, url, saved, adapted_at, applied_at, stage, history[], next_at, ... }
// =============================================================================
const TRACK_LOCAL_KEY = "job_tracking";

const STAGES = [
	{ id: "applied", label: "Inscrição enviada", group: "active" },
	{ id: "screening", label: "Em triagem", group: "active" },
	{ id: "hr_interview", label: "Entrevista RH", group: "interview" },
	{ id: "technical", label: "Teste / entrevista técnica", group: "interview" },
	{ id: "final", label: "Entrevista final", group: "interview" },
	{ id: "offer", label: "Proposta", group: "offer" },
	{ id: "hired", label: "Contratada", group: "won" },
	{ id: "rejected", label: "Não aprovada", group: "closed" },
	{ id: "withdrawn", label: "Desisti", group: "closed" },
	{ id: "ghosted", label: "Sem retorno", group: "closed" },
];
const STAGE_BY_ID = Object.fromEntries(STAGES.map((s) => [s.id, s]));
const stageLabel = (id) => STAGE_BY_ID[id]?.label || "Inscrição enviada";
const isActiveStage = (id) =>
	["active", "interview", "offer"].includes(
		STAGE_BY_ID[id || "applied"]?.group,
	);
const NO_RESPONSE_DAYS = 14;

let appsFilter = { stage: "all", q: "", sort: "recent" };
let editingAppId = null;

// Carrega o acompanhamento do navegador logo na abertura (antes do login, se houver)
jobTracking = store.get(TRACK_LOCAL_KEY, {});

const nowIso = () => new Date().toISOString();
const toDateInput = (iso) => (iso ? String(iso).slice(0, 10) : "");
const fromDateInput = (v) =>
	v ? new Date(`${v}T12:00:00`).toISOString() : null;
const daysSince = (iso) =>
	iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86400000) : null;

async function persistTrack(id, entry) {
	if (cloudUser) {
		if (entry) await window.cloud.setJob(id, entry);
		else await window.cloud.removeJob(id);
		return;
	}
	const local = store.get(TRACK_LOCAL_KEY, {});
	if (entry) local[id] = entry;
	else delete local[id];
	if (!store.set(TRACK_LOCAL_KEY, local))
		throw new Error("Não foi possível salvar no navegador.");
}

// Na primeira sincronização com a conta, envia o que estava só no navegador.
async function migrateLocalTracking() {
	const local = store.get(TRACK_LOCAL_KEY, {});
	const ids = Object.keys(local);
	if (!ids.length) return;
	await Promise.all(ids.map((id) => window.cloud.setJob(id, local[id])));
	store.remove(TRACK_LOCAL_KEY);
	notify(
		`${ids.length} vaga(s) acompanhada(s) enviada(s) para a sua conta.`,
		"success",
	);
}

function jobSnapshot(job) {
	return {
		title: job.title,
		company: job.company,
		url: job.url,
		location: stripEmoji(job.location || ""),
		source: job.source || "",
		source_type: job.source_type || "",
		sector: job.sector || "tech",
	};
}

async function saveTrackEntry(id, entry) {
	const next = { ...entry, last_update_at: nowIso() };
	jobTracking[id] = next; // atualização otimista
	renderApplications();
	if (allJobs.length) applyJobFilters();
	await persistTrack(id, next);
	return next;
}

async function trackJob(job, patch) {
	return saveTrackEntry(job.id, {
		...(jobTracking[job.id] || {}),
		...jobSnapshot(job),
		...patch,
	});
}

async function toggleJobTrack(job, kind) {
	const cur = jobTracking[job.id] || {};
	try {
		if (kind === "applied") {
			if (cur.applied_at) {
				// Já aplicou: abre o acompanhamento em vez de desfazer (evita perder o histórico)
				switchTab("tab-applications");
				openAppModal(job.id);
				return;
			}
			const at = nowIso();
			const reviewSkills = Array.isArray(job.matchedSkills) ? job.matchedSkills : [];
			const learnSkills = Array.isArray(job.missingSkills) ? job.missingSkills : [];
			await trackJob(job, {
				applied_at: at,
				stage: "applied",
				cv_version: activeCvVersionLabel,
				matched_skills: reviewSkills,
				missing_skills: learnSkills,
				history: [...(cur.history || []), { stage: "applied", at }],
			});

			let syncedStudy = false;
			try {
				if (window.cloud?.syncAppliedJobPriority) {
					syncedStudy = Boolean(
						await window.cloud.syncAppliedJobPriority({
							jobId: job.id,
							title: job.title,
							company: job.company,
							url: job.url,
							appliedAt: at,
							reviewSkills,
							learnSkills,
						}),
					);
				}
			} catch (e) {
				console.warn("[bridge] Falha ao enviar prioridade da vaga ao StudyFlow:", e.message);
			}

			notify(
				syncedStudy
					? `“${job.title}” foi para Candidaturas e virou prioridade de revisão/estudo no StudyFlow!`
					: `“${job.title}” foi para Candidaturas. Configure sua chave privada da ponte em Entrevistas para priorizar no StudyFlow.`,
				"success",
				{ timeout: 4500 },
			);
			return;
		}
		const next = { ...cur, ...jobSnapshot(job), saved: !cur.saved };
		if (!next.saved && !next.applied_at && !next.adapted_at) {
			delete jobTracking[job.id];
			if (allJobs.length) applyJobFilters();
			await persistTrack(job.id, null);
		} else {
			await saveTrackEntry(job.id, next);
		}
	} catch (err) {
		notify("Erro ao salvar acompanhamento: " + err.message, "error");
	}
}

// ---------------------------------------------------------------------------
// Página "Candidaturas" (planilha)
// ---------------------------------------------------------------------------
function applicationsList() {
	return Object.entries(jobTracking)
		.filter(([, t]) => t && t.applied_at)
		.map(([id, t]) => ({ id, ...t, stage: t.stage || "applied" }));
}

function appAlerts(a) {
	const alerts = [];
	if (a.next_at && isActiveStage(a.stage)) {
		const d = daysSince(a.next_at);
		if (d > 0)
			alerts.push({
				cls: "warn",
				text: `Próximo passo atrasado ${d} dia${d > 1 ? "s" : ""}`,
			});
		else if (d === 0)
			alerts.push({ cls: "info", text: "Próximo passo é hoje" });
	}
	const idle = daysSince(a.last_stage_at || a.applied_at);
	if (!a.next_at && isActiveStage(a.stage) && idle >= NO_RESPONSE_DAYS) {
		alerts.push({
			cls: "warn",
			text: `Sem retorno há ${idle} dias — vale um follow-up`,
		});
	}
	return alerts;
}

function setupApplications() {
	const search = document.getElementById("appsSearch");
	const sort = document.getElementById("appsSort");
	let t = null;
	search.addEventListener("input", () => {
		clearTimeout(t);
		t = setTimeout(() => {
			appsFilter.q = search.value.trim();
			renderApplications();
		}, 150);
	});
	sort.addEventListener("change", () => {
		appsFilter.sort = sort.value;
		renderApplications();
	});
	document.getElementById("appsStageFilter").addEventListener("click", (e) => {
		const chip = e.target.closest("[data-stage-filter]");
		if (!chip) return;
		appsFilter.stage = chip.dataset.stageFilter;
		renderApplications();
	});
	document
		.getElementById("btnAddApp")
		.addEventListener("click", () => openAppModal(null));
	document
		.getElementById("btnExportApps")
		.addEventListener("click", exportApplicationsCsv);

	// Tabela: mudar etapa direto na linha, abrir detalhes
	const table = document.getElementById("appsTable");
	table.addEventListener("change", (e) => {
		const sel = e.target.closest("[data-stage-select]");
		if (sel) changeStage(sel.dataset.stageSelect, sel.value);
	});
	table.addEventListener("click", (e) => {
		const open = e.target.closest("[data-open-app]");
		if (open) openAppModal(open.dataset.openApp);
	});

	// Modal
	const modal = document.getElementById("appModal");
	document.getElementById("appStage").innerHTML = STAGES.map(
		(s) => `<option value="${s.id}">${s.label}</option>`,
	).join("");
	modal.addEventListener("click", (e) => {
		if (e.target === modal || e.target.closest("[data-close-app]"))
			modal.classList.add("hidden");
	});
	document.addEventListener("keydown", (e) => {
		if (e.key === "Escape" && !modal.classList.contains("hidden"))
			modal.classList.add("hidden");
	});
	document.getElementById("appForm").addEventListener("submit", (e) => {
		e.preventDefault();
		saveAppFromModal();
	});
	document
		.getElementById("btnDeleteApp")
		.addEventListener("click", deleteAppFromModal);

	renderApplications();
}

async function changeStage(id, stage) {
	const cur = jobTracking[id];
	if (!cur || cur.stage === stage) return;
	const at = nowIso();
	try {
		await saveTrackEntry(id, {
			...cur,
			stage,
			last_stage_at: at,
			history: [...(cur.history || []), { stage, at }],
		});
		notify(`Etapa atualizada: ${stageLabel(stage)}.`, "success", {
			timeout: 2500,
		});
	} catch (err) {
		notify("Erro ao atualizar etapa: " + err.message, "error");
	}
}

function renderFunnelDiagnosis(all = [], interviews = 0) {
	const box = document.getElementById("appsFunnelDiagnosis");
	if (!box) return;

	const hadStage = (a, ids) =>
		ids.includes(a.stage) || (a.history || []).some((h) => ids.includes(h.stage));
	const closedNegative = (a) => a.stage === "rejected" || a.stage === "ghosted";

	const total = all.length;
	const interviewRate = total ? interviews / total : 0;
	const preTechRejected = all.filter(
		(a) => closedNegative(a) && !hadStage(a, ["technical", "final", "offer", "hired"]),
	).length;
	const techRejected = all.filter(
		(a) =>
			closedNegative(a) &&
			hadStage(a, ["hr_interview", "technical"]) &&
			!hadStage(a, ["final", "offer", "hired"]),
	).length;
	const finalRejected = all.filter(
		(a) => closedNegative(a) && hadStage(a, ["final"]) && !hadStage(a, ["offer", "hired"]),
	).length;
	const offerNotClosed = all.filter(
		(a) =>
			["rejected", "withdrawn", "ghosted"].includes(a.stage) &&
			hadStage(a, ["offer"]) &&
			a.stage !== "hired",
	).length;

	const rows = [
		{
			signal: "Muitas candidaturas, poucas entrevistas",
			hypothesis:
				"Currículo, posicionamento ou baixa compatibilidade com as vagas escolhidas — revise palavras-chave, formato DOCX/1 coluna e priorize vagas com maior aderência.",
			triggered: total >= 5 && interviewRate < 0.15,
			count: total >= 5 ? `${interviews}/${total} (${Math.round(interviewRate * 100)}%)` : "",
		},
		{
			signal: "Reprovação antes da entrevista técnica",
			hypothesis:
				"Requisitos eliminatórios, localização/fuso, idioma ou nível de experiência exigido na triagem inicial.",
			triggered: preTechRejected >= 3,
			count: preTechRejected ? `${preTechRejected} vaga(s)` : "",
		},
		{
			signal: "Passa no RH, reprova no técnico",
			hypothesis:
				"Preparação técnica (System Design, live coding, arquitetura) ou clareza ao defender decisões técnicas na entrevista.",
			triggered: techRejected >= 2,
			count: techRejected ? `${techRejected} vaga(s)` : "",
		},
		{
			signal: "Passa no técnico, reprova na entrevista final",
			hypothesis:
				"Comunicação executiva, demonstração de autonomia, storytelling de entregas ou alinhamento cultural com a equipe.",
			triggered: finalRejected >= 1,
			count: finalRejected ? `${finalRejected} vaga(s)` : "",
		},
		{
			signal: "Chega à negociação / proposta e não fecha",
			hypothesis:
				"Alinhamento de remuneração, modelo de contrato (PJ/EOR/CLT) ou expectativas de escopo e benefícios.",
			triggered: offerNotClosed >= 1,
			count: offerNotClosed ? `${offerNotClosed} vaga(s)` : "",
		},
	];

	const triggeredCount = rows.filter((r) => r.triggered).length;
	const subtitle = triggeredCount
		? `${triggeredCount} padrão(ões) identificado(s) no seu histórico — use como hipóteses (não diagnóstico definitivo) para ajustar sua estratégia.`
		: "Registre suas etapas (RH, técnica, final, proposta) para o sistema sinalizar onde o funil está travando. Use sempre como hipótese para ajustar a estratégia.";

	box.innerHTML = `
    <details class="card funnel-card" ${triggeredCount ? "open" : ""}>
      <summary class="ats-resources-summary">
        <span><strong>Diagnóstico do funil de candidaturas</strong> ${triggeredCount ? `<span class="meta-chip text-warn">${triggeredCount} alerta(s)</span>` : `<small class="muted">(como interpretar seus resultados)</small>`}</span>
        <svg class="chev" aria-hidden="true"><use href="#i-chevron"/></svg>
      </summary>
      <p class="card-sub" style="margin-top:8px">${escapeHtml(subtitle)}</p>
      <div class="funnel-list">
        ${rows
					.map(
						(r) => `
          <div class="funnel-row ${r.triggered ? "triggered" : ""}">
            <strong>${escapeHtml(r.signal)}${r.count ? ` <span class="muted">(${escapeHtml(r.count)})</span>` : ""}</strong>
            <span>${escapeHtml(r.hypothesis)}</span>
          </div>`,
					)
					.join("")}
      </div>
    </details>`;
}

function renderApplications() {
	const table = document.getElementById("appsTable");
	if (!table) return;
	const all = applicationsList();

	// Contador no menu: candidaturas em andamento
	const active = all.filter((a) => isActiveStage(a.stage));
	const navCount = document.getElementById("appsNavCount");
	if (navCount) navCount.textContent = all.length ? active.length || "" : "";

	// Indicadores
	const responded = all.filter(
		(a) => a.stage !== "applied" && a.stage !== "ghosted",
	).length;
	const interviews = all.filter((a) =>
		(a.history || []).some((h) =>
			["interview", "offer", "won"].includes(STAGE_BY_ID[h.stage]?.group),
		),
	).length;
	const offers = all.filter(
		(a) =>
			["offer", "hired"].includes(a.stage) ||
			(a.history || []).some((h) => h.stage === "offer"),
	).length;
	const needsAction = all.filter((a) =>
		appAlerts(a).some((x) => x.cls === "warn"),
	).length;
	document.getElementById("appsStats").innerHTML = `
    <div class="stat"><span class="stat-value">${all.length}</span><span class="stat-label">candidaturas</span></div>
    <div class="stat"><span class="stat-value">${active.length}</span><span class="stat-label">em andamento</span></div>
    <div class="stat"><span class="stat-value">${all.length ? Math.round((responded / all.length) * 100) : 0}%</span><span class="stat-label">taxa de resposta</span></div>
    <div class="stat"><span class="stat-value">${interviews}</span><span class="stat-label">chegaram a entrevista</span></div>
    <div class="stat"><span class="stat-value ${offers ? "text-ok" : ""}">${offers}</span><span class="stat-label">propostas</span></div>
    <div class="stat"><span class="stat-value ${needsAction ? "text-warn" : ""}">${needsAction}</span><span class="stat-label">pedem ação</span></div>`;

	renderFunnelDiagnosis(all, interviews);

	// Filtro por etapa (com contagem)
	const counts = all.reduce(
		(acc, a) => ((acc[a.stage] = (acc[a.stage] || 0) + 1), acc),
		{},
	);
	const chips = [
		["all", "Todas", all.length],
		["active", "Em andamento", active.length],
		...STAGES.filter((s) => counts[s.id]).map((s) => [
			s.id,
			s.label,
			counts[s.id],
		]),
	];
	document.getElementById("appsStageFilter").innerHTML = chips
		.map(
			([v, l, c]) =>
				`<button type="button" class="chip${appsFilter.stage === v ? " active" : ""}" data-stage-filter="${v}">${escapeHtml(l)}<span class="chip-count">${c}</span></button>`,
		)
		.join("");

	// Linhas
	const q = norm(appsFilter.q);
	let rows = all.filter(
		(a) =>
			(appsFilter.stage === "all" ||
				(appsFilter.stage === "active"
					? isActiveStage(a.stage)
					: a.stage === appsFilter.stage)) &&
			(!q ||
				norm(
					`${a.company} ${a.title} ${a.notes || ""} ${a.contact || ""}`,
				).includes(q)),
	);
	const by = {
		recent: (a, b) =>
			String(b.last_update_at || b.applied_at).localeCompare(
				String(a.last_update_at || a.applied_at),
			),
		applied: (a, b) => String(b.applied_at).localeCompare(String(a.applied_at)),
		next: (a, b) =>
			String(a.next_at || "9999").localeCompare(String(b.next_at || "9999")),
		company: (a, b) =>
			String(a.company).localeCompare(String(b.company), "pt-BR"),
	};
	rows.sort(by[appsFilter.sort] || by.recent);

	const storage = document.getElementById("appsStorageNote");
	if (storage)
		storage.textContent = cloudUser
			? "Salvo na sua conta e sincronizado entre dispositivos."
			: "Salvo neste navegador. Entre na sua conta para sincronizar entre dispositivos — ou use “Exportar planilha” como cópia de segurança.";

	if (!all.length) {
		table.innerHTML = `<div class="empty-state small">${icon("table")}<h3>Nenhuma candidatura ainda</h3>
      <p>Em <strong>Vagas</strong>, clique em “Apliquei” quando enviar uma candidatura — ou use “Adicionar candidatura” para registrar uma feita fora daqui (LinkedIn, indicação…).</p></div>`;
		return;
	}
	if (!rows.length) {
		table.innerHTML = `<div class="empty-state small"><p>Nenhuma candidatura com esse filtro.</p></div>`;
		return;
	}

	table.innerHTML = `
    <table class="apps-table">
      <thead><tr>
        <th>Vaga</th><th>Inscrição</th><th>Etapa</th><th>Próximo passo</th><th>Atualizada</th><th class="col-actions"><span class="sr-only">Ações</span></th>
      </tr></thead>
      <tbody>
        ${rows
					.map((a) => {
						const alerts = appAlerts(a);
						const group = STAGE_BY_ID[a.stage]?.group || "active";
						return `<tr class="${alerts.some((x) => x.cls === "warn") ? "row-warn" : ""} ${group === "closed" ? "row-closed" : ""}">
            <td class="col-job">
              <button type="button" class="link-cell" data-open-app="${escapeHtml(a.id)}">
                <span class="cell-title">${escapeHtml(a.title)}</span>
                <span class="cell-sub">${escapeHtml(a.company)}${a.source ? ` · ${escapeHtml(a.source.replace(/^Site da empresa \((.*)\)$/, "site da empresa"))}` : ""}${a.cv_version ? ` · ${escapeHtml(a.cv_version)}` : ""}</span>
              </button>
              ${alerts.map((x) => `<span class="row-alert ${x.cls}">${icon(x.cls === "warn" ? "alert" : "clock")}${escapeHtml(x.text)}</span>`).join("")}
            </td>
            <td class="col-date">${formatDateBR(a.applied_at)}<span class="cell-sub">há ${daysSince(a.applied_at)} dias</span></td>
            <td class="col-stage">
              <select class="stage-select stage-${group}" data-stage-select="${escapeHtml(a.id)}" aria-label="Etapa de ${escapeHtml(a.title)}">
                ${STAGES.map((s) => `<option value="${s.id}" ${s.id === a.stage ? "selected" : ""}>${s.label}</option>`).join("")}
              </select>
            </td>
            <td class="col-next">${a.next_at ? `${formatDateBR(a.next_at)}${a.next_note ? `<span class="cell-sub">${escapeHtml(a.next_note)}</span>` : ""}` : '<span class="muted">—</span>'}</td>
            <td class="col-date">${formatDateBR(a.last_update_at || a.applied_at)}</td>
            <td class="col-actions">
              ${a.url && a.url !== "#" ? `<a class="btn btn-icon-only" href="${escapeHtml(a.url)}" target="_blank" rel="noopener noreferrer" title="Abrir a vaga">${icon("external")}</a>` : ""}
              <button type="button" class="btn btn-icon-only" data-open-app="${escapeHtml(a.id)}" title="Detalhes e anotações">${icon("edit")}</button>
            </td>
          </tr>`;
					})
					.join("")}
      </tbody>
    </table>`;
}

function openAppModal(id) {
	editingAppId = id;
	const a = id ? jobTracking[id] || {} : {};
	const isNew = !id;
	document.getElementById("appModalTitle").textContent = isNew
		? "Nova candidatura"
		: a.title || "Candidatura";
	document.getElementById("appModalSub").textContent = isNew
		? "Registre uma candidatura feita fora do sistema (LinkedIn, e-mail, indicação…)."
		: `${a.company || ""}${a.applied_at ? ` · inscrição em ${formatDateBR(a.applied_at)}` : ""}`;
	const set = (elId, v) => (document.getElementById(elId).value = v ?? "");
	set("appTitle", a.title);
	set("appCompany", a.company);
	set("appUrl", a.url === "#" ? "" : a.url);
	set("appAppliedAt", toDateInput(a.applied_at || nowIso()));
	set("appStage", a.stage || "applied");
	set("appSalary", a.salary);
	set("appNextAt", toDateInput(a.next_at));
	set("appNextNote", a.next_note);
	set("appContact", a.contact);
	set("appSource", a.source_label || a.source || "");
	set("appCvVersion", a.cv_version || activeCvVersionLabel || "CV 01 — Full Stack & Backend");
	set("appNotes", a.notes);
	document.getElementById("btnDeleteApp").hidden = isNew;
	document.getElementById("appFormError").hidden = true;

	const history = (a.history || []).slice().reverse();
	document.getElementById("appTimeline").innerHTML = history.length
		? `<div class="idea-label">Histórico</div><ol>${history.map((h) => `<li><span class="tl-dot stage-${STAGE_BY_ID[h.stage]?.group || "active"}"></span><strong>${escapeHtml(stageLabel(h.stage))}</strong><span class="muted"> · ${new Date(h.at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</span></li>`).join("")}</ol>`
		: "";
	document.getElementById("appModal").classList.remove("hidden");
	setTimeout(
		() => document.getElementById(isNew ? "appTitle" : "appStage").focus(),
		50,
	);
}

async function saveAppFromModal() {
	const val = (elId) => document.getElementById(elId).value.trim();
	const title = val("appTitle");
	const company = val("appCompany");
	const err = document.getElementById("appFormError");
	if (!title || !company) {
		err.textContent = "Informe a vaga e a empresa.";
		err.hidden = false;
		return;
	}
	const id = editingAppId || `manual-${Date.now()}`;
	const cur = jobTracking[id] || {};
	const stage = val("appStage") || "applied";
	const appliedAt =
		fromDateInput(val("appAppliedAt")) || cur.applied_at || nowIso();
	const history = [...(cur.history || [])];
	if (!history.length) history.push({ stage: "applied", at: appliedAt });
	if (stage !== (cur.stage || "applied") || (!cur.stage && stage !== "applied"))
		history.push({ stage, at: nowIso() });
	const url = val("appUrl");

	const entry = {
		...cur,
		title,
		company,
		url: url
			? /^https?:\/\//i.test(url)
				? url
				: `https://${url}`
			: cur.url || "",
		applied_at: appliedAt,
		stage,
		last_stage_at: stage !== cur.stage ? nowIso() : cur.last_stage_at || null,
		history,
		salary: val("appSalary"),
		next_at: fromDateInput(val("appNextAt")),
		next_note: val("appNextNote"),
		contact: val("appContact"),
		source_label: val("appSource"),
		source: cur.source || val("appSource"),
		cv_version: val("appCvVersion"),
		notes: document.getElementById("appNotes").value,
		manual: cur.manual ?? !editingAppId,
	};
	try {
		await saveTrackEntry(id, entry);
		document.getElementById("appModal").classList.add("hidden");
		notify(
			editingAppId
				? "Candidatura atualizada."
				: "Candidatura adicionada à planilha.",
			"success",
			{ timeout: 2500 },
		);
	} catch (e) {
		err.textContent = "Erro ao salvar: " + e.message;
		err.hidden = false;
	}
}

async function deleteAppFromModal() {
	const id = editingAppId;
	const cur = jobTracking[id];
	if (!id || !cur) return;
	const btn = document.getElementById("btnDeleteApp");
	// Confirmação em dois cliques (sem diálogo nativo do navegador)
	if (!btn.dataset.confirm) {
		btn.dataset.confirm = "1";
		btn.querySelector("span").textContent = "Clique de novo para excluir";
		setTimeout(() => {
			delete btn.dataset.confirm;
			btn.querySelector("span").textContent = "Excluir";
		}, 3500);
		return;
	}
	delete btn.dataset.confirm;
	btn.querySelector("span").textContent = "Excluir";
	try {
		// Mantém "salva"/"adaptei" da vaga; remove só os dados da candidatura
		const {
			applied_at,
			stage,
			history,
			last_stage_at,
			next_at,
			next_note,
			contact,
			salary,
			notes,
			source_label,
			...rest
		} = cur;
		const keep = rest.saved || rest.adapted_at;
		if (keep) await saveTrackEntry(id, rest);
		else {
			delete jobTracking[id];
			renderApplications();
			if (allJobs.length) applyJobFilters();
			await persistTrack(id, null);
		}
		document.getElementById("appModal").classList.add("hidden");
		notify("Candidatura excluída.", "success", { timeout: 2500 });
	} catch (e) {
		notify("Erro ao excluir: " + e.message, "error");
	}
}

// Planilha CSV (separador ";" e BOM UTF-8: abre corretamente no Excel em português)
function exportApplicationsCsv() {
	const rows = applicationsList().sort((a, b) =>
		String(b.applied_at).localeCompare(String(a.applied_at)),
	);
	if (!rows.length)
		return notify("Nenhuma candidatura para exportar ainda.", "info");
	const cols = [
		["Empresa", (a) => a.company],
		["Vaga", (a) => a.title],
		["Link", (a) => a.url],
		["Local", (a) => a.location],
		["Onde se candidatou", (a) => a.source_label || a.source],
		["Versão do currículo", (a) => a.cv_version || ""],
		["Data da inscrição", (a) => formatDateBR(a.applied_at)],
		["Etapa atual", (a) => stageLabel(a.stage)],
		["Em andamento", (a) => (isActiveStage(a.stage) ? "Sim" : "Não")],
		[
			"Última atualização",
			(a) => formatDateBR(a.last_update_at || a.applied_at),
		],
		["Próximo passo (data)", (a) => (a.next_at ? formatDateBR(a.next_at) : "")],
		["Próximo passo", (a) => a.next_note],
		["Contato", (a) => a.contact],
		["Pretensão / salário", (a) => a.salary],
		["Anotações", (a) => a.notes],
		[
			"Histórico",
			(a) =>
				(a.history || [])
					.map((h) => `${formatDateBR(h.at)} ${stageLabel(h.stage)}`)
					.join(" → "),
		],
	];
	const cell = (v) => {
		const s = String(v ?? "").replace(/\r?\n/g, " ");
		return /[;"]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
	};
	const csv = [
		cols.map((c) => c[0]).join(";"),
		...rows.map((a) => cols.map(([, f]) => cell(f(a))).join(";")),
	].join("\r\n");
	const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
	const link = document.createElement("a");
	link.href = URL.createObjectURL(blob);
	link.download = `candidaturas-${new Date().toISOString().slice(0, 10)}.csv`;
	link.click();
	setTimeout(() => URL.revokeObjectURL(link.href), 1000);
	notify(`Planilha exportada com ${rows.length} candidatura(s).`, "success");
}

// -----------------------------------------------------------------------------
// Eventos tech (Online Brasil/Global e Presencial/Híbrido em BH)
// -----------------------------------------------------------------------------
let allEvents = [];
let eventFilters = { search: "", mode: "all", topic: "all", window: "all" };
const SAVED_EVENTS_KEY = "saved_events";
const getSavedEvents = () => new Set(store.get(SAVED_EVENTS_KEY, []));
function toggleSavedEvent(id) {
	const saved = getSavedEvents();
	if (saved.has(id)) saved.delete(id);
	else saved.add(id);
	store.set(SAVED_EVENTS_KEY, [...saved]);
	renderEvents();
}

const EVENT_TOPIC_LABELS = {
	ia: "IA & Agentes",
	cloud: "Cloud & DevOps",
	fullstack: "Full Stack & Web",
	arquitetura: "Arquitetura & Dados",
	saude: "Saúde & HealthTech",
	edtech: "EdTech & Educação",
	comunidade: "Comunidade & Carreira",
	hackathon: "Hackathons",
};

const CUSTOM_HACKATHONS_KEY = "cs_custom_hackathons_v1";
const getCustomHackathons = () => store.get(CUSTOM_HACKATHONS_KEY, []);
const getEffectiveEventIso = (ev) =>
	ev?.event_type === "hackathon" && ev?.registration_deadline
		? ev.registration_deadline
		: ev?.start_date || ev?.registration_deadline || null;

function mergedEventsList() {
	const custom = getCustomHackathons();
	const combined = [...custom, ...allEvents];
	combined.sort((a, b) => new Date(getEffectiveEventIso(a) || 0).getTime() - new Date(getEffectiveEventIso(b) || 0).getTime());
	return combined;
}

function setupEvents() {
	const searchInput = document.getElementById("eventSearchQuery");
	const winSelect = document.getElementById("eventWindow");
	const btnRefresh = document.getElementById("btnRefreshEvents");
	const btnClear = document.getElementById("btnClearEventFilters");
	const btnToggleHk = document.getElementById("btnToggleAddHackathon");
	const btnCloseHk = document.getElementById("btnCloseAddHackathon");
	const hkCard = document.getElementById("customHackathonCard");
	const hkForm = document.getElementById("customHackathonForm");

	if (!eventFilters.kind) eventFilters.kind = "all";

	btnToggleHk?.addEventListener("click", () => hkCard?.classList.toggle("hidden"));
	btnCloseHk?.addEventListener("click", () => hkCard?.classList.add("hidden"));

	hkForm?.addEventListener("submit", (e) => {
		e.preventDefault();
		const title = document.getElementById("hkTitle")?.value.trim();
		const organizer = document.getElementById("hkOrg")?.value.trim() || "Comunidade / Organização";
		const regStart = document.getElementById("hkRegStart")?.value;
		const deadline = document.getElementById("hkDeadline")?.value;
		const startDate = document.getElementById("hkStartDate")?.value;
		const endDate = document.getElementById("hkEndDate")?.value;
		const price = document.getElementById("hkPrice")?.value.trim() || "";
		const mode = document.getElementById("hkMode")?.value || "online_br";
		const city = document.getElementById("hkCity")?.value.trim() || "Belo Horizonte";
		const url = document.getElementById("hkUrl")?.value.trim();
		const prize = document.getElementById("hkPrize")?.value.trim() || "";
		if (!title || !deadline || !url) return;

		const locationLabel =
			mode === "bh"
				? `📍 Presencial • ${city}, MG`
				: mode === "online_br"
					? "🌐 Online • Português (BR)"
					: "🌎 Online • Inglês (Global)";

		const entry = {
			id: `custom-hk-${Date.now()}`,
			event_type: "hackathon",
			isCustom: true,
			title,
			organizer,
			url,
			registration_start: regStart ? `${regStart}T00:00:00-03:00` : null,
			registration_deadline: `${deadline}T23:59:00-03:00`,
			start_date: startDate ? `${startDate}T09:00:00-03:00` : null,
			end_date: endDate ? `${endDate}T18:00:00-03:00` : null,
			mode,
			location: locationLabel,
			venue: mode === "bh" ? `${city}, MG` : "Online",
			description: prize || "Hackathon cadastrado manualmente com prazo de inscrição monitorado.",
			topics: ["hackathon"],
			tags: ["Hackathon"],
			price,
			prize,
			source: "Cadastrado por você",
		};

		const list = getCustomHackathons();
		list.unshift(entry);
		store.set(CUSTOM_HACKATHONS_KEY, list);
		hkForm.reset();
		hkCard?.classList.add("hidden");
		notify(`Hackathon "${title}" adicionado com prazo de inscrição!`, "success");
		renderEvents();
	});

	if (searchInput) {
		searchInput.addEventListener("input", () => {
			eventFilters.search = searchInput.value.trim();
			renderEvents();
		});
	}
	if (winSelect) {
		winSelect.addEventListener("change", () => {
			eventFilters.window = winSelect.value;
			renderEvents();
		});
	}
	if (btnRefresh) {
		btnRefresh.addEventListener("click", () => loadEvents(true));
	}
	if (btnClear) {
		btnClear.addEventListener("click", () => {
			eventFilters = { search: "", mode: "all", topic: "all", kind: "all", window: "all" };
			if (searchInput) searchInput.value = "";
			if (winSelect) winSelect.value = "all";
			renderEvents();
		});
	}
}

async function loadEvents(forceRefresh = false) {
	const listEl = document.getElementById("eventsList");
	const countEl = document.getElementById("eventsCount");
	const navBadge = document.getElementById("eventsNavCount");
	const updatedEl = document.getElementById("eventsLastUpdated");

	if (forceRefresh && listEl) {
		listEl.innerHTML = `<div class="empty-state small"><div class="spinner"></div><p>Coletando eventos de BH e online…</p></div>`;
	}

	try {
		const res = await fetch(`/api/events?limit=120&refresh=${forceRefresh}`);
		const ct = res.headers.get("content-type") || "";
		if (!ct.includes("application/json")) {
			throw new Error(
				"A rota /api/events ainda não está ativa no servidor atual. Se estiver rodando localmente, reinicie o servidor (Ctrl+C e npm run server); em produção, aguarde o novo deploy."
			);
		}
		const data = await res.json();
		if (!res.ok || !data.success) throw new Error(data.error || "Erro ao buscar eventos.");

		allEvents = data.events || [];
		if (navBadge) navBadge.textContent = allEvents.length ? String(allEvents.length) : "";
		if (updatedEl && data.last_updated) {
			updatedEl.textContent = `Atualizado: ${data.last_updated}`;
		}
		renderEvents();
		if (forceRefresh) notify(`${allEvents.length} eventos atualizados (BH e online).`, "success");
	} catch (err) {
		console.warn("Eventos indisponíveis:", err.message);
		if (countEl) countEl.textContent = "Não foi possível carregar eventos.";
		if (listEl) {
			listEl.innerHTML = `<div class="empty-state">${icon("calendar")}<h3>Erro ao carregar eventos</h3><p>${escapeHtml(err.message)}</p></div>`;
		}
	}
}

function formatShortDateBR(iso) {
	if (!iso) return "";
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return "";
	const curYear = new Date().getFullYear();
	const opts = { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" };
	if (d.getFullYear() !== curYear) opts.year = "numeric";
	return d.toLocaleDateString("pt-BR", opts);
}

function formatDateRangeBR(startIso, endIso) {
	const s = formatShortDateBR(startIso);
	const e = formatShortDateBR(endIso);
	if (s && e && s !== e) return `${s} a ${e}`;
	return s || e || "";
}

function parseEventPriceAndPrize(ev) {
	let rawPrice = String(ev?.price || "").trim();
	let prize = String(ev?.prize || "").trim();

	// Compatibilidade com itens antigos em cache no formato "Gratuito · 🏆 $20,000"
	if (!prize && /🏆/.test(rawPrice)) {
		const parts = rawPrice.split(/·/).map((p) => p.trim()).filter(Boolean);
		const prizePart = parts.find((p) => p.includes("🏆"));
		const feePart = parts.find((p) => !p.includes("🏆"));
		if (prizePart) prize = prizePart.replace(/🏆\s*/, "").trim();
		rawPrice = feePart || "";
	}

	let priceInfo = null;
	if (rawPrice && !/^inscri[cç][aã]o obrigat[oó]ria$/i.test(rawPrice)) {
		const isFree = /^(gratuito|gratuita|gr[aá]tis|free|entrada franca|r\$\s*0(?:[.,]00)?)$/i.test(rawPrice);
		priceInfo = {
			label: isFree ? "Inscrição: Gratuita" : `Inscrição: ${rawPrice}`,
			isFree,
		};
	}

	return { priceInfo, prize };
}

function buildEventScheduleItems(ev, isHack) {
	const items = [];
	const regStart =
		ev.registration_start ||
		(isHack && ev.source === "Devpost" && ev.start_date && ev.registration_deadline ? ev.start_date : null);
	const regEnd = ev.registration_deadline || null;

	if (regStart || regEnd) {
		let regText = "";
		if (regStart && regEnd) {
			regText = formatDateRangeBR(regStart, regEnd);
		} else if (regEnd) {
			regText = `até ${formatShortDateBR(regEnd)}`;
		} else if (regStart) {
			regText = `a partir de ${formatShortDateBR(regStart)}`;
		}
		if (regText) items.push({ kind: "reg", label: "Inscrições", value: regText });
	}

	const evStart = ev.start_date || null;
	const evEnd = ev.end_date || null;
	const isMultiDay = evStart && evEnd && formatShortDateBR(evStart) !== formatShortDateBR(evEnd);

	if (isHack || items.length > 0 || isMultiDay) {
		const evText = formatDateRangeBR(evStart, evEnd);
		if (evText) {
			items.push({ kind: "event", label: "Evento", value: evText });
		} else if (isHack) {
			items.push({ kind: "event", label: "Evento", value: "Data a confirmar" });
		}
	}

	return items;
}

function buildEventCalendarUrl(ev) {
	const isHack = ev.event_type === "hackathon";
	const effIso = getEffectiveEventIso(ev);
	const start = effIso ? new Date(effIso) : null;
	if (!start || Number.isNaN(start.getTime())) return "";
	const end =
		!isHack && ev.end_date && !Number.isNaN(new Date(ev.end_date).getTime())
			? new Date(ev.end_date)
			: new Date(start.getTime() + 2 * 3600000);
	const schedule = buildEventScheduleItems(ev, isHack).map((s) => `${s.label}: ${s.value}`);
	const { priceInfo } = parseEventPriceAndPrize(ev);
	const fmt = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
	const params = new URLSearchParams({
		action: "TEMPLATE",
		text: isHack ? `[Inscrição Hackathon] ${ev.title || "Hackathon"}` : (ev.title || "Evento Tech"),
		dates: `${fmt(start)}/${fmt(end)}`,
		details: [...schedule, priceInfo ? priceInfo.label : "", ev.description, ev.url ? `Link: ${ev.url}` : ""].filter(Boolean).join("\n\n"),
		location: ev.venue || ev.location || "Online",
	});
	return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function formatEventDateParts(iso) {
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return { mon: "—", day: "—", sub: "", soonLabel: "", isSoon: false };
	const mon = d.toLocaleDateString("pt-BR", { month: "short", timeZone: "America/Sao_Paulo" }).replace(".", "");
	const day = d.toLocaleDateString("pt-BR", { day: "2-digit", timeZone: "America/Sao_Paulo" });
	const wk = d.toLocaleDateString("pt-BR", { weekday: "short", timeZone: "America/Sao_Paulo" }).replace(".", "");
	const hm = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

	const now = new Date();
	const todayKey = now.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
	const tomorrow = new Date(now.getTime() + 86400000);
	const tomKey = tomorrow.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
	const evKey = d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

	let soonLabel = "";
	if (evKey === todayKey) soonLabel = "Hoje";
	else if (evKey === tomKey) soonLabel = "Amanhã";
	const diffDays = (d.getTime() - now.getTime()) / 86400000;
	const isSoon = diffDays <= 3 && diffDays >= -1;
	const showTime = hm !== "09:00" && hm !== "12:00" && hm !== "00:00";

	return { mon, day, sub: showTime ? `${wk} · ${hm}` : wk, soonLabel, isSoon };
}

function renderEventFacets() {
	const box = document.getElementById("eventFacets");
	if (!box) return;
	const combined = mergedEventsList();
	const saved = getSavedEvents();
	const bhCount = combined.filter((e) => e.mode === "bh").length;
	const onBrCount = combined.filter((e) => e.mode === "online_br").length;
	const onGlCount = combined.filter((e) => e.mode === "online_global").length;
	const hackCount = combined.filter((e) => e.event_type === "hackathon" || (e.topics || []).includes("hackathon")).length;
	const normalCount = combined.length - hackCount;
	const savedCount = combined.filter((e) => saved.has(e.id)).length;

	const kinds = [
		{ id: "all", label: `Todos (${combined.length})` },
		{ id: "hackathon", label: `🏆 Hackathons (${hackCount})` },
		{ id: "event", label: `Eventos & Meetups (${normalCount})` },
	];

	const modes = [
		{ id: "all", label: `Todas (${combined.length})` },
		{ id: "bh", label: `Presencial / Híbrido MG (${bhCount})` },
		{ id: "online", label: `Todos Online (${onBrCount + onGlCount})` },
		{ id: "online_br", label: `Online PT-BR (${onBrCount})` },
		{ id: "online_global", label: `Online EN Global (${onGlCount})` },
		...(savedCount ? [{ id: "saved", label: `Salvos (${savedCount})` }] : []),
	];

	const topicCounts = {};
	combined.forEach((e) => (e.topics || []).forEach((t) => (topicCounts[t] = (topicCounts[t] || 0) + 1)));
	const topics = [
		{ id: "all", label: "Todos" },
		...Object.entries(EVENT_TOPIC_LABELS)
			.filter(([k]) => topicCounts[k] > 0)
			.map(([k, label]) => ({ id: k, label: `${label} (${topicCounts[k]})` })),
	];

	const curKind = eventFilters.kind || "all";

	box.innerHTML = `
		<div class="facet-row">
			<span class="facet-label">Tipo</span>
			<div class="facet-chips" role="group" aria-label="Filtrar por tipo de evento">
				${kinds.map((k) => `<button type="button" class="chip ${curKind === k.id ? "active" : ""}" aria-pressed="${curKind === k.id}" data-ev-kind="${k.id}">${escapeHtml(k.label)}</button>`).join("")}
			</div>
		</div>
		<div class="facet-row">
			<span class="facet-label">Modalidade</span>
			<div class="facet-chips" role="group" aria-label="Filtrar eventos por modalidade">
				${modes.map((m) => `<button type="button" class="chip ${eventFilters.mode === m.id ? "active" : ""}" aria-pressed="${eventFilters.mode === m.id}" data-ev-mode="${m.id}">${escapeHtml(m.label)}</button>`).join("")}
			</div>
		</div>
		<div class="facet-row">
			<span class="facet-label">Tema</span>
			<div class="facet-chips" role="group" aria-label="Filtrar eventos por tema">
				${topics.map((t) => `<button type="button" class="chip ${eventFilters.topic === t.id ? "active" : ""}" aria-pressed="${eventFilters.topic === t.id}" data-ev-topic="${t.id}">${escapeHtml(t.label)}</button>`).join("")}
			</div>
		</div>
	`;

	box.querySelectorAll("[data-ev-kind]").forEach((btn) => {
		btn.addEventListener("click", () => {
			eventFilters.kind = btn.dataset.evKind;
			renderEvents();
		});
	});
	box.querySelectorAll("[data-ev-mode]").forEach((btn) => {
		btn.addEventListener("click", () => {
			eventFilters.mode = btn.dataset.evMode;
			renderEvents();
		});
	});
	box.querySelectorAll("[data-ev-topic]").forEach((btn) => {
		btn.addEventListener("click", () => {
			eventFilters.topic = btn.dataset.evTopic;
			renderEvents();
		});
	});
}

function renderEvents() {
	const listEl = document.getElementById("eventsList");
	const countEl = document.getElementById("eventsCount");
	const btnClear = document.getElementById("btnClearEventFilters");
	if (!listEl) return;

	renderEventFacets();
	const combined = mergedEventsList();
	const saved = getSavedEvents();
	const now = Date.now();
	const q = eventFilters.search.toLowerCase();
	const curKind = eventFilters.kind || "all";

	const filtered = combined.filter((ev) => {
		const isHack = ev.event_type === "hackathon" || (ev.topics || []).includes("hackathon");
		if (curKind === "hackathon" && !isHack) return false;
		if (curKind === "event" && isHack) return false;

		if (eventFilters.mode === "saved" && !saved.has(ev.id)) return false;
		if (eventFilters.mode === "online" && ev.mode !== "online_br" && ev.mode !== "online_global") return false;
		if (["bh", "online_br", "online_global"].includes(eventFilters.mode) && ev.mode !== eventFilters.mode) return false;
		if (eventFilters.topic !== "all" && !(ev.topics || []).includes(eventFilters.topic)) return false;

		const effIso = getEffectiveEventIso(ev);
		if (eventFilters.window === "week" && new Date(effIso).getTime() > now + 8 * 86400000) return false;
		if (eventFilters.window === "month" && new Date(effIso).getTime() > now + 32 * 86400000) return false;

		if (q) {
			const hay = `${ev.title} ${ev.organizer} ${ev.location} ${ev.venue || ""} ${ev.description || ""} ${(ev.tags || []).join(" ")} ${(ev.topics || []).map((t) => EVENT_TOPIC_LABELS[t] || t).join(" ")} ${ev.event_type || ""}`.toLowerCase();
			if (!hay.includes(q)) return false;
		}
		return true;
	});

	const hasActiveFilter =
		eventFilters.search || eventFilters.mode !== "all" || eventFilters.topic !== "all" || curKind !== "all" || eventFilters.window !== "all";
	if (btnClear) btnClear.classList.toggle("hidden", !hasActiveFilter);
	if (countEl) {
		countEl.textContent = `${filtered.length} ${filtered.length === 1 ? "item encontrado" : "itens encontrados"}`;
	}

	if (!filtered.length) {
		listEl.innerHTML = `<div class="empty-state">${icon("calendar")}<h3>Nenhum evento ou hackathon com esses filtros</h3><p>Limpe os filtros, clique em “Atualizar” ou cadastre um hackathon manualmente em “+ Hackathon”.</p></div>`;
		return;
	}

	listEl.innerHTML = "";
	filtered.forEach((ev) => {
		const isHack = ev.event_type === "hackathon" || (ev.topics || []).includes("hackathon");
		const effIso = getEffectiveEventIso(ev);
		const dt = formatEventDateParts(effIso);
		const isSaved = saved.has(ev.id);
		const modeClass = ev.mode === "bh" ? "mode-bh" : ev.mode === "online_br" ? "mode-online-br" : "mode-online-global";
		const calUrl = buildEventCalendarUrl(ev);

		const deadlineShort = formatShortDateBR(effIso);
		const scheduleItems = buildEventScheduleItems(ev, isHack);
		const { priceInfo, prize } = parseEventPriceAndPrize(ev);
		const matchesProfileInterest = Boolean(
			careerProfile?.interests?.length &&
				(ev.topics || []).some((t) => careerProfile.interests.includes(t)),
		);

		const card = document.createElement("article");
		card.className = `event-card ${ev.mode === "bh" ? "event-bh" : ""} ${isHack ? "event-hackathon" : ""}`;
		card.innerHTML = `
			<div class="event-date-box ${dt.isSoon ? "soon" : ""} ${isHack ? "hackathon-date" : ""}">
				${isHack ? `<span class="event-date-kicker">INSCRIÇÃO</span>` : ""}
				<span class="event-date-mon">${escapeHtml(dt.mon)}</span>
				<span class="event-date-day">${escapeHtml(dt.day)}</span>
				<span class="event-date-sub">${escapeHtml(isHack ? `até ${deadlineShort}` : dt.sub)}</span>
			</div>
			<div class="event-body">
				<div class="event-head">
					<div>
						<h3 class="event-title">${escapeHtml(ev.title)}</h3>
						<div class="event-org">${escapeHtml(ev.organizer)}${ev.venue && ev.mode === "bh" ? ` · ${escapeHtml(ev.venue)}` : ""}</div>
					</div>
				</div>
				${scheduleItems.length ? `<div class="event-schedule">${scheduleItems.map((item) => `<span class="event-schedule-item ${item.kind === "reg" ? "is-reg" : "is-event"}"><strong>${escapeHtml(item.label)}:</strong> ${escapeHtml(item.value)}</span>`).join("")}</div>` : ""}
				<div class="event-badges">
					${matchesProfileInterest ? `<span class="event-pill profile-match">✨ Para seu perfil</span>` : ""}
					${isHack ? `<span class="event-pill hackathon-tag">🏆 Hackathon</span>` : ""}
					${dt.soonLabel ? `<span class="event-pill soon-tag">${escapeHtml(isHack ? `Inscrição: ${dt.soonLabel}` : dt.soonLabel)}</span>` : ""}
					<span class="event-pill ${modeClass}">${escapeHtml(ev.location)}</span>
					${priceInfo ? `<span class="event-pill ${priceInfo.isFree ? "free" : "paid"}">${priceInfo.isFree ? "" : "🎟️ "}${escapeHtml(priceInfo.label)}</span>` : ""}
					${prize ? `<span class="event-pill prize-tag">🏆 Premiação: ${escapeHtml(prize)}</span>` : ""}
					${(ev.topics || []).filter((t) => !(isHack && t === "hackathon")).slice(0, 3).map((t) => `<span class="event-pill">${escapeHtml(EVENT_TOPIC_LABELS[t] || t)}</span>`).join("")}
				</div>
				${ev.description ? `<p class="event-desc">${escapeHtml(ev.description)}</p>` : ""}
				<div class="event-foot">
					<span class="event-source">Fonte: ${escapeHtml(ev.source)}</span>
					<div class="event-actions">
						${ev.isCustom ? `<button type="button" class="btn btn-danger-ghost btn-sm" data-del-custom-hk="${escapeHtml(ev.id)}" title="Remover hackathon cadastrado">Excluir</button>` : ""}
						<button type="button" class="btn btn-secondary btn-sm toggle ${isSaved ? "on" : ""}" aria-pressed="${isSaved}" data-save-ev="${escapeHtml(ev.id)}" title="${isSaved ? "Remover dos salvos" : "Salvar"}">
							${icon("bookmark")}<span>${isSaved ? "Salvo" : "Salvar"}</span>
						</button>
						${calUrl ? `<a href="${escapeHtml(safeHttpUrl(calUrl))}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm" title="${isHack ? "Lembrar prazo de inscrição no Google Agenda" : "Adicionar ao Google Agenda"}">${icon("calendar")}<span>${isHack ? "Lembrar inscrição" : "Agenda"}</span></a>` : ""}
						<a href="${escapeHtml(safeHttpUrl(ev.url))}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
							<span>${isHack ? "Inscrever-se" : "Abrir evento"}</span>${icon("external")}
						</a>
					</div>
				</div>
			</div>
		`;

		card.querySelector("[data-save-ev]")?.addEventListener("click", () => toggleSavedEvent(ev.id));
		card.querySelector("[data-del-custom-hk]")?.addEventListener("click", () => {
			const next = getCustomHackathons().filter((h) => h.id !== ev.id);
			store.set(CUSTOM_HACKATHONS_KEY, next);
			renderEvents();
		});
		listEl.appendChild(card);
	});
}

// -----------------------------------------------------------------------------
// Artigos técnicos (curadoria diária 2027 — PT-BR e EN)
// -----------------------------------------------------------------------------
let allArticles = [];
let articleFilters = { search: "", view: "all", topic: "all", sort: "recent" };
const SAVED_ARTICLES_KEY = "saved_articles";
const READ_ARTICLES_KEY = "read_articles";
const getSavedArticles = () => new Set(store.get(SAVED_ARTICLES_KEY, []));
const getReadArticles = () => new Set(store.get(READ_ARTICLES_KEY, []));

function toggleSavedArticle(id) {
	const set = getSavedArticles();
	if (set.has(id)) set.delete(id);
	else set.add(id);
	store.set(SAVED_ARTICLES_KEY, [...set]);
	renderArticles();
}

function toggleReadArticle(id, forceRead = null) {
	const set = getReadArticles();
	const next = forceRead === null ? !set.has(id) : Boolean(forceRead);
	if (next) set.add(id);
	else set.delete(id);
	store.set(READ_ARTICLES_KEY, [...set]);
	renderArticles();
}

const ARTICLE_TOPIC_LABELS = {
	ia: "IA, LLMs & Agentes",
	arquitetura: "Arquitetura & System Design",
	cloud: "Cloud, DevOps & SRE",
	fullstack: "Full Stack & Web",
	qualidade: "Qualidade & Segurança",
	carreira: "Carreira & Global",
};

function setupArticles() {
	const searchInput = document.getElementById("articleSearchQuery");
	const sortSelect = document.getElementById("articleSort");
	const btnRefresh = document.getElementById("btnRefreshArticles");
	const btnClear = document.getElementById("btnClearArticleFilters");

	if (searchInput) {
		searchInput.addEventListener("input", () => {
			articleFilters.search = searchInput.value.trim();
			renderArticles();
		});
	}
	if (sortSelect) {
		sortSelect.addEventListener("change", () => {
			articleFilters.sort = sortSelect.value;
			renderArticles();
		});
	}
	if (btnRefresh) {
		btnRefresh.addEventListener("click", () => loadArticles(true));
	}
	if (btnClear) {
		btnClear.addEventListener("click", () => {
			articleFilters = { search: "", view: "all", topic: "all", sort: "recent" };
			if (searchInput) searchInput.value = "";
			if (sortSelect) sortSelect.value = "recent";
			renderArticles();
		});
	}
}

async function loadArticles(forceRefresh = false) {
	const listEl = document.getElementById("articlesList");
	const countEl = document.getElementById("articlesCount");
	const navBadge = document.getElementById("articlesNavCount");
	const updatedEl = document.getElementById("articlesLastUpdated");

	if (forceRefresh && listEl) {
		listEl.innerHTML = `<div class="empty-state small"><div class="spinner"></div><p>Buscando artigos técnicos atualizados…</p></div>`;
	}

	try {
		const res = await fetch(`/api/articles?limit=80&refresh=${forceRefresh}`);
		const ct = res.headers.get("content-type") || "";
		if (!ct.includes("application/json")) {
			throw new Error(
				"A rota /api/articles ainda não está ativa no servidor atual. Se estiver rodando localmente, reinicie o servidor (Ctrl+C e npm run server); em produção, aguarde o novo deploy."
			);
		}
		const data = await res.json();
		if (!res.ok || !data.success) throw new Error(data.error || "Erro ao buscar artigos.");

		allArticles = data.articles || [];
		if (navBadge) navBadge.textContent = allArticles.length ? String(allArticles.length) : "";
		if (updatedEl && data.last_updated) {
			updatedEl.textContent = `Atualizado: ${data.last_updated}`;
		}
		renderArticles();
		if (forceRefresh) notify(`${allArticles.length} artigos técnicos atualizados.`, "success");
	} catch (err) {
		console.warn("Artigos indisponíveis:", err.message);
		if (countEl) countEl.textContent = "Não foi possível carregar artigos.";
		if (listEl) {
			listEl.innerHTML = `<div class="empty-state">${icon("book")}<h3>Erro ao carregar artigos</h3><p>${escapeHtml(err.message)}</p></div>`;
		}
	}
}

function formatRelativeArticleDate(iso) {
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return "";
	const diffDays = Math.floor((Date.now() - d.getTime()) / 86400000);
	if (diffDays <= 0) return "Hoje";
	if (diffDays === 1) return "Ontem";
	if (diffDays < 7) return `Há ${diffDays} dias`;
	return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

function renderArticleFacets() {
	const box = document.getElementById("articleFacets");
	if (!box) return;
	const saved = getSavedArticles();
	const read = getReadArticles();

	const ptCount = allArticles.filter((a) => a.lang === "pt").length;
	const enCount = allArticles.filter((a) => a.lang === "en").length;
	const savedCount = allArticles.filter((a) => saved.has(a.id)).length;
	const readCount = allArticles.filter((a) => read.has(a.id)).length;

	const views = [
		{ id: "all", label: `Todos (${allArticles.length})` },
		{ id: "pt", label: `Português (${ptCount})` },
		{ id: "en", label: `Inglês · prática técnica (${enCount})` },
		...(savedCount ? [{ id: "saved", label: `Salvos para ler (${savedCount})` }] : []),
		...(readCount ? [{ id: "unread", label: `Não lidos (${allArticles.length - readCount})` }] : []),
	];

	const topicCounts = {};
	allArticles.forEach((a) => (a.topics || []).forEach((t) => (topicCounts[t] = (topicCounts[t] || 0) + 1)));
	const topics = [
		{ id: "all", label: "Todos" },
		...Object.entries(ARTICLE_TOPIC_LABELS)
			.filter(([k]) => topicCounts[k] > 0)
			.map(([k, label]) => ({ id: k, label: `${label} (${topicCounts[k]})` })),
	];

	box.innerHTML = `
		<div class="facet-row">
			<span class="facet-label">Idioma / Lista</span>
			<div class="facet-chips" role="group" aria-label="Filtrar artigos por idioma ou lista">
				${views.map((v) => `<button type="button" class="chip ${articleFilters.view === v.id ? "active" : ""}" aria-pressed="${articleFilters.view === v.id}" data-art-view="${v.id}">${escapeHtml(v.label)}</button>`).join("")}
			</div>
		</div>
		<div class="facet-row">
			<span class="facet-label">Pilar 2027</span>
			<div class="facet-chips" role="group" aria-label="Filtrar artigos por pilar técnico">
				${topics.map((t) => `<button type="button" class="chip ${articleFilters.topic === t.id ? "active" : ""}" aria-pressed="${articleFilters.topic === t.id}" data-art-topic="${t.id}">${escapeHtml(t.label)}</button>`).join("")}
			</div>
		</div>
	`;

	box.querySelectorAll("[data-art-view]").forEach((btn) => {
		btn.addEventListener("click", () => {
			articleFilters.view = btn.dataset.artView;
			renderArticles();
		});
	});
	box.querySelectorAll("[data-art-topic]").forEach((btn) => {
		btn.addEventListener("click", () => {
			articleFilters.topic = btn.dataset.artTopic;
			renderArticles();
		});
	});
}

function renderArticles() {
	const listEl = document.getElementById("articlesList");
	const countEl = document.getElementById("articlesCount");
	const btnClear = document.getElementById("btnClearArticleFilters");
	if (!listEl) return;

	renderArticleFacets();
	const saved = getSavedArticles();
	const read = getReadArticles();
	const q = articleFilters.search.toLowerCase();

	let filtered = allArticles.filter((a) => {
		if (articleFilters.view === "pt" && a.lang !== "pt") return false;
		if (articleFilters.view === "en" && a.lang !== "en") return false;
		if (articleFilters.view === "saved" && !saved.has(a.id)) return false;
		if (articleFilters.view === "unread" && read.has(a.id)) return false;
		if (articleFilters.topic !== "all" && !(a.topics || []).includes(articleFilters.topic)) return false;

		if (q) {
			const hay = `${a.title} ${a.author || ""} ${a.source} ${a.description || ""} ${(a.tags || []).join(" ")} ${(a.topics || []).map((t) => ARTICLE_TOPIC_LABELS[t] || t).join(" ")}`.toLowerCase();
			if (!hay.includes(q)) return false;
		}
		return true;
	});

	if (articleFilters.sort === "relevance") {
		filtered = [...filtered].sort((a, b) => (b.relevance || 0) - (a.relevance || 0) || new Date(b.published_at) - new Date(a.published_at));
	} else {
		filtered = [...filtered].sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime());
	}

	const hasActiveFilter = articleFilters.search || articleFilters.view !== "all" || articleFilters.topic !== "all";
	if (btnClear) btnClear.classList.toggle("hidden", !hasActiveFilter);
	if (countEl) {
		countEl.textContent = `${filtered.length} ${filtered.length === 1 ? "artigo encontrado" : "artigos encontrados"}`;
	}

	if (!filtered.length) {
		listEl.innerHTML = `<div class="empty-state">${icon("book")}<h3>Nenhum artigo com esses filtros</h3><p>Limpe os filtros ou clique em “Atualizar” para buscar novos conteúdos.</p></div>`;
		return;
	}

	listEl.innerHTML = "";
	filtered.forEach((a) => {
		const isSaved = saved.has(a.id);
		const isRead = read.has(a.id);
		const relDate = formatRelativeArticleDate(a.published_at);

		const card = document.createElement("article");
		card.className = `article-card ${isRead ? "is-read" : ""}`;
		card.innerHTML = `
			<div class="article-top">
				<div class="article-meta">
					<span class="article-lang ${a.lang === "pt" ? "lang-pt" : "lang-en"}">${a.lang === "pt" ? "PT" : "EN"}</span>
					<span class="article-source-badge">${escapeHtml(a.source)}</span>
					${a.author && a.author !== a.source ? `<span>· ${escapeHtml(a.author)}</span>` : ""}
					${relDate ? `<span>· ${escapeHtml(relDate)}</span>` : ""}
					${a.reading_time ? `<span>· ${a.reading_time} min de leitura</span>` : ""}
				</div>
				<div class="event-badges">
					${(a.topics || []).slice(0, 3).map((t) => `<span class="event-pill">${escapeHtml(ARTICLE_TOPIC_LABELS[t] || t)}</span>`).join("")}
				</div>
			</div>
			<h3 class="article-title">
				<a href="${escapeHtml(safeHttpUrl(a.url))}" target="_blank" rel="noopener noreferrer" data-open-art="${escapeHtml(a.id)}">${escapeHtml(a.title)}</a>
			</h3>
			${a.description ? `<p class="article-desc">${escapeHtml(a.description)}</p>` : ""}
			<div class="article-foot">
				<span class="event-source">${isRead ? "✓ Marcado como lido" : "Leitura recomendada"}</span>
				<div class="article-actions">
					<button type="button" class="btn btn-secondary btn-sm toggle ${isRead ? "on" : ""}" aria-pressed="${isRead}" data-read-art="${escapeHtml(a.id)}" title="${isRead ? "Marcar como não lido" : "Marcar como lido"}">
						${icon("check")}<span>${isRead ? "Lido" : "Marcar lido"}</span>
					</button>
					<button type="button" class="btn btn-secondary btn-sm toggle ${isSaved ? "on" : ""}" aria-pressed="${isSaved}" data-save-art="${escapeHtml(a.id)}" title="${isSaved ? "Remover da lista" : "Salvar para ler depois"}">
						${icon("bookmark")}<span>${isSaved ? "Salvo" : "Salvar"}</span>
					</button>
					<a href="${escapeHtml(safeHttpUrl(a.url))}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm" data-open-art="${escapeHtml(a.id)}">
						<span>Ler artigo</span>${icon("external")}
					</a>
				</div>
			</div>
		`;

		card.querySelector("[data-save-art]")?.addEventListener("click", () => toggleSavedArticle(a.id));
		card.querySelector("[data-read-art]")?.addEventListener("click", () => toggleReadArticle(a.id));
		card.querySelectorAll("[data-open-art]").forEach((el) => {
			el.addEventListener("click", () => toggleReadArticle(a.id, true));
		});
		listEl.appendChild(card);
	});
}

// Exposição limpa de estado e utilitários para os módulos de Career Intelligence
window.careerStudio = {
	getResume: () => currentResume,
	getJobs: () => (typeof allJobs !== "undefined" ? allJobs : []),
	getApplications: () => applicationsList(),
	getJobTracking: () => jobTracking,
	getProjectIdeas: () => (typeof cachedIdeas !== "undefined" && Array.isArray(cachedIdeas?.ideas) ? cachedIdeas.ideas : []),
	getApiKey: () => customApiKeyInput?.value?.trim() || "",
	switchTab,
	notify,
	openAppModal: (id) => typeof openAppModal === "function" && openAppModal(id),
};
