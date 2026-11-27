// =============================================================================
// Shared Skill Taxonomy & 6-Stage Evidence Classification
// Isomorphic ES module: used directly by browser UI (web/) and Node.js tests/APIs.
// Strictly separates educational progress (StudyFlow/courses) from professional experience.
// =============================================================================

export const SKILL_STAGES = [
  { id: "unknown", rank: 0, labelPt: "Não demonstrada", labelEn: "Unknown" },
  { id: "studying", rank: 1, labelPt: "Estudando", labelEn: "Studying" },
  { id: "practiced", rank: 2, labelPt: "Praticada", labelEn: "Practiced" },
  { id: "personal_project", rank: 3, labelPt: "Projeto pessoal", labelEn: "Personal Project" },
  { id: "professional", rank: 4, labelPt: "Experiência profissional", labelEn: "Professional Experience" },
  { id: "evidenced", rank: 5, labelPt: "Evidência verificada", labelEn: "Verified Evidence" }
];

export const STAGE_RANK = Object.fromEntries(SKILL_STAGES.map((s) => [s.id, s.rank]));

export const SKILL_TAXONOMY = [
  // Languages
  { id: "typescript", name: "TypeScript", category: "language", aliases: ["ts", "typescript"], pattern: /\btypescript\b/i },
  { id: "javascript", name: "JavaScript", category: "language", aliases: ["js", "es6", "ecmascript"], pattern: /\bjavascript\b|\bes6\b/i },
  { id: "python", name: "Python", category: "language", aliases: ["python", "py"], pattern: /\bpython\b/i },
  { id: "java", name: "Java", category: "language", aliases: ["java"], pattern: /\bjava\b(?!script)/i },
  { id: "go", name: "Go", category: "language", aliases: ["golang"], pattern: /\bgolang\b|\b(?:em|in|with|com|e|and) go\b(?![- ](?:to|live|beyond))|\bgo\s*[/,)]|\(go\)|\bgo (developer|engineer|pleno|s[eê]nior|sr|pl)\b/i },
  { id: "csharp_dotnet", name: "C#/.NET", category: "language", aliases: ["c#", ".net", "dotnet"], pattern: /\bc#|\.net\b|\bdotnet\b|asp\.net/i },
  { id: "php", name: "PHP", category: "language", aliases: ["php"], pattern: /\bphp\b/i },
  { id: "rust", name: "Rust", category: "language", aliases: ["rust"], pattern: /\brust\b/i },
  { id: "sql", name: "SQL", category: "language", aliases: ["sql"], pattern: /\bsql\b/i },

  // Frontend / Mobile
  { id: "react", name: "React", category: "frontend", aliases: ["react", "reactjs", "react.js"], pattern: /\breact(\.js|js)?\b(?! native)/i },
  { id: "nextjs", name: "Next.js", category: "frontend", aliases: ["next", "nextjs", "next.js"], pattern: /\bnext\.?js\b/i },
  { id: "angular", name: "Angular", category: "frontend", aliases: ["angular"], pattern: /\bangular\b/i },
  { id: "vuejs", name: "Vue.js", category: "frontend", aliases: ["vue", "vuejs"], pattern: /\bvue(\.js|js)?\b/i },
  { id: "react_native", name: "React Native", category: "frontend", aliases: ["react native", "expo"], pattern: /\breact native\b|\bexpo\b/i },
  { id: "tailwind", name: "Tailwind CSS", category: "frontend", aliases: ["tailwind"], pattern: /\btailwind/i },
  { id: "design_systems", name: "Design Systems", category: "frontend", aliases: ["design system", "storybook"], pattern: /design systems?|\bstorybook\b/i },

  // Backend
  { id: "nodejs", name: "Node.js", category: "backend", aliases: ["node", "nodejs", "node.js"], pattern: /\bnode(\.js|js)?\b/i },
  { id: "nestjs", name: "NestJS", category: "backend", aliases: ["nest", "nestjs"], pattern: /\bnest(\.js|js)?\b/i },
  { id: "express", name: "Express", category: "backend", aliases: ["express", "expressjs"], pattern: /\bexpress(\.js|js)?\b/i },
  { id: "fastapi", name: "FastAPI", category: "backend", aliases: ["fastapi"], pattern: /\bfastapi\b/i },
  { id: "django", name: "Django", category: "backend", aliases: ["django"], pattern: /\bdjango\b/i },
  { id: "spring_boot", name: "Spring Boot", category: "backend", aliases: ["spring", "spring boot"], pattern: /\bspring( boot)?\b/i },
  { id: "graphql", name: "GraphQL", category: "backend", aliases: ["graphql"], pattern: /\bgraphql\b/i },
  { id: "grpc", name: "gRPC", category: "backend", aliases: ["grpc"], pattern: /\bgrpc\b/i },
  { id: "rest_apis", name: "REST APIs", category: "backend", aliases: ["rest", "restful", "api rest"], pattern: /\brest(ful)?\b|\bapis? rest/i },
  { id: "microservices", name: "Microservices", category: "backend", aliases: ["microsserviços", "microservices"], pattern: /micro-?servi[cç]|microservices?/i },

  // Data & Messaging
  { id: "postgresql", name: "PostgreSQL", category: "data", aliases: ["postgres", "postgresql"], pattern: /\bpostgres(ql)?\b/i },
  { id: "mysql", name: "MySQL", category: "data", aliases: ["mysql"], pattern: /\bmysql\b/i },
  { id: "mongodb", name: "MongoDB", category: "data", aliases: ["mongo", "mongodb"], pattern: /\bmongo(db)?\b/i },
  { id: "redis", name: "Redis", category: "data", aliases: ["redis"], pattern: /\bredis\b/i },
  { id: "kafka", name: "Kafka", category: "data", aliases: ["kafka"], pattern: /\bkafka\b/i },
  { id: "rabbitmq", name: "RabbitMQ", category: "data", aliases: ["rabbitmq"], pattern: /\brabbit ?mq\b/i },
  { id: "aws_sqs_sns", name: "AWS SQS/SNS", category: "data", aliases: ["sqs", "sns", "aws sqs"], pattern: /\bsqs\b|\bsns\b/i },
  { id: "supabase", name: "Supabase", category: "data", aliases: ["supabase"], pattern: /\bsupabase\b/i },
  { id: "bigquery", name: "BigQuery", category: "data", aliases: ["bigquery"], pattern: /\bbigquery\b/i },

  // Cloud & DevOps
  { id: "aws", name: "AWS", category: "cloud_devops", aliases: ["aws", "amazon web services"], pattern: /\baws\b|amazon web services/i },
  { id: "gcp", name: "GCP", category: "cloud_devops", aliases: ["gcp", "google cloud"], pattern: /\bgcp\b|google cloud/i },
  { id: "azure", name: "Azure", category: "cloud_devops", aliases: ["azure"], pattern: /\bazure\b/i },
  { id: "docker", name: "Docker", category: "cloud_devops", aliases: ["docker", "containers"], pattern: /\bdocker\b|containers?\b/i },
  { id: "kubernetes", name: "Kubernetes", category: "cloud_devops", aliases: ["k8s", "kubernetes", "eks", "gke"], pattern: /\bkubernetes\b|\bk8s\b|\beks\b|\bgke\b|\baks\b/i },
  { id: "terraform", name: "Terraform", category: "cloud_devops", aliases: ["terraform", "iac"], pattern: /\bterraform\b|infrastructure as code|\biac\b/i },
  { id: "cicd", name: "CI/CD", category: "cloud_devops", aliases: ["ci/cd", "github actions", "gitlab ci"], pattern: /\bci\s*\/\s*cd\b|continuous (integration|delivery)|github actions|gitlab ci|jenkins/i },
  { id: "observability", name: "Observability", category: "cloud_devops", aliases: ["observabilidade", "opentelemetry", "prometheus", "grafana", "datadog"], pattern: /observabil|prometheus|grafana|opentelemetry|datadog|new relic|\bslo\b/i },
  { id: "serverless", name: "Serverless", category: "cloud_devops", aliases: ["serverless", "lambda", "cloud functions"], pattern: /serverless|\blambda\b|cloud functions/i },

  // Architecture & Quality
  { id: "testing", name: "Automated Testing", category: "architecture_quality", aliases: ["testes automatizados", "jest", "vitest", "cypress", "playwright", "tdd"], pattern: /\b(unit|integration|e2e) tests?|testes? (unit|automatizad|de integra)|\bjest\b|\bvitest\b|\bcypress\b|\bplaywright\b|\bpytest\b|\btdd\b/i },
  { id: "system_design", name: "System Design", category: "architecture_quality", aliases: ["system design", "arquitetura de software", "scalability"], pattern: /system design|arquitetura de software|design patterns|\bsolid\b|escalabilidade|caching/i },
  { id: "event_driven", name: "Event-Driven Architecture", category: "architecture_quality", aliases: ["event-driven", "event sourcing", "cqrs"], pattern: /event[- ]driven|orientad[oa] a eventos|event sourcing|\bcqrs\b/i },
  { id: "clean_architecture", name: "Clean Architecture / DDD", category: "architecture_quality", aliases: ["clean architecture", "ddd", "hexagonal"], pattern: /clean architecture|arquitetura limpa|hexagonal|\bddd\b|domain[- ]driven/i },
  { id: "security", name: "Security / OWASP / Auth", category: "architecture_quality", aliases: ["segurança", "owasp", "oauth", "jwt", "sso"], pattern: /\bowasp\b|devsecops|appsec|seguran[cç]a da informa|oauth|\bjwt\b|\bsso\b|keycloak/i },

  // AI & 2027/2028 Emerging Roles
  { id: "llm_genai", name: "LLMs / Generative AI", category: "ai_agents", aliases: ["llm", "genai", "openai", "gemini", "anthropic", "prompt engineering"], pattern: /\bllms?\b|generative ai|ia generativa|genai|openai|gemini|anthropic|langchain|prompt engineering|engenharia de contexto/i },
  { id: "rag_vector", name: "RAG / Vector DB", category: "ai_agents", aliases: ["rag", "pgvector", "embeddings", "vector db"], pattern: /\brag\b|retrieval[- ]augmented|pgvector|vector (db|database)|embeddings?/i },
  { id: "mcp_agents", name: "MCP / AI Agents", category: "ai_agents", aliases: ["mcp", "ai agents", "agentic", "tool calling"], pattern: /\bmcp\b|model context protocol|ai agents?|agentes? de ia|agentic|tool calling|function calling/i },
  { id: "fde_ai", name: "Forward Deployed / Applied AI", category: "ai_agents", aliases: ["fde", "forward deployed", "applied ai", "evals"], pattern: /forward[- ]deployed|\bfde\b|applied ai|llm evals?|guardrails/i },
  { id: "machine_learning", name: "Machine Learning", category: "ai_agents", aliases: ["ml", "mlops", "pytorch", "tensorflow"], pattern: /machine learning|\bml\b|mlops|pytorch|tensorflow|scikit/i },

  // Domain & Communication
  { id: "fhir_health", name: "HealthTech / HL7 / FHIR", category: "domain", aliases: ["fhir", "hl7", "healthtech"], pattern: /\bfhir\b|\bhl7\b|interoperabilidade em sa[uú]de|\bdicom\b|\btiss\b/i },
  { id: "lgpd_hipaa", name: "LGPD / HIPAA / GDPR", category: "domain", aliases: ["lgpd", "hipaa", "gdpr"], pattern: /\blgpd\b|\bhipaa\b|\bgdpr\b/i },
  { id: "lms_moodle", name: "EdTech / LMS / Moodle", category: "domain", aliases: ["moodle", "lms", "lti", "scorm"], pattern: /\bmoodle\b|\blms\b|\blti\b|\bscorm\b|canvas lms/i },
  { id: "payments", name: "Payments / FinTech", category: "domain", aliases: ["pagamentos", "payments", "stripe", "pix"], pattern: /\bpix\b|pagamentos?|payments?|stripe|adquir[eê]ncia/i },
  { id: "english_tech", name: "Technical English", category: "communication", aliases: ["english", "inglês", "b2", "c1", "fluent english"], pattern: /\benglish\b|\bingl[eê]s\b|fluent english|advanced english/i }
];

export const SKILL_BY_ID = Object.fromEntries(SKILL_TAXONOMY.map((s) => [s.id, s]));

export function resolveSkillId(input) {
  if (!input) return null;
  const norm = String(input).trim().toLowerCase();
  if (SKILL_BY_ID[norm]) return norm;
  for (const s of SKILL_TAXONOMY) {
    if (s.name.toLowerCase() === norm) return s.id;
    if (s.aliases.some((a) => a.toLowerCase() === norm)) return s.id;
    if (s.pattern.test(input)) return s.id;
  }
  return null;
}

export function extractSkillsFromText(text = "") {
  const str = String(text || "");
  if (!str.trim()) return [];
  const found = [];
  for (const skill of SKILL_TAXONOMY) {
    if (skill.pattern.test(str)) found.push(skill.id);
  }
  return found;
}

/**
 * Classifies every skill in the taxonomy for the candidate's current profile.
 * Strictly distinguishes educational progress (studying/practiced) from
 * real-world project work (personal_project), employment (professional), and
 * verified structured proof (evidenced).
 */
export function classifyProfileSkills({
  resume = {},
  evidenceBank = [],
  learningRecords = [],
  studyProgress = null
} = {}) {
  const experienceText = (resume.experience || [])
    .map((e) => [e.role, e.company, ...(e.bullets || []), ...(e.stacks || [])].filter(Boolean).join(" "))
    .join(" \n ");

  const projectsText = [...(resume.projects || []), ...(resume.portfolio_projects || [])]
    .map((p) => [p.title, p.stack, p.description, ...(p.bullets || [])].filter(Boolean).join(" "))
    .join(" \n ");

  const declaredSkillsText = [
    resume.title,
    resume.summary,
    ...(resume.skills || []).flatMap((g) => [g.group, ...(g.items || [])]),
    ...(resume.languages || []).map((l) => (typeof l === "string" ? l : `${l.name || ""} ${l.level || ""}`))
  ]
    .filter(Boolean)
    .join(" \n ");

  const map = {};
  for (const skill of SKILL_TAXONOMY) {
    map[skill.id] = {
      id: skill.id,
      name: skill.name,
      category: skill.category,
      stage: "unknown",
      stageRank: 0,
      sources: [],
      hasProfessionalExperience: false,
      hasPersonalProject: false,
      hasVerifiedEvidence: false,
      hasCertification: false,
      isEducationalOnly: false,
      studyFlowStatus: null
    };
  }

  const promote = (skillId, stage, source) => {
    const entry = map[skillId];
    if (!entry) return;
    if (source && !entry.sources.includes(source)) entry.sources.push(source);
    const rank = STAGE_RANK[stage] ?? 0;
    if (rank > entry.stageRank) {
      entry.stage = stage;
      entry.stageRank = rank;
    }
  };

  // 1. Declared in resume summary/skills (counts as practiced/declared baseline, never professional alone)
  for (const sid of extractSkillsFromText(declaredSkillsText)) {
    promote(sid, "practiced", "resume:skills");
  }

  // 2. Personal / portfolio projects
  for (const sid of extractSkillsFromText(projectsText)) {
    map[sid].hasPersonalProject = true;
    promote(sid, "personal_project", "resume:projects");
  }

  // 3. Professional experience (work history bullets/roles)
  for (const sid of extractSkillsFromText(experienceText)) {
    map[sid].hasProfessionalExperience = true;
    promote(sid, "professional", "resume:experience");
  }

  // 4. Learning Hub records (courses, certs, labs)
  const now = Date.now();
  for (const rec of learningRecords || []) {
    if (!rec || typeof rec !== "object") continue;
    const expired =
      rec.status === "expired" ||
      (rec.expires_at && !Number.isNaN(new Date(rec.expires_at).getTime()) && new Date(rec.expires_at).getTime() < now);
    if (expired) continue;

    const blob = `${rec.title || ""} ${(rec.skills || []).join(" ")}`;
    const matchedIds = new Set([
      ...extractSkillsFromText(blob),
      ...(rec.skills || []).map(resolveSkillId).filter(Boolean)
    ]);

    for (const sid of matchedIds) {
      if (rec.credential_kind === "official_certification" && rec.status === "completed") {
        map[sid].hasCertification = true;
        map[sid].hasVerifiedEvidence = true;
        promote(sid, "evidenced", `cert:${rec.title}`);
      } else if (rec.status === "completed" || Number(rec.progress_pct || 0) >= 80) {
        promote(sid, "practiced", `learning:${rec.title}`);
      } else if (rec.status === "in_progress" || rec.status === "planned") {
        promote(sid, "studying", `learning:${rec.title}`);
      }
    }
  }

  // 5. StudyFlow real-time progress (educational only — never auto-promotes to professional experience)
  if (studyProgress && typeof studyProgress === "object") {
    const sfItems = [
      ...(studyProgress.items || []),
      ...(studyProgress.portfolio_projects || [])
    ];
    for (const item of sfItems) {
      const blob = `${item.title || ""} ${(item.skills || []).join(" ")}`;
      for (const sid of extractSkillsFromText(blob)) {
        const isDone = item.status === "completed" || Number(item.progress_pct || 0) >= 80;
        map[sid].studyFlowStatus = isDone ? "mastered" : "studying";
        promote(sid, isDone ? "practiced" : "studying", `studyflow:${item.title || "module"}`);
      }
    }
    const modProg = studyProgress.modules_progress || {};
    const anySdMastered = Object.values(modProg).some((v) => v === "dominado");
    const anySdStudying = Object.values(modProg).some((v) => v === "em_estudo");
    if (anySdMastered) {
      map.system_design.studyFlowStatus = "mastered";
      promote("system_design", "practiced", "studyflow:system_design");
    } else if (anySdStudying) {
      map.system_design.studyFlowStatus = "studying";
      promote("system_design", "studying", "studyflow:system_design");
    }
    if (modProg["sd-mod-fde-ai"] === "dominado") {
      promote("fde_ai", "practiced", "studyflow:sd-mod-fde-ai");
      promote("rag_vector", "practiced", "studyflow:sd-mod-fde-ai");
      promote("mcp_agents", "practiced", "studyflow:sd-mod-fde-ai");
    } else if (modProg["sd-mod-fde-ai"] === "em_estudo") {
      promote("fde_ai", "studying", "studyflow:sd-mod-fde-ai");
    }
  }

  // 6. Career Evidence Bank (verified proof with metrics/links)
  for (const ev of evidenceBank || []) {
    if (!ev || typeof ev !== "object") continue;
    const blob = `${ev.title || ""} ${ev.problem || ""} ${ev.action || ""} ${ev.result || ""} ${(ev.technologies || []).join(" ")} ${(ev.skills || []).join(" ")}`;
    const ids = new Set([
      ...extractSkillsFromText(blob),
      ...(ev.skills || []).map(resolveSkillId).filter(Boolean),
      ...(ev.technologies || []).map(resolveSkillId).filter(Boolean)
    ]);
    for (const sid of ids) {
      if (ev.verified) {
        map[sid].hasVerifiedEvidence = true;
        promote(sid, "evidenced", `evidence:${ev.title || ev.id}`);
      } else if (ev.type === "work") {
        map[sid].hasProfessionalExperience = true;
        promote(sid, "professional", `evidence:${ev.title || ev.id}`);
      } else {
        map[sid].hasPersonalProject = true;
        promote(sid, "personal_project", `evidence:${ev.title || ev.id}`);
      }
    }
  }

  // Mark educational-only flag clearly
  for (const entry of Object.values(map)) {
    entry.isEducationalOnly =
      entry.stageRank > 0 &&
      entry.stageRank <= STAGE_RANK.practiced &&
      !entry.hasProfessionalExperience &&
      !entry.hasPersonalProject &&
      !entry.hasVerifiedEvidence;
  }

  return map;
}
