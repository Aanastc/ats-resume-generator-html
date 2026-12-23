// =============================================================================
// Freelas & Renda Extra — oportunidades acessíveis independente da formação
// =============================================================================
(() => {
	const SAVED_KEY = "cs_freelas_saved_v1";
	const REG_KEY = "cs_freelas_registered_v1";
	const MY_KEY = "cs_freelas_custom_v1";

	const CATEGORIES = {
		all: "Todas",
		iniciante: "Zero experiência / Tarefas rápidas",
		conteudo: "Conteúdo, Social Media & Atendimento",
		design: "Design, Vídeo & Slides",
		idiomas: "Tradução & Legendagem",
		digital: "Tech, Planilhas & No-Code",
	};

	const CATALOG = [
		{
			id: "fr-outlier",
			title: "Avaliação e Treinamento de IA (Português)",
			platform: "Outlier / Remotasks",
			category: "iniciante",
			lang: "pt",
			level: "Sem experiência prévia",
			pay: "US$ 12–30/hora (em dólar)",
			currency: "USD",
			url: "https://outlier.ai/",
			desc: "Avalie respostas de modelos de IA, corrija textos em português, classifique qualidade e escreva prompts. Horário 100% flexível.",
			tip: "Capriche na prova inicial de português e leitura atenta das diretrizes — quem passa bem recebe projetos contínuos.",
		},
		{
			id: "fr-telus",
			title: "Avaliador de Mídia, Busca e Anúncios Online",
			platform: "TELUS Digital AI",
			category: "iniciante",
			lang: "pt",
			level: "Sem diploma exigido",
			pay: "US$ 8–18/hora",
			currency: "USD",
			url: "https://www.telusdigital.com/careers/ai-community",
			desc: "Avalie relevância de resultados de busca, mapas e anúncios para o mercado brasileiro trabalhando de casa no seu ritmo.",
			tip: "Filtre por 'Brazil' ou 'Portuguese' na página de oportunidades e leia o guia oficial antes do teste.",
		},
		{
			id: "fr-appen",
			title: "Microtarefas de Dados, Áudio e Pesquisa",
			platform: "CrowdGen (Appen)",
			category: "iniciante",
			lang: "pt",
			level: "Iniciante",
			pay: "US$ 6–15/hora",
			currency: "USD",
			url: "https://crowdgen.com/",
			desc: "Projetos de transcrição de áudio, gravação de frases em português, rotulagem de imagens e avaliação de conteúdo.",
			tip: "Cadastre-se em vários projetos ao mesmo tempo — alguns levam dias para aprovar, mas depois ficam recorrentes.",
		},
		{
			id: "fr-usertesting",
			title: "Testar Sites e Aplicativos (dando feedback em voz alta)",
			platform: "UserTesting",
			category: "iniciante",
			lang: "en",
			level: "Sem experiência prévia",
			pay: "US$ 10 por teste (15–20 min)",
			currency: "USD",
			url: "https://www.usertesting.com/get-paid-to-test",
			desc: "Navegue em sites ou apps novos falando em voz alta o que achou fácil ou confuso. Paga via PayPal em 7 dias.",
			tip: "Use um microfone limpo em local silencioso no teste de qualificação e explique seu raciocínio em detalhes.",
		},
		{
			id: "fr-utest",
			title: "Testador de Bugs em Apps e Sites (QA Freelance)",
			platform: "uTest (Applause)",
			category: "iniciante",
			lang: "en",
			level: "Iniciante (com trilha grátis)",
			pay: "US$ 10–50 por bug / ciclo",
			currency: "USD",
			url: "https://www.utest.com/",
			desc: "Encontre bugs reais em aplicativos de grandes empresas usando seu celular ou computador. Tem academia gratuita para iniciantes.",
			tip: "Conclua os cursos gratuitos da uTest Academy para subir de ranking e receber convites pagos toda semana.",
		},
		{
			id: "fr-99freelas",
			title: "Freelas Gerais no Brasil (Redação, Design, Planilhas, Sites)",
			platform: "99Freelas",
			category: "conteudo",
			lang: "pt",
			level: "Qualquer nível",
			pay: "R$ 100–2.500 por projeto",
			currency: "BRL",
			url: "https://www.99freelas.com.br/projects",
			desc: "Maior marketplace brasileiro de freelancers: posts de Instagram, revisão de textos, planilhas Excel, Canva, atendimento e sites.",
			tip: "Nos 3 primeiros projetos, envie propostas curtas mostrando 1 exemplo pronto e foco no prazo para conquistar avaliações 5 estrelas.",
		},
		{
			id: "fr-workana",
			title: "Projetos Remotos na América Latina (PT/ES)",
			platform: "Workana",
			category: "conteudo",
			lang: "pt",
			level: "Qualquer nível",
			pay: "R$ 150–4.000 por projeto",
			currency: "BRL",
			url: "https://www.workana.com/jobs",
			desc: "Demanda diária por assistente virtual, suporte ao cliente, redação, edição de vídeos curtos, tráfego pago e desenvolvimento.",
			tip: "Preencha 100% do perfil e responda projetos publicados nas últimas 2 horas para aparecer no topo.",
		},
		{
			id: "fr-getninjas",
			title: "Serviços Locais e Online (Aulas, Design, Assistência, Tech)",
			platform: "GetNinjas",
			category: "conteudo",
			lang: "pt",
			level: "Qualquer nível",
			pay: "R$ 80–1.500 por serviço",
			currency: "BRL",
			url: "https://www.getninjas.com.br/",
			desc: "Conecte-se direto com clientes buscando aulas particulares, edição de vídeo, formatação de trabalhos, design, social media e suporte.",
			tip: "Defina pacotes claros com preço fechado para converter clientes mais rápido pelo WhatsApp.",
		},
		{
			id: "fr-fiverr",
			title: "Venda Micro-Serviços Prontos para o Mundo Todo",
			platform: "Fiverr",
			category: "design",
			lang: "en",
			level: "Qualquer nível",
			pay: "US$ 15–300 por pacote",
			currency: "USD",
			url: "https://www.fiverr.com/start_selling",
			desc: "Crie anúncios (Gigs) de serviços fechados: templates Canva, edição de Reels/TikTok, thumbnails YouTube, slides, legendas ou sites.",
			tip: "Comece oferecendo serviços bem específicos (ex.: 'Edição de 5 Reels com legenda dinâmica') em vez de algo genérico.",
		},
		{
			id: "fr-upwork",
			title: "Contratos Freelance Internacionais (Admin, Design, Dados, Tech)",
			platform: "Upwork",
			category: "digital",
			lang: "en",
			level: "Qualquer nível",
			pay: "US$ 12–60/hora",
			currency: "USD",
			url: "https://www.upwork.com/nx/find-work/",
			desc: "Plataforma global com vagas avulsas e recorrentes de assistente virtual, planilhas, automação no-code, design, tradução e dev.",
			tip: "Personalize as 2 primeiras linhas da proposta citando o problema exato do cliente — ninguém lê texto copiado.",
		},
		{
			id: "fr-vintepila",
			title: "Micro-Freelas Rápidos em Real (a partir de R$ 20)",
			platform: "VintePila",
			category: "design",
			lang: "pt",
			level: "Iniciante",
			pay: "R$ 20–300 por entrega",
			currency: "BRL",
			url: "https://www.vintepila.com.br/",
			desc: "Ideal para começar rápido sem portfólio grande: artes no Canva, revisão de texto, remoção de fundo, currículos, locução e banners.",
			tip: "Use os primeiros pedidos rápidos para montar portfólio real e depois cobrar extras por entrega expressa.",
		},
		{
			id: "fr-rockcontent",
			title: "Redação, Revisão e Conteúdo para Blogs",
			platform: "Rock Content / Meu Redator",
			category: "conteudo",
			lang: "pt",
			level: "Iniciante (com certificação grátis)",
			pay: "R$ 40–250 por artigo",
			currency: "BRL",
			url: "https://comunidade.rockcontent.com/",
			desc: "Escreva artigos otimizados para Google, posts e materiais educativos para empresas de diversos segmentos.",
			tip: "Faça o curso gratuito de Produção de Conteúdo para Web antes de enviar o texto de avaliação.",
		},
		{
			id: "fr-gengo",
			title: "Tradução de Textos Curtos (EN ↔ PT)",
			platform: "Gengo / OneForma",
			category: "idiomas",
			lang: "en",
			level: "Qualquer formação (teste de idioma)",
			pay: "US$ 0.03–0.08 por palavra",
			currency: "USD",
			url: "https://gengo.com/translators/",
			desc: "Traduza descrições de produtos, e-mails, jogos e páginas web sob demanda, escolhendo os jobs que quiser.",
			tip: "Atenção extrema à naturalidade em português (evite tradução literal) no teste de entrada.",
		},
		{
			id: "fr-rev-transcricao",
			title: "Transcrição de Áudio e Legendagem de Vídeos",
			platform: "GoTranscript / Amara / Freelancer",
			category: "idiomas",
			lang: "pt",
			level: "Iniciante",
			pay: "US$ 0.50–1.50 por min de áudio",
			currency: "USD",
			url: "https://gotranscript.com/transcription-jobs",
			desc: "Transforme áudios, podcasts e entrevistas em texto ou crie legendas sincronizadas para criadores e empresas.",
			tip: "Use atalhos de teclado e fone de ouvido para dobrar sua velocidade por hora trabalhada.",
		},
		{
			id: "fr-canva-social",
			title: "Pacotes de Artes, Slides e Social Media (Direto para Negócios Locais)",
			platform: "Prospecção Direta (Instagram / Google Maps)",
			category: "design",
			lang: "pt",
			level: "Iniciante",
			pay: "R$ 400–1.800/mês por cliente",
			currency: "BRL",
			url: "https://www.canva.com/",
			desc: "Clínicas, restaurantes, salões e lojas locais precisam de cardápios, carrosséis, apresentações e perfil organizado toda semana.",
			tip: "Leve 2 artes prontas de amostra feitas no Canva ao abordar um comércio local — a taxa de fechamento sobe muito.",
		},
		{
			id: "fr-nocode-planilhas",
			title: "Planilhas Inteligentes, Dashboards e Automações No-Code",
			platform: "Workana / Upwork / 99Freelas",
			category: "digital",
			lang: "pt",
			level: "Intermediário (sem diploma)",
			pay: "R$ 250–2.000 por entrega",
			currency: "BRL",
			url: "https://www.99freelas.com.br/projects?q=planilha+excel+automacao",
			desc: "Pequenas empresas pagam muito bem por controle financeiro em Excel/Google Sheets, formulários integrados, Notion e automações.",
			tip: "Crie 2 modelos prontos (controle de caixa e agenda de clientes) para mostrar em vídeo curto de 1 minuto.",
		},
		{
			id: "fr-landing-pages",
			title: "Landing Pages, Sites WordPress / Framer e Ajustes Web",
			platform: "Contra / Workana / Fiverr",
			category: "digital",
			lang: "pt",
			level: "Qualquer formação",
			pay: "R$ 500–3.500 por site",
			currency: "BRL",
			url: "https://contra.com/",
			desc: "Crie páginas de captura, sites institucionais ou ajustes de layout usando HTML/CSS, WordPress, Webflow ou Framer.",
			tip: "A Contra não cobra taxa do freelancer em projetos — ótima para portfólio visual e clientes internacionais.",
		},
		{
			id: "fr-assistente-virtual",
			title: "Assistente Virtual & Suporte Remoto (Agenda, E-mails, WhatsApp)",
			platform: "Freela / Trampos / LinkedIn",
			category: "conteudo",
			lang: "pt",
			level: "Iniciante",
			pay: "R$ 800–2.500/mês (meio período)",
			currency: "BRL",
			url: "https://trampos.co/oportunidades?tr=freelancer",
			desc: "Organize agenda, atendimento ao cliente, emissão de notas, planilhas e rotina administrativa para autônomos e infoprodutores.",
			tip: "Ofereça pacotes de horas semanais (ex.: 10h/semana) com comunicação organizada via WhatsApp e Google Calendar.",
		},
	];

	const state = {
		search: "",
		category: "all",
		lang: "all",
		view: "all",
	};

	const readStore = (key, fallback) => {
		try {
			const raw = localStorage.getItem(key);
			return raw ? JSON.parse(raw) : fallback;
		} catch {
			return fallback;
		}
	};
	const writeStore = (key, value) => {
		try {
			localStorage.setItem(key, JSON.stringify(value));
		} catch {
			/* ignore */
		}
	};

	const getSaved = () => new Set(readStore(SAVED_KEY, []));
	const getRegistered = () => new Set(readStore(REG_KEY, []));
	const getMyFreelas = () => readStore(MY_KEY, []);

	const esc = (s) =>
		String(s ?? "")
			.replace(/&/g, "&amp;")
			.replace(/</g, "&lt;")
			.replace(/>/g, "&gt;")
			.replace(/"/g, "&quot;");

	const STATUS_LABELS = {
		proposta: "Proposta enviada",
		andamento: "Em andamento",
		entregue: "Entregue",
		pago: "Pago",
	};

	function renderStats() {
		const bar = document.getElementById("freelaStatsBar");
		if (!bar) return;
		const saved = getSaved();
		const reg = getRegistered();
		const mine = getMyFreelas();
		const active = mine.filter((f) => f.status === "andamento" || f.status === "entregue").length;
		const paid = mine.filter((f) => f.status === "pago").length;
		bar.innerHTML = `
			<div class="freela-stat-card"><span>Oportunidades no guia</span><strong>${CATALOG.length}</strong></div>
			<div class="freela-stat-card"><span>Plataformas cadastradas</span><strong>${reg.size}</strong></div>
			<div class="freela-stat-card"><span>Freelas em andamento</span><strong>${active}</strong></div>
			<div class="freela-stat-card"><span>Freelas concluídos / salvos</span><strong>${paid} pagos · ${saved.size} salvos</strong></div>
		`;
		const navBadge = document.getElementById("freelasNavCount");
		if (navBadge) navBadge.textContent = String(CATALOG.length);
	}

	function renderMyFreelas() {
		const section = document.getElementById("myFreelasSection");
		const listEl = document.getElementById("myFreelasList");
		if (!section || !listEl) return;
		const items = getMyFreelas();
		section.classList.toggle("hidden", items.length === 0);
		if (!items.length) return;

		listEl.innerHTML = items
			.map(
				(f) => `
			<div class="freela-my-row">
				<div>
					<strong>${esc(f.title)}</strong>
					<div class="muted" style="font-size:12.5px">
						${esc(f.client || "Cliente direto")}${f.value ? ` · <strong>${esc(f.value)}</strong>` : ""}${f.due ? ` · Prazo: ${esc(f.due)}` : ""}
					</div>
				</div>
				<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
					<select data-my-freela-status="${esc(f.id)}" aria-label="Status do freela" style="width:auto;padding:5px 8px;font-size:12.5px">
						${Object.entries(STATUS_LABELS)
							.map(([k, lbl]) => `<option value="${k}" ${f.status === k ? "selected" : ""}>${esc(lbl)}</option>`)
							.join("")}
					</select>
					${f.link && /^https?:\/\//i.test(f.link) ? `<a class="btn btn-secondary btn-sm" href="${esc(f.link)}" target="_blank" rel="noopener noreferrer">Abrir</a>` : ""}
					<button type="button" class="btn btn-danger-ghost btn-sm" data-del-my-freela="${esc(f.id)}">Excluir</button>
				</div>
			</div>`,
			)
			.join("");

		listEl.querySelectorAll("[data-my-freela-status]").forEach((sel) => {
			sel.addEventListener("change", () => {
				const next = getMyFreelas().map((it) =>
					it.id === sel.dataset.myFreelaStatus ? { ...it, status: sel.value } : it,
				);
				writeStore(MY_KEY, next);
				renderStats();
			});
		});
		listEl.querySelectorAll("[data-del-my-freela]").forEach((btn) => {
			btn.addEventListener("click", () => {
				const next = getMyFreelas().filter((it) => it.id !== btn.dataset.delMyFreela);
				writeStore(MY_KEY, next);
				renderMyFreelas();
				renderStats();
			});
		});
	}

	function renderFacets() {
		const box = document.getElementById("freelaFacets");
		if (!box) return;
		const saved = getSaved();
		const reg = getRegistered();

		const counts = {};
		CATALOG.forEach((it) => (counts[it.category] = (counts[it.category] || 0) + 1));

		const views = [
			{ id: "all", label: `Todos (${CATALOG.length})` },
			{ id: "saved", label: `Salvos (${saved.size})` },
			{ id: "registered", label: `Já me cadastrei (${reg.size})` },
		];

		box.innerHTML = `
			<div class="facet-row">
				<span class="facet-label">Área</span>
				<div class="facet-chips" role="group" aria-label="Filtrar freelas por área">
					${Object.entries(CATEGORIES)
						.map(([id, label]) => {
							const suffix = id === "all" ? ` (${CATALOG.length})` : ` (${counts[id] || 0})`;
							return `<button type="button" class="chip ${state.category === id ? "active" : ""}" aria-pressed="${state.category === id}" data-fr-cat="${id}">${esc(label + suffix)}</button>`;
						})
						.join("")}
				</div>
			</div>
			<div class="facet-row">
				<span class="facet-label">Filtro</span>
				<div class="facet-chips" role="group" aria-label="Filtrar freelas salvos ou cadastrados">
					${views
						.map(
							(v) => `<button type="button" class="chip ${state.view === v.id ? "active" : ""}" aria-pressed="${state.view === v.id}" data-fr-view="${v.id}">${esc(v.label)}</button>`,
						)
						.join("")}
				</div>
			</div>
		`;

		box.querySelectorAll("[data-fr-cat]").forEach((btn) => {
			btn.addEventListener("click", () => {
				state.category = btn.dataset.frCat;
				renderCatalog();
			});
		});
		box.querySelectorAll("[data-fr-view]").forEach((btn) => {
			btn.addEventListener("click", () => {
				state.view = btn.dataset.frView;
				renderCatalog();
			});
		});
	}

	function renderCatalog() {
		const listEl = document.getElementById("freelasList");
		const countEl = document.getElementById("freelasCount");
		const clearBtn = document.getElementById("btnClearFreelaFilters");
		if (!listEl) return;

		renderStats();
		renderFacets();

		const saved = getSaved();
		const reg = getRegistered();
		const q = state.search.toLowerCase();

		const filtered = CATALOG.filter((item) => {
			if (state.category !== "all" && item.category !== state.category) return false;
			if (state.lang !== "all" && item.lang !== state.lang) return false;
			if (state.view === "saved" && !saved.has(item.id)) return false;
			if (state.view === "registered" && !reg.has(item.id)) return false;
			if (q) {
				const hay = `${item.title} ${item.platform} ${item.desc} ${item.tip} ${item.pay} ${item.level} ${CATEGORIES[item.category] || ""}`.toLowerCase();
				if (!hay.includes(q)) return false;
			}
			return true;
		});

		const hasFilter = state.search || state.category !== "all" || state.lang !== "all" || state.view !== "all";
		if (clearBtn) clearBtn.classList.toggle("hidden", !hasFilter);
		if (countEl) {
			countEl.textContent = `${filtered.length} ${filtered.length === 1 ? "oportunidade encontrada" : "oportunidades encontradas"}`;
		}

		if (!filtered.length) {
			listEl.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><h3>Nenhuma oportunidade com esses filtros</h3><p>Limpe os filtros para ver todas as opções de freela sem exigir formação.</p></div>`;
			return;
		}

		listEl.innerHTML = filtered
			.map((item) => {
				const isSaved = saved.has(item.id);
				const isReg = reg.has(item.id);
				return `
				<article class="freela-card">
					<div class="freela-card-head">
						<div>
							<h3 class="freela-title">${esc(item.title)}</h3>
							<div class="freela-platform">${esc(item.platform)}</div>
						</div>
					</div>
					<div class="event-badges">
						<span class="event-pill free">${esc(item.pay)}</span>
						<span class="event-pill ${item.lang === "pt" ? "mode-online-br" : "mode-online-global"}">${item.lang === "pt" ? "🇧🇷 Português" : "🌎 Inglês / Global"}</span>
						<span class="event-pill">${esc(item.level)}</span>
					</div>
					<p class="freela-desc">${esc(item.desc)}</p>
					<p class="freela-tip"><strong>Dica para começar:</strong> ${esc(item.tip)}</p>
					<div class="freela-foot">
						<div style="display:flex;gap:6px;flex-wrap:wrap">
							<button type="button" class="btn btn-secondary btn-sm toggle ${isSaved ? "on" : ""}" aria-pressed="${isSaved}" data-fr-save="${esc(item.id)}">${isSaved ? "Salvo" : "Salvar"}</button>
							<button type="button" class="btn btn-secondary btn-sm toggle ${isReg ? "on" : ""}" aria-pressed="${isReg}" data-fr-reg="${esc(item.id)}">${isReg ? "✓ Cadastrado" : "Já me cadastrei"}</button>
						</div>
						<a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Abrir plataforma</a>
					</div>
				</article>`;
			})
			.join("");

		listEl.querySelectorAll("[data-fr-save]").forEach((btn) => {
			btn.addEventListener("click", () => {
				const s = getSaved();
				const id = btn.dataset.frSave;
				if (s.has(id)) s.delete(id);
				else s.add(id);
				writeStore(SAVED_KEY, [...s]);
				renderCatalog();
			});
		});
		listEl.querySelectorAll("[data-fr-reg]").forEach((btn) => {
			btn.addEventListener("click", () => {
				const s = getRegistered();
				const id = btn.dataset.frReg;
				if (s.has(id)) s.delete(id);
				else s.add(id);
				writeStore(REG_KEY, [...s]);
				renderCatalog();
			});
		});
	}

	function initFreelas() {
		const searchInput = document.getElementById("freelaSearchQuery");
		const langSelect = document.getElementById("freelaLangFilter");
		const clearBtn = document.getElementById("btnClearFreelaFilters");
		const toggleCardBtn = document.getElementById("btnToggleAddFreela");
		const closeCardBtn = document.getElementById("btnCloseAddFreela");
		const card = document.getElementById("customFreelaCard");
		const form = document.getElementById("customFreelaForm");

		searchInput?.addEventListener("input", () => {
			state.search = searchInput.value.trim();
			renderCatalog();
		});
		langSelect?.addEventListener("change", () => {
			state.lang = langSelect.value;
			renderCatalog();
		});
		clearBtn?.addEventListener("click", () => {
			state.search = "";
			state.category = "all";
			state.lang = "all";
			state.view = "all";
			if (searchInput) searchInput.value = "";
			if (langSelect) langSelect.value = "all";
			renderCatalog();
		});
		toggleCardBtn?.addEventListener("click", () => card?.classList.toggle("hidden"));
		closeCardBtn?.addEventListener("click", () => card?.classList.add("hidden"));

		form?.addEventListener("submit", (e) => {
			e.preventDefault();
			const title = document.getElementById("frTitle")?.value.trim();
			if (!title) return;
			const entry = {
				id: `my-fr-${Date.now()}`,
				title,
				client: document.getElementById("frClient")?.value.trim() || "",
				value: document.getElementById("frValue")?.value.trim() || "",
				status: document.getElementById("frStatus")?.value || "proposta",
				due: document.getElementById("frDue")?.value || "",
				link: document.getElementById("frLink")?.value.trim() || "",
				created_at: new Date().toISOString(),
			};
			const list = getMyFreelas();
			list.unshift(entry);
			writeStore(MY_KEY, list);
			form.reset();
			card?.classList.add("hidden");
			renderMyFreelas();
			renderStats();
		});

		renderMyFreelas();
		renderCatalog();
	}

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", initFreelas);
	} else {
		initFreelas();
	}
})();
