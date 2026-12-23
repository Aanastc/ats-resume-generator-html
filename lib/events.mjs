// Lógica pura de classificação, parsing e filtragem de eventos de tecnologia
// (online no Brasil/Global e presencial/híbrido na Grande Belo Horizonte).

const lower = (v) => String(v ?? "").toLowerCase();

// Remove entidades HTML comuns e tags
export function cleanText(str = "") {
  return String(str || "")
    .replace(/<[^>]*>?/gm, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

// Rejeita eventos que não são de tecnologia/engenharia (ex.: cursos religiosos, artesanato, gastronomia)
const NON_TECH_RE =
  /\b(batizado|padrinhos|gastronomia|culin[aá]ria|artesanato|hist[oó]ria da arte|dan[cç]a|yoga|pilates|corrida de rua|show musical|stand[- ]?up|teatro|churrasco|cerveja artesanal|maquiagem|est[eé]tica|moda|corte e costura|imobili[aá]rio|secovi|odontologia est[eé]tica|harmoniza[cç][aã]o|concurso p[uú]blico administrativo)\b/i;

// Termos fortes de engenharia de software, cloud, IA, produto e comunidade tech
const TECH_RE =
  /\b(dev(?:ops|fest|secops|eloper|s)?|gdg|gdgolo|cncf|cloud native|software|engenharia de software|programa[cç][aã]o|programador|full[- ]?stack|front[- ]?end|back[- ]?end|arquitetura|system design|clean architecture|micros?servi[cç]os?|microservices?|kubernetes|k8s|docker|terraform|aws|azure|gcp|google cloud|cloud|sre|observabilidade|opentelemetry|prometheus|grafana|ci\/cd|gitops|react|next\.?js|typescript|javascript|node\.?js|python|php|moodle|java|golang|rust|linux|api\b|apis|rest|graphql|sql|postgres|redis|dados|data science|data engineering|analytics|machine learning|intelig[eê]ncia artificial|\bia\b|\bai\b|llm|rag\b|mcp\b|agent|ag[eê]ntic|gen ?ai|gemini|claude|openai|ciberseguran[cç]a|cybersecurity|appsec|owasp|cisa|hackathon|tech|webtech|rob[oó]tica|healthtech|edtech|fintech|startup|open source|codigo aberto|c[oó]digo aberto|agilidade|scrum|pmi|tdc|platformcon|qcon|kubecon)\b/i;

export function isTechEvent(title = "", desc = "", tags = []) {
  const combined = `${title} ${tags.join(" ")} ${String(desc).slice(0, 400)}`;
  if (NON_TECH_RE.test(title)) return false;
  return TECH_RE.test(combined);
}

const BH_RE = /\b(belo horizonte|bh|nova lima|contagem|betim|sabara|sabar[aá]|lagoa santa|vespasiano|ribeir[aã]o das neves|santa luzia)\b/i;
const MG_RE = /\b(minas gerais|belo horizonte|uberl[aâ]ndia|juiz de fora|montes claros|uberaba|contagem|betim|nova lima|divin[oó]polis|po[cç]os de caldas|governador valadares|ipatinga|sete lagoas|itajub[aá]|vi[cç]osa|ouro preto|lavras|santa rita do sapuca[ií]|varginha|pouso alegre|patos de minas|barbacena|passos|araguari|itabira|s[aã]o jo[aã]o del[- ]rei)\b/i;
const BR_PORTUGUESE_RE = /\b(brasil|brazil|minas gerais|\bmg\b|s[aã]o paulo|rio de janeiro|portugu[eê]s|sympla|puc minas|ufmg|fiemg|sebrae|tdc|gambiconf|bras[ií]lia|curitiba|florian[oó]polis|fortaleza|recife|porto alegre|programa[cç][aã]o|desenvolvimento|intelig[eê]ncia artificial|imers[aã]o|encontro|comunidade|inscri[cç][aã]o|inscri[cç][oõ]es|maratona)\b|[ãõç]/i;
const HACKATHON_RE = /\b(hacka?thon|hack ?day|hack ?fest|maratona de programa[cç][aã]o|maratona tech|datathon|ideathon|code ?jam|ai ?jam|challenge|devpost)\b/i;

export function isHackathonEvent(title = "", desc = "", tags = [], source = "") {
  const combined = `${title} ${(tags || []).join(" ")} ${source} ${String(desc).slice(0, 300)}`;
  return HACKATHON_RE.test(combined);
}

/**
 * Classifica um evento quanto à elegibilidade geográfica para a candidata:
 * - "bh": presencial ou híbrido na Grande Belo Horizonte (ou Minas Gerais inteiro quando allowAllMG = true, ex.: hackathons)
 * - "online_br": 100% online em português / Brasil
 * - "online_global": 100% online internacional (inglês)
 * - "outside": presencial fora da área elegível
 */
export function classifyEventLocation({ city = "", state = "", country = "", isOnline = false, isHybrid = false, rawText = "", allowAllMG = false } = {}) {
  const place = `${city} ${state} ${country} ${rawText}`;
  const isBH = BH_RE.test(place) || (/^mg$/i.test(String(state).trim()) && /belo horizonte|nova lima|contagem|betim/i.test(place));
  const isMG = isBH || /^mg$/i.test(String(state).trim()) || /\bminas gerais\b/i.test(place) || MG_RE.test(place);

  if (isBH) {
    return {
      mode: "bh",
      label: isHybrid ? "📍 Híbrido • Belo Horizonte, MG" : "📍 Presencial • Belo Horizonte, MG",
      eligible: true
    };
  }

  if (allowAllMG && isMG) {
    const cityLabel = city ? `${city}, MG` : "Minas Gerais, MG";
    return {
      mode: "bh",
      label: isHybrid ? `📍 Híbrido • ${cityLabel}` : `📍 Presencial • ${cityLabel}`,
      eligible: true
    };
  }

  if (isOnline || isHybrid || /\b(online|virtual|remoto|remote|ao vivo|webinar|livestream|transmiss[aã]o online)\b/i.test(place)) {
    const isBr =
      /^br(asil|azil)?$/i.test(String(country).trim()) ||
      BR_PORTUGUESE_RE.test(place);
    return isBr
      ? { mode: "online_br", label: "🌐 Online • Português (BR)", eligible: true }
      : { mode: "online_global", label: "🌎 Online • Inglês (Global)", eligible: true };
  }

  return {
    mode: "outside",
    label: [city, state, country].filter(Boolean).join(", ") || (allowAllMG ? "Presencial fora de MG" : "Presencial fora de BH"),
    eligible: false
  };
}

export const EVENT_TOPICS = {
  ia: {
    label: "IA & Agentes",
    re: /\b(ia\b|ai\b|intelig[eê]ncia artificial|llm|rag\b|mcp\b|agent|ag[eê]ntic|gen ?ai|gemini|claude|openai|machine learning|gemma|vertex)\b/i
  },
  cloud: {
    label: "Cloud & DevOps",
    re: /\b(cloud|devops|kubernetes|k8s|docker|terraform|aws|gcp|azure|cncf|sre|platform|gitops|ci\/cd|observabilidade|prometheus|grafana|opentelemetry|linux|seguran[cç]a|cyber|cisa)\b/i
  },
  fullstack: {
    label: "Full Stack & Web",
    re: /\b(full[- ]?stack|front[- ]?end|back[- ]?end|react|next\.?js|typescript|javascript|node\.?js|python|php|moodle|web|webtech|java|go\b|golang|mobile|api|rest)\b/i
  },
  arquitetura: {
    label: "Arquitetura & Dados",
    re: /\b(arquitetura|architecture|system design|clean architecture|ddd|micros?servi[cç]os?|microservices?|event[- ]?driven|kafka|dados|data|sql|postgres|analytics|etl|big ?data)\b/i
  },
  saude: {
    label: "Saúde & HealthTech",
    re: /\b(sa[uú]de|health ?tech|hospital|cl[ií]nic|fhir|hl7|medicina|telemedicina)\b/i
  },
  edtech: {
    label: "EdTech & Educação",
    re: /\b(edtech|moodle|lms|ensino|educa[cç][aã]o tecnol[oó]gica|ead)\b/i
  },
  comunidade: {
    label: "Comunidade & Carreira",
    re: /\b(gdg|gdgolo|meetup|networking|comunidade|community|devfest|carreira|mulheres na tecnologia|women in tech|startup|lideran[cç]a|pmi|agilidade)\b/i
  },
  hackathon: {
    label: "Hackathons",
    re: HACKATHON_RE
  }
};

export function detectEventTopics(title = "", desc = "", tags = []) {
  const text = `${title} ${tags.join(" ")} ${desc}`;
  const found = Object.entries(EVENT_TOPICS)
    .filter(([, cfg]) => cfg.re.test(text))
    .map(([key]) => key);
  return found.length ? found : ["comunidade"];
}

// Converte data do Sympla ("Qua, 18 Nov - 2026 · 18:30" ou ISO) para ISO YYYY-MM-DDTHH:mm:ss-03:00
const PT_MONTHS = {
  jan: "01", fev: "02", feb: "02", mar: "03", abr: "04", apr: "04",
  mai: "05", may: "05", jun: "06", jul: "07", ago: "08", aug: "08",
  set: "09", sep: "09", out: "10", oct: "10", nov: "11", dez: "12", dec: "12"
};

export function parseSymplaDate(ptDateStr = "") {
  if (!ptDateStr) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(ptDateStr)) return ptDateStr;
  // Ex.: "Qua, 18 Nov - 2026 · 18:30" ou "18 Nov 2026"
  const m = String(ptDateStr).match(/(\d{1,2})\s+([A-Za-zÀ-ÿ]{3,})\s*[-–,]?\s*(\d{4})(?:[^\d]+(\d{1,2}):(\d{2}))?/);
  if (!m) return null;
  const day = m[1].padStart(2, "0");
  const mon = PT_MONTHS[m[2].slice(0, 3).toLowerCase()];
  if (!mon) return null;
  const year = m[3];
  const hh = (m[4] || "09").padStart(2, "0");
  const mm = (m[5] || "00").padStart(2, "0");
  return `${year}-${mon}-${day}T${hh}:${mm}:00-03:00`;
}

// Extrai valor de inscrição de um texto (ignorando valores de premiação)
export function extractEventPrice(text = "") {
  const s = cleanText(text);
  if (!s) return "";
  // Remove trechos de premiação para não confundir prêmio com taxa de inscrição
  const withoutPrize = s.replace(/(?:premia[cç][aã]o|pr[eê]mio|prize|awards?)\s*[:\-–]?\s*(?:R\$|US\$|\$|USD|€|EUR|£|GBP)?\s*[\d.,]+(?:\s*(?:k|mil|milh[oõ]es))?/gi, " ");
  const currencyMatch = withoutPrize.match(/\b(?:a partir de\s+)?(?:R\$\s*\d[\d.,]*|(?:US\$|USD)\s*\d[\d.,]*|\$\s*\d[\d.,]*|€\s*\d[\d.,]*|EUR\s*\d[\d.,]*|£\s*\d[\d.,]*)/i);
  if (currencyMatch) {
    return currencyMatch[0].replace(/\s+/g, " ").trim();
  }
  if (/\b(gratuito|gratuita|gr[aá]tis|entrada franca|inscri[cç][aã]o gratuita|free(?:\s+event|\s+entry|\s+registration|\s+ticket)?)\b/i.test(withoutPrize)) {
    return "Gratuito";
  }
  return "";
}

function formatBrlPrice(value, isMin = false) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return "";
  if (num === 0) return "Gratuito";
  const formatted = num.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return isMin ? `A partir de R$ ${formatted}` : `R$ ${formatted}`;
}

/**
 * Extrai objetos de evento do HTML Next.js (RSC) do Sympla.
 */
export function parseSymplaEvents(html = "", { defaultCity = "", defaultState = "", defaultOnline = false } = {}) {
  if (!html) return [];
  // O payload RSC escapa aspas como \" — normalizamos apenas o necessário para localizar campos de evento
  const unescaped = html.replace(/\\"/g, '"');
  const results = [];
  const seen = new Set();

  // Cada evento no RSC possui "url":"https://www.sympla.com.br/evento..." próximo de start_date_formats, organizer e name
  const urlRe = /"url":"(https:\/\/www\.sympla\.com\.br\/evento(?:-online)?\/[a-z0-9-]+\/(\d+))"/gi;
  let match;
  while ((match = urlRe.exec(unescaped)) !== null) {
    const url = match[1];
    const id = match[2];
    if (seen.has(id)) continue;

    // Olha uma janela ao redor do URL no objeto JSON do evento
    const windowStr = unescaped.slice(Math.max(0, match.index - 400), Math.min(unescaped.length, match.index + 1200));
    const nameMatch = windowStr.match(/"name":"([^"]{4,200})"/g) || [];
    // O objeto organizer também tem "name", então pegamos o nome do evento (normalmente após end_date_formats ou que não é o organizer)
    const orgMatch = windowStr.match(/"organizer":\{[^}]*"name":"([^"]*)"/);
    const organizer = orgMatch ? cleanText(orgMatch[1]) : "Sympla";

    const afterEnd = windowStr.match(/"end_date_formats":\{[^}]*\},"name":"([^"]{3,220})"/);
    let title = afterEnd ? cleanText(afterEnd[1]) : "";
    if (!title) {
      const candidate = nameMatch
        .map((s) => s.replace(/^"name":"|"$/g, ""))
        .find((n) => n && n !== organizer && !n.startsWith("http"));
      title = cleanText(candidate || "");
    }
    if (!title) continue;

    const startPt = (windowStr.match(/"start_date_formats":\{[^}]*"pt":"([^"]+)"/) || [])[1] || "";
    const endPt = (windowStr.match(/"end_date_formats":\{[^}]*"pt":"([^"]+)"/) || [])[1] || "";
    const startIso = parseSymplaDate(startPt);
    const endIso = parseSymplaDate(endPt);

    const cityMatch = windowStr.match(/"city":"([^"]+)"/);
    const stateMatch = windowStr.match(/"state":"([^"]+)"/);
    const venueMatch = windowStr.match(/"location":\{[^}]*"name":"([^"]+)"/);

    // Extrai valor da inscrição quando disponível no payload RSC do Sympla
    let price = "";
    const isFreeMatch = windowStr.match(/"is_free"\s*:\s*(true|false)/i);
    const minPriceMatch = windowStr.match(/"(?:min_price|lowest_price|price_min)"\s*:\s*(\d+(?:\.\d+)?)/i);
    const exactPriceMatch = windowStr.match(/"(?:ticket_price|price)"\s*:\s*(\d+(?:\.\d+)?)/i);
    const formattedPriceMatch = windowStr.match(/"(?:formatted_price|price_formatted|price)"\s*:\s*"([^"]{2,40})"/i);

    if (isFreeMatch && isFreeMatch[1].toLowerCase() === "true") {
      price = "Gratuito";
    } else if (minPriceMatch) {
      price = formatBrlPrice(minPriceMatch[1], true);
    } else if (exactPriceMatch) {
      price = formatBrlPrice(exactPriceMatch[1], false);
    } else if (formattedPriceMatch) {
      price = extractEventPrice(formattedPriceMatch[1]) || cleanText(formattedPriceMatch[1]);
    } else if (isFreeMatch && isFreeMatch[1].toLowerCase() === "false") {
      price = "Pago (ver lotes)";
    }

    const isOnlineUrl = /\/evento-online\//i.test(url) || defaultOnline;
    const city = cityMatch ? cleanText(cityMatch[1]) : defaultCity;
    const state = stateMatch ? cleanText(stateMatch[1]) : defaultState;
    const venue = venueMatch ? cleanText(venueMatch[1]) : "";

    seen.add(id);
    results.push({
      id: `sympla-${id}`,
      title,
      organizer,
      url,
      start_date: startIso,
      end_date: endIso,
      date_label: startPt || "",
      city,
      state,
      country: "BR",
      venue,
      isOnline: isOnlineUrl,
      price,
      source: isOnlineUrl ? "Sympla Online" : "Sympla BH"
    });
  }

  return results;
}

const EN_MONTHS = {
  january: "01", february: "02", march: "03", april: "04", may: "05", june: "06",
  july: "07", august: "08", september: "09", october: "10", november: "11", december: "12"
};

/**
 * Extrai eventos futuros online do RSS do Dev.events.
 */
export function parseDevEventsRss(xml = "") {
  if (!xml) return [];
  const items = [];
  const itemRe = /<item>([\s\S]*?)<\/item>/gi;
  let m;
  while ((m = itemRe.exec(xml)) !== null) {
    const block = m[1];
    const getTag = (tag) => {
      const r = block.match(new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?<\\/${tag}>`, "i"));
      return r ? cleanText(r[1]) : "";
    };
    const title = getTag("title");
    const url = getTag("link");
    const description = getTag("description");
    const categories = [...block.matchAll(/<category>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/category>/gi)].map((c) => cleanText(c[1]));

    if (!title || !url) continue;
    // Dev.events descrição: "... is happening on December 10, 2026, Online."
    const isOnline = /\bonline\b/i.test(description) || /\bonline\b/i.test(url);
    const isBrazil = /\b(brazil|brasil|belo horizonte)\b/i.test(description);
    if (!isOnline && !isBrazil) continue;

    let startIso = null;
    const dateMatch = description.match(/happening on ([A-Za-z]+)\s+(\d{1,2}),\s+(\d{4})/i);
    if (dateMatch) {
      const mon = EN_MONTHS[dateMatch[1].toLowerCase()];
      if (mon) startIso = `${dateMatch[3]}-${mon}-${dateMatch[2].padStart(2, "0")}T12:00:00Z`;
    }
    if (!startIso) continue;

    items.push({
      id: `devevents-${Buffer.from(url).toString("base64").slice(0, 16)}`,
      title,
      organizer: "Dev.events",
      url,
      start_date: startIso,
      end_date: null,
      description,
      tags: categories,
      price: extractEventPrice(description),
      isOnline,
      country: isBrazil ? "BR" : "Global",
      source: "Dev.events"
    });
  }
  return items;
}

// Verifica se o evento ainda não passou (com tolerância do dia atual)
export function isUpcomingEvent(isoDate, now = new Date()) {
  if (!isoDate) return false;
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return false;
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  // Descarta eventos passados ou muito distantes (> 14 meses)
  const maxFuture = new Date(startOfToday);
  maxFuture.setMonth(maxFuture.getMonth() + 14);
  return d >= startOfToday && d <= maxFuture;
}

// Para hackathons, a data relevante de ordenação/filtro é a data limite de inscrição!
export function getEffectiveEventDate(ev = {}) {
  if (ev.event_type === "hackathon" && ev.registration_deadline) {
    return ev.registration_deadline;
  }
  return ev.start_date || ev.registration_deadline || null;
}

/**
 * Faz parsing de datas estilo Devpost ("Nov 15 - Dec 10, 2026" ou "Dec 01, 2026 - Jan 15, 2027").
 * Retorna { startIso, deadlineIso } onde deadlineIso é o fim do período de inscrição/submissão.
 */
const SHORT_EN_MONTHS = {
  jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06",
  jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12"
};

export function parseDevpostDateRange(str = "") {
  const s = cleanText(str);
  if (!s) return { startIso: null, deadlineIso: null };
  // Formato 1: "Dec 01, 2026 - Jan 15, 2027"
  const fullRange = s.match(/([A-Za-z]{3,})\s+(\d{1,2}),\s*(\d{4})\s*[-–]\s*([A-Za-z]{3,})\s+(\d{1,2}),\s*(\d{4})/);
  if (fullRange) {
    const m1 = SHORT_EN_MONTHS[fullRange[1].slice(0, 3).toLowerCase()];
    const m2 = SHORT_EN_MONTHS[fullRange[4].slice(0, 3).toLowerCase()];
    if (m1 && m2) {
      return {
        startIso: `${fullRange[3]}-${m1}-${fullRange[2].padStart(2, "0")}T12:00:00Z`,
        deadlineIso: `${fullRange[6]}-${m2}-${fullRange[5].padStart(2, "0")}T23:59:00Z`
      };
    }
  }
  // Formato 2: "Nov 15 - Dec 10, 2026"
  const sameYear = s.match(/([A-Za-z]{3,})\s+(\d{1,2})\s*[-–]\s*([A-Za-z]{3,})\s+(\d{1,2}),\s*(\d{4})/);
  if (sameYear) {
    const m1 = SHORT_EN_MONTHS[sameYear[1].slice(0, 3).toLowerCase()];
    const m2 = SHORT_EN_MONTHS[sameYear[3].slice(0, 3).toLowerCase()];
    if (m1 && m2) {
      return {
        startIso: `${sameYear[5]}-${m1}-${sameYear[2].padStart(2, "0")}T12:00:00Z`,
        deadlineIso: `${sameYear[5]}-${m2}-${sameYear[4].padStart(2, "0")}T23:59:00Z`
      };
    }
  }
  // Formato 3: "Dec 10 - 15, 2026"
  const sameMonth = s.match(/([A-Za-z]{3,})\s+(\d{1,2})\s*[-–]\s*(\d{1,2}),\s*(\d{4})/);
  if (sameMonth) {
    const m1 = SHORT_EN_MONTHS[sameMonth[1].slice(0, 3).toLowerCase()];
    if (m1) {
      return {
        startIso: `${sameMonth[4]}-${m1}-${sameMonth[2].padStart(2, "0")}T12:00:00Z`,
        deadlineIso: `${sameMonth[4]}-${m1}-${sameMonth[3].padStart(2, "0")}T23:59:00Z`
      };
    }
  }
  // Formato 4: data única "Dec 15, 2026"
  const single = s.match(/([A-Za-z]{3,})\s+(\d{1,2}),\s*(\d{4})/);
  if (single) {
    const m1 = SHORT_EN_MONTHS[single[1].slice(0, 3).toLowerCase()];
    if (m1) {
      const iso = `${single[3]}-${m1}-${single[2].padStart(2, "0")}T23:59:00Z`;
      return { startIso: iso, deadlineIso: iso };
    }
  }
  return { startIso: null, deadlineIso: null };
}

/**
 * Converte resposta JSON da API pública do Devpost em eventos de hackathon normalizáveis.
 */
export function parseDevpostHackathons(json = {}) {
  const list = Array.isArray(json?.hackathons) ? json.hackathons : [];
  const out = [];
  for (const h of list) {
    if (!h?.url || !h?.title) continue;
    const locText = cleanText(h.displayed_location?.location || "");
    const isOnline = /online/i.test(locText) || Boolean(h.displayed_location?.icon === "globe");
    const { startIso, deadlineIso } = parseDevpostDateRange(h.submission_period_dates || "");
    if (!deadlineIso) continue;

    const themes = (h.themes || []).map((t) => cleanText(t?.name || "")).filter(Boolean);
    const prize = cleanText(h.prize_amount || "");
    const regFee = cleanText(h.registration_fee || h.price || "");
    out.push({
      id: `devpost-${h.id || Buffer.from(h.url).toString("base64").slice(0, 12)}`,
      event_type: "hackathon",
      title: cleanText(h.title),
      organizer: cleanText(h.organization_name || "Devpost"),
      url: h.url,
      registration_start: startIso || null,
      registration_deadline: deadlineIso,
      start_date: startIso || deadlineIso,
      end_date: deadlineIso,
      isOnline,
      location_raw: locText,
      country: isOnline ? "Global" : "",
      description: [
        `Hackathon (${h.open_state === "open" ? "Inscrições abertas" : "Em breve"})`,
        themes.length ? `Temas: ${themes.join(", ")}` : ""
      ].filter(Boolean).join(" · "),
      tags: ["Hackathon", ...themes].slice(0, 8),
      price: regFee || "Gratuito",
      prize,
      source: "Devpost"
    });
  }
  return out;
}

// Gera link direto de 1 clique para adicionar o evento ao Google Agenda
export function buildGoogleCalendarUrl(ev = {}) {
  const effectiveIso = getEffectiveEventDate(ev);
  const start = effectiveIso ? new Date(effectiveIso) : null;
  if (!start || Number.isNaN(start.getTime())) return "";
  const isHack = ev.event_type === "hackathon";
  const end = !isHack && ev.end_date && !Number.isNaN(new Date(ev.end_date).getTime())
    ? new Date(ev.end_date)
    : new Date(start.getTime() + 2 * 60 * 60 * 1000);

  const fmtDateBR = (iso) =>
    iso && !Number.isNaN(new Date(iso).getTime())
      ? new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Sao_Paulo" })
      : "";
  const regLine =
    ev.registration_start && ev.registration_deadline
      ? `Inscrições: ${fmtDateBR(ev.registration_start)} a ${fmtDateBR(ev.registration_deadline)}`
      : ev.registration_deadline
        ? `Inscrições até: ${fmtDateBR(ev.registration_deadline)}`
        : "";
  const eventLine =
    ev.start_date && ev.end_date && String(ev.start_date).slice(0, 10) !== String(ev.end_date).slice(0, 10)
      ? `Evento: ${fmtDateBR(ev.start_date)} a ${fmtDateBR(ev.end_date)}`
      : ev.start_date
        ? `Evento: ${fmtDateBR(ev.start_date)}`
        : "";
  const priceLine = ev.price ? `Valor da inscrição: ${ev.price}` : "";

  const fmt = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: isHack ? `[Inscrição Hackathon] ${ev.title || "Hackathon"}` : (ev.title || "Evento de Tecnologia"),
    dates: `${fmt(start)}/${fmt(end)}`,
    details: [regLine, eventLine, priceLine, ev.description, ev.url ? `Link de inscrição: ${ev.url}` : ""].filter(Boolean).join("\n\n"),
    location: ev.venue || ev.location || "Online"
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Filtra eventos por busca textual, tipo (all, event, hackathon), modalidade (bh, online_br, online_global, online), tema e janela de tempo.
 */
export function filterEvents(events = [], { search = "", mode = "", topic = "", kind = "", window: timeWindow = "", limit = 100, now = new Date() } = {}) {
  let list = events.filter((e) => isUpcomingEvent(getEffectiveEventDate(e), now));

  const k = lower(kind).trim();
  if (k === "hackathon" || k === "hackathons") {
    list = list.filter((e) => e.event_type === "hackathon" || (e.topics || []).includes("hackathon"));
  } else if (k === "event" || k === "events") {
    list = list.filter((e) => e.event_type !== "hackathon");
  }

  const m = lower(mode).trim();
  if (m && m !== "todos" && m !== "all") {
    if (m === "online") {
      list = list.filter((e) => e.mode === "online_br" || e.mode === "online_global");
    } else {
      list = list.filter((e) => e.mode === m);
    }
  }

  const t = lower(topic).trim();
  if (t && t !== "todos" && t !== "all") {
    list = list.filter((e) => (e.topics || []).includes(t));
  }

  const w = lower(timeWindow).trim();
  if (w === "week" || w === "semana") {
    const end = new Date(now.getTime() + 8 * 86400000);
    list = list.filter((e) => new Date(getEffectiveEventDate(e)) <= end);
  } else if (w === "month" || w === "mes") {
    const end = new Date(now.getTime() + 32 * 86400000);
    list = list.filter((e) => new Date(getEffectiveEventDate(e)) <= end);
  }

  const q = lower(search).trim();
  if (q) {
    list = list.filter((e) => {
      const hay = lower(`${e.title} ${e.organizer} ${e.location} ${e.venue || ""} ${e.description || ""} ${(e.tags || []).join(" ")} ${(e.topics || []).join(" ")} ${e.event_type || ""}`);
      return hay.includes(q);
    });
  }

  // Ordena cronologicamente (data de inscrição para hackathons, data de início para demais eventos)
  list.sort((a, b) => {
    const da = new Date(getEffectiveEventDate(a)).getTime();
    const db = new Date(getEffectiveEventDate(b)).getTime();
    if (Math.abs(da - db) < 43200000 && a.mode !== b.mode) {
      if (a.mode === "bh") return -1;
      if (b.mode === "bh") return 1;
    }
    return da - db;
  });

  return list.slice(0, Number(limit) || 100);
}

export function buildEventsResponse(cacheData, { search = "", mode = "", topic = "", kind = "", window = "", limit = 100 } = {}) {
  const allEvents = cacheData?.events || [];
  const filtered = filterEvents(allEvents, { search, mode, topic, kind, window, limit });
  return {
    success: true,
    count: filtered.length,
    total_in_cache: allEvents.length,
    counts: cacheData?.counts || {
      bh: allEvents.filter((e) => e.mode === "bh").length,
      online_br: allEvents.filter((e) => e.mode === "online_br").length,
      online_global: allEvents.filter((e) => e.mode === "online_global").length,
      hackathons: allEvents.filter((e) => e.event_type === "hackathon").length
    },
    last_updated: cacheData?.formatted_date || "Hoje às 08:00 (BRT)",
    next_update: cacheData?.next_update || "Diariamente às 08:00 (Horário de Brasília)",
    events: filtered
  };
}
