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
          field: "Headline / Título do Perfil",
          pt: "Engenheira de Software Full Stack & IA Aplicada | TypeScript, React, Node.js, PHP, Python, PostgreSQL, AWS & Cloud",
          en: "Full Stack & AI Application Engineer | TypeScript, React, Node.js, Python, PostgreSQL, AWS | Building Production SaaS & LLM Workflows"
        },
        {
          field: "Sobre / About",
          pt: "Engenheira de Software Full Stack focada em construir e evoluir aplicações web em produção, APIs escaláveis, integrações corporativas e fluxos de IA Aplicada. Experiência prática com TypeScript, React, Node.js, PHP/Moodle, Python, PostgreSQL, Redis, Docker, AWS e CI/CD.\n\nPrincipais frentes:\n• Arquitetura ponta a ponta: do design de APIs e bancos de dados até deploy e observabilidade.\n• Visão de produto e cliente (perfil Forward Deployed / Customer-Facing Engineering).\n• Automação de processos, Design Systems via NPM e aplicações com LLMs/RAG.\n\nAberta a oportunidades Remotas (Brasil e Internacional — PJ/Contractor/EOR) como Full Stack, Backend, AI Application Engineer ou FDE.",
          en: "Software Engineer focused on shipping scalable web products, APIs, and applied AI/automation systems. Hands-on experience with TypeScript, React, Node.js, PHP/Moodle, Python, PostgreSQL, Redis, Docker, AWS, and CI/CD.\n\nWhat I bring:\n• End-to-end ownership from API & system design to production deployment and observability.\n• Strong product & customer mindset (Forward Deployed / Customer-Facing Engineering).\n• Process automation, NPM Design Systems, and practical LLM/RAG workflows.\n\nOpen to Remote International (USD Contractor / EOR) & Mid/Senior Full Stack, Backend, AI Application Engineer, or FDE roles."
        },
        {
          field: "Open to Work (Só Recrutadores)",
          pt: "Cargos: Engenheira de Software, Desenvolvedora Full Stack, Engenheira Backend, Engenheira de IA Aplicada, Forward Deployed Engineer | Modalidade: Remoto / Híbrido BH | Locais: Brasil, Belo Horizonte (MG), América Latina, EUA (Remoto), Europa (Remoto)",
          en: "Job Titles: Software Engineer, Full Stack Engineer, Backend Engineer, AI Application Engineer, Forward Deployed Engineer | Workplace: Remote | Locations: Brazil, Latin America, United States (Remote), Europe (Remote)"
        },
        {
          field: "Experiências Profissionais (Formato de Bullets)",
          pt: "Comece cada bullet com verbo de ação no passado + tecnologia + impacto real. Ex.:\n• Desenvolveu e manteve aplicações web e integrações LMS (React, TypeScript, Node.js, PHP/Moodle, PostgreSQL) com pipelines CI/CD em GitHub Actions.\n• Estruturou Design System institucional distribuído via NPM, padronizando interfaces e reduzindo retrabalho entre squads.",
          en: "Start every bullet with a strong past-tense action verb + tech + real impact. E.g.:\n• Built and maintained production web apps and LMS integrations (React, TypeScript, Node.js, PHP/Moodle, PostgreSQL) with GitHub Actions CI/CD.\n• Engineered an institutional React Design System distributed via NPM, standardizing UI components across teams."
        },
        {
          field: "Formação Acadêmica & Pós-graduação",
          pt: "Preencha graduação + pós-graduação/especializações em andamento (ex.: Pós-graduação FIAP / Arquitetura / Cloud / IA) e inclua projetos relevantes na descrição.",
          en: "List your Bachelor's degree + postgraduate/specialization programs (e.g., Postgraduate in Software Architecture / Cloud / AI) and mention key capstone projects."
        },
        {
          field: "Licenças e Certificações",
          pt: "Adicione certificações oficiais (AWS, Google Cloud, Scrum, etc.) com URL da credencial verificável e ID — nunca misture cursos livres curtos com certificações de exame.",
          en: "Add official exam certifications (AWS, Google Cloud, etc.) with verifiable credential URL and ID — keep short completion courses separate from official certs."
        },
        {
          field: "Idiomas",
          pt: "Português (Nativo) · Inglês (Profissional / Técnico Avançado — comunicação oral e escrita para times remotos) · Espanhol (Intermediário/Leitura)",
          en: "Portuguese (Native or bilingual) · English (Full professional proficiency — daily technical & async communication) · Spanish (Limited working / reading)"
        },
        {
          field: "Seção Destaques (Featured)",
          pt: "1) Portfólio ao vivo + GitHub fixado | 2) Case técnico com arquitetura e métricas reais | 3) Currículo ATS em PDF (PT e EN) atualizado",
          en: "1) Live Portfolio + pinned GitHub | 2) Technical case study with architecture & real metrics | 3) Up-to-date English ATS Resume (PDF)"
        },
        {
          field: "Top Skills (Fixar as 3 primeiras)",
          pt: "TypeScript · React.js · Node.js · PostgreSQL · AWS · Docker · Python · System Design · CI/CD · Inteligência Artificial (LLMs/RAG)",
          en: "TypeScript · React.js · Node.js · PostgreSQL · AWS · Docker · Python · System Design · CI/CD · Generative AI / LLMs"
        },
        {
          field: "Informações de Contato & URL Personalizada",
          pt: "Personalize a URL (linkedin.com/in/seu-nome), adicione e-mail profissional, GitHub, Portfólio e deixe o perfil bilíngue (Adicionar perfil em outro idioma → English).",
          en: "Customize your handle (linkedin.com/in/your-name), add professional email, GitHub, Portfolio, and enable a secondary English LinkedIn profile."
        }
      ]
    },
    {
      id: "geekhunter",
      name: "GeekHunter (Empresas te encontram)",
      badge: "Brasil Tech",
      fields: [
        {
          field: "Cargo / Título Principal",
          pt: "Engenheira de Software Full Stack (TypeScript, React, Node.js, Python & AWS)",
          en: "Full Stack Software Engineer (TypeScript, React, Node.js, Python & AWS)"
        },
        {
          field: "Resumo Profissional / Bio",
          pt: "Engenheira de Software Full Stack com experiência em sistemas web em produção usando TypeScript, React, Node.js, PHP, Python, PostgreSQL e Cloud (AWS/Docker). Atuação ponta a ponta em arquitetura de APIs, Design Systems, pipelines CI/CD e automações com IA.",
          en: "Full Stack Software Engineer experienced in production web systems using TypeScript, React, Node.js, PHP, Python, PostgreSQL, and Cloud (AWS/Docker). End-to-end ownership across APIs, Design Systems, CI/CD, and AI automation."
        },
        {
          field: "Stack Principal & Tempo de Experiência",
          pt: "Principais: TypeScript, React, Node.js, JavaScript, SQL/PostgreSQL, REST APIs, Git/CI/CD | Complementares: Python, PHP, Docker, AWS, Redis, LLMs/RAG",
          en: "Primary: TypeScript, React, Node.js, JavaScript, SQL/PostgreSQL, REST APIs, Git/CI/CD | Secondary: Python, PHP, Docker, AWS, Redis, LLMs/RAG"
        },
        {
          field: "Experiência Profissional & Conquistas",
          pt: "Detalhe cada empresa com: contexto do produto, stack exata usada e 2–3 entregas concretas (ex.: integrações corporativas, Design System NPM, redução de retrabalho/erros).",
          en: "Detail each company with: product context, exact tech stack used, and 2–3 concrete deliverables (e.g., enterprise integrations, NPM Design System, reliability gains)."
        },
        {
          field: "Formação Acadêmica",
          pt: "Graduação em Tecnologia/Computação + Pós-graduação em andamento. Informe instituição, curso e ano de conclusão/previsão.",
          en: "Computer Science / Tech degree + Postgraduate studies. Include institution, degree title, and graduation/expected year."
        },
        {
          field: "Nível de Inglês",
          pt: "Avançado / Técnico (leitura de documentação, escrita assíncrona e conversação técnica para times internacionais).",
          en: "Advanced / Technical English (documentation, async written communication, and technical interviews)."
        },
        {
          field: "Modelo de Trabalho & Regime",
          pt: "100% Remoto (ou Híbrido em Belo Horizonte, MG) | Aberta a PJ e CLT.",
          en: "100% Remote (or Hybrid in Belo Horizonte, MG) | Open to PJ (B2B) and CLT."
        },
        {
          field: "Pretensão Salarial",
          pt: "Informe faixa realista separando CLT e PJ (use o Comparador Salarial na aba Evidências & Estratégia para calibrar líquido equivalente).",
          en: "Provide a realistic range separating CLT and PJ (use the Salary Comparator in the Evidence & Strategy tab to calibrate net equivalents)."
        },
        {
          field: "Disponibilidade / Aviso Prévio",
          pt: "Imediata ou 15–30 dias (responda convites em até 24h na GeekHunter para manter o ranking alto no algoritmo).",
          en: "Immediate or 15–30 days notice (reply to invites within 24h on GeekHunter to keep your algorithm ranking high)."
        },
        {
          field: "Links Obrigatórios",
          pt: "GitHub atualizado (com READMEs claros), LinkedIn e Portfólio em produção.",
          en: "Updated GitHub (with clear READMEs), LinkedIn, and live Portfolio URL."
        }
      ]
    },
    {
      id: "revelo",
      name: "Revelo (Recrutamento Ativo — EUA/LATAM)",
      badge: "USD Remoto",
      fields: [
        {
          field: "Primary Role & Target Titles",
          pt: "Engenheira de Software Full Stack / Engenheira Backend / Engenheira de IA Aplicada",
          en: "Full Stack Software Engineer / Backend Engineer / AI Application Engineer"
        },
        {
          field: "Headline / Tagline",
          pt: "Engenheira Full Stack & IA Aplicada · TypeScript, React, Node.js, Python, PostgreSQL, AWS · Brasil (UTC-3)",
          en: "Full Stack & Applied AI Engineer · TypeScript, React, Node.js, Python, PostgreSQL, AWS · Brazil (UTC-3)"
        },
        {
          field: "Professional Summary / Bio",
          pt: "Engenheira Full Stack orientada a produto com vivência em aplicações web em produção, APIs REST, integrações corporativas, Cloud (AWS/Docker) e workflows com LLMs. Acostumada a documentação técnica, code reviews e colaboração assíncrona.",
          en: "Product-minded Full Stack Engineer with production experience in scalable web apps, REST APIs, enterprise integrations, Cloud (AWS/Docker), and LLM workflows. Strong ownership, clean code reviews, and async collaboration."
        },
        {
          field: "Core Tech Stack & Proficiency",
          pt: "Especialista/Forte: TypeScript, JavaScript, React, Node.js, PostgreSQL, REST APIs, Git/CI/CD | Proficiente: Python, PHP, Docker, AWS, Redis, LLMs/RAG",
          en: "Strong: TypeScript, JavaScript, React, Node.js, PostgreSQL, REST APIs, Git/CI/CD | Proficient: Python, PHP, Docker, AWS, Redis, LLMs/RAG"
        },
        {
          field: "Work Experience & Impact",
          pt: "Destaque sistemas em produção, decisões arquiteturais, métricas reais (tempo economizado, estabilidade, adoção) e trabalho em equipe multifuncional.",
          en: "Highlight production systems, architectural decisions, measurable impact (latency, automation hours saved, adoption), and cross-functional collaboration."
        },
        {
          field: "English Level & Timezone Overlap",
          pt: "Inglês Avançado/Técnico (faça 2–3 treinos no Simulador de Áudio antes do assessment da Revelo) · Fuso UTC-3 com 4–6h de overlap diário com EUA (EST/CST).",
          en: "Advanced / Fluent Technical English · Based in Brazil (UTC-3) with 4–6 hours daily overlap with US EST/CST teams."
        },
        {
          field: "Work Authorization & Contract Type",
          pt: "Residente no Brasil — pronta para atuar como Contractor Internacional (PJ/Deel/EOR), sem necessidade de visto de trabalho nos EUA.",
          en: "Based in Brazil — ready to work as an Independent International Contractor (PJ/EOR/Deel) with no US visa sponsorship required."
        },
        {
          field: "Expected Compensation (USD/mês)",
          pt: "Defina faixa mensal em USD compatível com Pleno/Sênior LATAM (ex.: US$ 3.500 – US$ 5.500/mês conforme escopo e senioridade).",
          en: "Set a realistic monthly USD range for LATAM Mid/Senior roles (e.g., $3,500 – $5,500/month depending on scope and seniority)."
        },
        {
          field: "Availability / Notice Period",
          pt: "Disponibilidade em 15–30 dias (ou imediata), dedicação integral (40h/semana).",
          en: "Available within 15–30 days (or immediate), full-time (40h/week)."
        },
        {
          field: "Links & Resume",
          pt: "Suba o currículo ATS em Inglês (1–2 páginas), GitHub, LinkedIn e Portfólio.",
          en: "Upload English ATS Resume (1–2 pages), GitHub, LinkedIn, and Portfolio."
        }
      ]
    },
    {
      id: "hired",
      name: "Hired (Empresas se candidatam a você)",
      badge: "Salário Visível",
      fields: [
        {
          field: "Desired Roles & Seniority",
          pt: "Full Stack Engineer, Software Engineer, Backend Engineer, Forward Deployed Engineer (FDE), AI Application Engineer (Pleno / Sênior)",
          en: "Full Stack Engineer, Software Engineer, Backend Engineer, Forward Deployed Engineer (FDE), AI Application Engineer (Mid / Senior)"
        },
        {
          field: "Short Pitch / Bio",
          pt: "Engenheira Full Stack & IA com visão de produto que entrega aplicações web confiáveis, integrações de APIs e pipelines com LLMs de ponta a ponta.",
          en: "Product-minded Full Stack & AI Engineer who ships reliable web apps, API integrations, and LLM workflows end-to-end."
        },
        {
          field: "Top Skills & Languages",
          pt: "TypeScript, React, Node.js, Python, PostgreSQL, AWS, Docker, CI/CD, System Design, LLMs/RAG",
          en: "TypeScript, React, Node.js, Python, PostgreSQL, AWS, Docker, CI/CD, System Design, LLMs/RAG"
        },
        {
          field: "Location & Remote Preference",
          pt: "100% Remoto — América Latina / Brasil (fuso UTC-3 com sobreposição total ao horário comercial dos EUA).",
          en: "100% Remote — LATAM / Brazil (UTC-3 with full US East/Central timezone overlap)."
        },
        {
          field: "Work Authorization / Visa",
          pt: "Contractor Internacional a partir do Brasil (sem necessidade de patrocínio de visto).",
          en: "Remote International Contractor from Brazil (no visa sponsorship required)."
        },
        {
          field: "Expected Salary / Rate",
          pt: "Anual em USD (ex.: US$ 48k – US$ 72k/ano para contractor remoto LATAM) — ajuste conforme nível da vaga.",
          en: "Annual USD expectation (e.g., $48k – $72k/year for LATAM remote contractor) — adjust by seniority."
        },
        {
          field: "Experience & Education Highlights",
          pt: "Preencha cargos, datas exatas, stack por experiência e formação acadêmica alinhadas 1:1 com o currículo ATS em inglês.",
          en: "Fill roles, exact dates, tech stack per role, and education aligned 1:1 with your English ATS resume."
        },
        {
          field: "Links (GitHub, LinkedIn, Portfolio)",
          pt: "Inclua os 3 links ativos; empresas na Hired revisam projetos reais no GitHub antes de enviar proposta de entrevista.",
          en: "Include all 3 live links; Hired companies review real GitHub projects before sending interview requests."
        }
      ]
    },
    {
      id: "andela",
      name: "Andela (LATAM → Empresas Americanas)",
      badge: "Global",
      fields: [
        {
          field: "Primary Specialization",
          pt: "Engenharia de Software Full Stack (TypeScript / React / Node.js) + IA Aplicada & Cloud",
          en: "Full Stack Software Engineering (TypeScript / React / Node.js) + Applied AI & Cloud"
        },
        {
          field: "Professional Summary",
          pt: "Engenheira de Software focada em sistemas web escaláveis, APIs resilientes, bancos relacionais e integrações com IA/Cloud. Forte autonomia em ambientes remotos distribuídos.",
          en: "Software Engineer specializing in scalable web systems, resilient APIs, relational databases, and Cloud/AI integrations. High autonomy in distributed remote teams."
        },
        {
          field: "Core Technical Stack",
          pt: "TypeScript, JavaScript, React, Node.js, Python, PostgreSQL, Redis, Docker, AWS, GitHub Actions, REST APIs",
          en: "TypeScript, JavaScript, React, Node.js, Python, PostgreSQL, Redis, Docker, AWS, GitHub Actions, REST APIs"
        },
        {
          field: "Key Project / Production Impact",
          pt: "Descreva 1–2 sistemas em produção (arquitetura, volume/usuários, decisões técnicas e resultado concreto).",
          en: "Describe 1–2 production systems (architecture, scale/users, technical trade-offs, and measurable outcome)."
        },
        {
          field: "English & Communication",
          pt: "Inglês Técnico Avançado — pronta para daily standups, RFCs, code reviews e demos com stakeholders em inglês.",
          en: "Advanced Technical English — comfortable with daily standups, RFCs, code reviews, and stakeholder demos."
        },
        {
          field: "Timezone & Availability",
          pt: "Brasil (UTC-3) · Tempo integral (40h/semana) · Sobreposição de 4–6h com US East/Central.",
          en: "Brazil (UTC-3) · Full-time (40h/week) · 4–6h daily overlap with US East/Central."
        },
        {
          field: "Expected Monthly Rate (USD)",
          pt: "Informe expectativa mensal em USD (ex.: US$ 3.500 – US$ 5.500/mês) para contratos de longo prazo.",
          en: "State monthly USD rate (e.g., $3,500 – $5,500/month) for long-term client engagements."
        },
        {
          field: "Assessment Prep Checklist",
          pt: "Antes do screening técnico: revise algoritmos, System Design no StudyFlow e faça 3 rodadas de áudio em inglês no Simulador.",
          en: "Before technical screening: review algorithms, System Design in StudyFlow, and complete 3 English audio mock rounds."
        },
        {
          field: "Links & Resume",
          pt: "Currículo ATS em Inglês + GitHub + LinkedIn + Portfólio.",
          en: "English ATS Resume + GitHub + LinkedIn + Portfolio."
        }
      ]
    },
    {
      id: "cord",
      name: "Cord (Fale direto com CTO / Hiring Manager)",
      badge: "Sem Triagem RH",
      fields: [
        {
          field: "Headline / Positioning",
          pt: "Engenheira Full Stack & IA Aplicada · TypeScript / React / Node / Python / AWS · Brasil (UTC-3)",
          en: "Full Stack & Applied AI Engineer · TypeScript / React / Node / Python / AWS · Brazil (UTC-3)"
        },
        {
          field: "Bio / About Me",
          pt: "Engenheira Full Stack orientada a produto. Construo aplicações web em produção, APIs escaláveis e fluxos de IA com foco em velocidade com qualidade (testes, CI/CD e observabilidade).",
          en: "Product-minded Full Stack Engineer shipping production web apps, scalable APIs, and applied AI workflows with strong engineering discipline (testing, CI/CD, observability)."
        },
        {
          field: "Core Skills & Ideal Role",
          pt: "Skills: TypeScript, React, Node.js, Python, PostgreSQL, AWS, Docker, LLMs | Papel ideal: Full Stack, Backend, AI Engineer ou FDE em startups/scale-ups remotas.",
          en: "Skills: TypeScript, React, Node.js, Python, PostgreSQL, AWS, Docker, LLMs | Ideal role: Full Stack, Backend, AI Engineer, or FDE at remote startups/scale-ups."
        },
        {
          field: "Location, Timezone & Work Auth",
          pt: "Remoto do Brasil (UTC-3) — sobreposição com EUA e tarde da Europa (UK/CET). Contratação via PJ/Contractor/EOR sem visto.",
          en: "Remote from Brazil (UTC-3) — overlaps with US and EU/UK afternoons. Contractor/EOR ready, no visa needed."
        },
        {
          field: "Salary / Rate Expectation",
          pt: "Faixa transparente em USD ou GBP/EUR conforme mercado da empresa (pesquise o budget listado na vaga da Cord).",
          en: "Transparent USD or GBP/EUR range aligned with the salary band shown on Cord."
        },
        {
          field: "Direct Message Template (CTO / Hiring Manager)",
          pt: "Olá {{name}}, vi que o time está escalando a plataforma da {{company}}. Sou Engenheira Full Stack & IA (TypeScript, React, Node.js, Python, AWS) no Brasil (UTC-3). Recentemente construí aplicações SaaS em produção e fluxos com LLMs — adoraria conversar 15 min sobre como posso ajudar o time a entregar mais rápido.",
          en: "Hi {{name}}, I saw your team is scaling {{company}}'s platform. I'm a Full Stack & AI Engineer (TypeScript, React, Node.js, Python, AWS) based in Brazil (UTC-3, full US/UK overlap). Recently built production SaaS & LLM workflows — would love to share how I can help ship faster. Open to a quick 15-min chat?"
        },
        {
          field: "Follow-up Curto (após 4–5 dias)",
          pt: "Oi {{name}}, passando só para retomar minha mensagem anterior sobre a vaga na {{company}}. Se fizer sentido, posso compartilhar um resumo rápido de um case técnico relevante para a stack de vocês.",
          en: "Hi {{name}}, quick follow-up on my note about the engineering role at {{company}}. Happy to share a brief walkthrough of a relevant production project if helpful!"
        }
      ]
    },
    {
      id: "turing",
      name: "Turing (Projetos Remotos EUA)",
      badge: "Aprovação Técnica",
      fields: [
        {
          field: "Primary Role & Track",
          pt: "Full Stack Developer (React + Node.js/TypeScript) ou Backend & AI Application Engineer",
          en: "Full Stack Developer (React + Node.js/TypeScript) or Backend & AI Application Engineer"
        },
        {
          field: "Profile Bio / Summary",
          pt: "Engenheira Full Stack com base sólida em backend, cloud e integração de IA. Experiência em liderar features ponta a ponta — da arquitetura e APIs até CI/CD em produção.",
          en: "Full Stack Engineer with strong backend, cloud, and AI integration skills. Experienced in owning features from design docs and APIs to CI/CD production."
        },
        {
          field: "Core Tech Stack & Frameworks",
          pt: "TypeScript, React, Node.js, Python, PostgreSQL, Docker, AWS, REST APIs, GitHub Actions, LLMs/RAG",
          en: "TypeScript, React, Node.js, Python, PostgreSQL, Docker, AWS, REST APIs, GitHub Actions, LLMs/RAG"
        },
        {
          field: "Skill Quizzes Prioritários",
          pt: "Priorize nesta ordem: TypeScript, React, Node.js, JavaScript, SQL/PostgreSQL, Python e System Design.",
          en: "Prioritize in this order: TypeScript, React, Node.js, JavaScript, SQL/PostgreSQL, Python, and System Design."
        },
        {
          field: "Work Experience Highlights",
          pt: "Cadastre cada experiência com stack selecionada nas tags oficiais da Turing e bullets quantificados em inglês.",
          en: "Log each role using Turing's official skill tags and concise, impact-oriented English bullets."
        },
        {
          field: "English Level & US Overlap",
          pt: "Inglês Avançado · Brasil (UTC-3) com mínimo de 4–6h de sobreposição com US EST/PST.",
          en: "Advanced English · Brazil (UTC-3) with 4–6h daily overlap with US EST/PST."
        },
        {
          field: "Availability & Monthly Rate (USD)",
          pt: "Tempo integral (40h/semana), início em 2 semanas, taxa mensal em USD compatível com seu nível.",
          en: "Full-time (40h/week), 2-week availability, competitive monthly USD contractor rate."
        },
        {
          field: "Resume & Links",
          pt: "Anexe o currículo ATS em inglês (PDF limpo 1 coluna) + GitHub + LinkedIn.",
          en: "Upload clean single-column English ATS PDF resume + GitHub + LinkedIn."
        }
      ]
    },
    {
      id: "gupy",
      name: "Gupy (Empresas BR & Remotas)",
      badge: "ATS BR",
      fields: [
        {
          field: "Apresente-se / Resumo",
          pt: "Engenheira de Software Full Stack com experiência em TypeScript, React, Node.js, PHP, Python, PostgreSQL e Cloud (AWS/Docker). Atuo no desenvolvimento de sistemas web em produção, integrações de APIs, Design Systems e automação com IA.",
          en: "Full Stack Software Engineer experienced in TypeScript, React, Node.js, PHP, Python, PostgreSQL, and Cloud (AWS/Docker), building production web systems, APIs, Design Systems, and AI automation."
        },
        {
          field: "Objetivo Profissional",
          pt: "Atuar como Engenheira de Software Full Stack / Backend / IA Aplicada em times de produto com foco em qualidade de código, arquitetura escalável e entrega contínua.",
          en: "Contribute as a Full Stack / Backend / Applied AI Software Engineer in product teams focused on code quality, scalable architecture, and continuous delivery."
        },
        {
          field: "Experiências Profissionais (Regra de Ouro Gupy)",
          pt: "Revise sempre o preenchimento automático após subir o DOCX/PDF: use exatamente os mesmos cargos, empresas, datas e palavras-chave técnicas da vaga dentro das descrições.",
          en: "Always review auto-parsed fields after uploading your DOCX/PDF: match exact job titles, companies, dates, and technical keywords from the job description."
        },
        {
          field: "Formação Acadêmica & Cursos",
          pt: "Preencha graduação e pós-graduação separadamente nos campos estruturados (a Gupy usa esses campos como filtro eliminatório em algumas vagas).",
          en: "Fill undergraduate and postgraduate degrees in the structured education fields (Gupy uses them for automated screening filters)."
        },
        {
          field: "Habilidades / Palavras-chave ATS",
          pt: "TypeScript, JavaScript, React, Node.js, Python, PHP, PostgreSQL, SQL, REST APIs, Docker, AWS, Git, GitHub Actions, CI/CD, Testes Automatizados, System Design, IA Generativa",
          en: "TypeScript, JavaScript, React, Node.js, Python, PHP, PostgreSQL, SQL, REST APIs, Docker, AWS, Git, GitHub Actions, CI/CD, Automated Testing, System Design, Generative AI"
        },
        {
          field: "Idiomas",
          pt: "Inglês: Avançado (leitura, escrita e conversação técnica) · Espanhol: Básico/Intermediário.",
          en: "English: Advanced (reading, writing, technical speaking) · Spanish: Basic/Intermediate."
        },
        {
          field: "Pretensão Salarial & Regime",
          pt: "Informe um valor objetivo compatível com o cargo (CLT ou PJ) e deixe claro na observação se está aberta a negociação conforme benefícios.",
          en: "Enter an objective salary figure matching the role (CLT or PJ) and note openness to discuss total compensation."
        },
        {
          field: "Modalidade & Disponibilidade",
          pt: "100% Remoto (ou Híbrido em Belo Horizonte/MG) · Disponibilidade imediata ou aviso prévio de 15–30 dias.",
          en: "100% Remote (or Hybrid in Belo Horizonte/MG) · Immediate or 15–30 days notice."
        },
        {
          field: "Pergunta: Por que quer trabalhar aqui?",
          pt: "Acompanho o impacto da {{empresa}} no setor e me identifico com o desafio técnico de escalar produtos digitais confiáveis. Minha experiência com Full Stack, integrações e automação se conecta diretamente com a stack da vaga.",
          en: "I admire {{company}}'s product impact and the technical challenge of scaling reliable digital platforms. My background in Full Stack engineering, APIs, and automation aligns directly with this role."
        },
        {
          field: "Links (LinkedIn, GitHub, Portfólio)",
          pt: "Preencha sempre os campos de URL completos com https:// — recrutadores clicam direto no GitHub e Portfólio pela triagem da Gupy.",
          en: "Always include full https:// URLs for LinkedIn, GitHub, and Portfolio."
        }
      ]
    },
    {
      id: "ats_direct",
      name: "Greenhouse / Lever / Wellfound (Direto)",
      badge: "Internacional",
      fields: [
        {
          field: "Work Authorization / Visa Sponsorship",
          pt: "Baseada no Brasil (UTC-3). Pronta para atuar como Contractor Internacional (PJ/Deel/EOR), sem necessidade de patrocínio de visto.",
          en: "Based in Brazil (UTC-3). Ready to work as an independent international contractor (PJ/EOR/Deel) — no visa sponsorship required."
        },
        {
          field: "Timezone & Remote Overlap",
          pt: "América/São_Paulo (UTC-3) — 4 a 6 horas de sobreposição diária com horários US East/Central e tarde da Europa.",
          en: "America/Sao_Paulo (UTC-3) — 4 to 6 hours of daily overlap with US East/Central and EU afternoon hours."
        },
        {
          field: "Cover Note / Why this company?",
          pt: "Sou Engenheira de Software Full Stack & IA (TypeScript, React, Node.js, Python, PostgreSQL, AWS) focada em entregar produtos em produção com qualidade e autonomia. A stack e o desafio da {{company}} combinam diretamente com minha experiência construindo aplicações web escaláveis e fluxos com IA.",
          en: "I'm a Full Stack & Applied AI Engineer (TypeScript, React, Node.js, Python, PostgreSQL, AWS) focused on shipping reliable production software with high ownership. {{company}}'s stack and product challenges align closely with my experience building scalable web apps and LLM workflows."
        },
        {
          field: "Expected Compensation",
          pt: "Aberta a discutir conforme o budget da vaga para LATAM (faixa de referência: US$ 4.000 – US$ 6.000/mês Contractor ou R$ 10k – R$ 15k PJ/CLT).",
          en: "Open to aligning with the budgeted range for LATAM contractors (reference range: $4,000 – $6,000/month depending on scope and equity/benefits)."
        },
        {
          field: "Notice Period / Earliest Start Date",
          pt: "Disponível para início em 15 a 30 dias (ou imediato conforme alinhamento).",
          en: "Available to start within 2–4 weeks (or earlier if needed)."
        },
        {
          field: "Portfolio / GitHub / LinkedIn",
          pt: "Sempre cole os links completos do GitHub, Portfólio ao vivo e LinkedIn; em Greenhouse/Lever eles são os primeiros itens que o Engineering Manager abre.",
          en: "Always paste full links to GitHub, live Portfolio, and LinkedIn — Engineering Managers open these first in Greenhouse/Lever."
        }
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
  // 1. Guia Campo-a-Campo na aba Cadastros (Bilíngue PT-BR / EN + todos os campos)
  // ---------------------------------------------------------------------------
  function renderPlatformGuides() {
    const mount = document.getElementById("platformGuidesMount");
    if (!mount) return;
    const selectedId = mount.dataset.selectedGuide || "linkedin";
    const selectedLang = mount.dataset.guideLang || "both"; // "pt" | "en" | "both"
    const guide = PLATFORM_GUIDES.find((g) => g.id === selectedId) || PLATFORM_GUIDES[0];

    mount.innerHTML = `
      <div class="card" style="margin-bottom:16px">
        <div class="cv-versions-head">
          <div>
            <h2 class="card-title">Guia campo-a-campo para preencher cada site (PT-BR &amp; English)</h2>
            <p class="card-sub">Todos os campos reais de cadastro com versão em Português e Inglês prontos para copiar e colar.</p>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span class="dev-pill rose">${esc(guide.badge)} · ${guide.fields.length} campos</span>
            <div class="facet-chips" role="group" aria-label="Idioma do guia">
              <button type="button" class="chip ${selectedLang === "pt" ? "active" : ""}" data-guide-lang="pt">🇧🇷 PT-BR</button>
              <button type="button" class="chip ${selectedLang === "en" ? "active" : ""}" data-guide-lang="en">🇺🇸 English</button>
              <button type="button" class="chip ${selectedLang === "both" ? "active" : ""}" data-guide-lang="both">🌐 Ambos</button>
            </div>
          </div>
        </div>
        <div class="facet-chips" style="margin:10px 0 12px">
          ${PLATFORM_GUIDES.map(
            (g) => `<button type="button" class="chip ${g.id === guide.id ? "active" : ""}" data-guide-id="${esc(g.id)}">${esc(g.name.split(" (")[0])} (${g.fields.length})</button>`
          ).join("")}
        </div>
        <div>
          ${guide.fields
            .map(
              (f, idx) => `
            <div class="guide-field-row" style="align-items:flex-start">
              <div class="guide-field-name">${esc(f.field)}</div>
              <div style="display:flex;flex-direction:column;gap:8px;flex:1;min-width:0">
                ${
                  selectedLang === "pt" || selectedLang === "both"
                    ? `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
                        <div style="white-space:pre-wrap;font-size:13px;color:var(--text-2);flex:1"><strong style="font-size:11px;color:var(--sage);text-transform:uppercase;letter-spacing:.04em">PT-BR</strong><br>${esc(f.pt)}</div>
                        <button type="button" class="btn btn-ghost btn-sm" data-copy-guide="${idx}" data-copy-lang="pt">Copiar PT</button>
                      </div>`
                    : ""
                }
                ${
                  selectedLang === "en" || selectedLang === "both"
                    ? `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;${selectedLang === "both" ? "padding-top:6px;border-top:1px dashed var(--border)" : ""}">
                        <div style="white-space:pre-wrap;font-size:13px;color:var(--text-2);flex:1"><strong style="font-size:11px;color:var(--accent);text-transform:uppercase;letter-spacing:.04em">EN</strong><br>${esc(f.en)}</div>
                        <button type="button" class="btn btn-ghost btn-sm" data-copy-guide="${idx}" data-copy-lang="en">Copiar EN</button>
                      </div>`
                    : ""
                }
              </div>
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

    mount.querySelectorAll("[data-guide-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        mount.dataset.guideLang = btn.getAttribute("data-guide-lang");
        renderPlatformGuides();
      });
    });

    mount.querySelectorAll("[data-copy-guide]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-copy-guide"));
        const lang = btn.getAttribute("data-copy-lang") || "pt";
        const item = guide.fields[idx];
        if (item && item[lang]) {
          copyText(item[lang], `Campo "${item.field}" (${lang.toUpperCase()}) copiado!`);
        }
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
