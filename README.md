# Career Studio — Plataforma Completa de Emprego, Currículo ATS, Vagas & Entrevistas

O **Career Studio** é uma estação de trabalho completa para busca de emprego, adaptação de currículos **ATS-first**, acompanhamento de candidaturas, treino de entrevistas com áudio e integração em tempo real com o **StudyFlow** — feita sob medida para engenheiros(as) de software que buscam vagas no Brasil e no exterior (remoto em USD/EUR).

**App online:** https://ats-resume-generator-html-virid.vercel.app

---

## Principais Funcionalidades

### 1. Estúdio de Currículo ATS (`Adaptar com IA`, `Editar currículo`, `JSON`)
- **Estrutura Experience-First (1–2 páginas):** foco em Experiência Profissional com links clicáveis (LinkedIn, GitHub, Portfólio) e saída 100% legível por **Gupy, Greenhouse, Lever e Workday**.
- **3 Versões Estratégicas com 1 clique** (usando o mesmo histórico real):
  - **CV 01 — Full Stack & Backend Engineer** (Principal)
  - **CV 02 — Backend & AI Application / FDE Engineer**
  - **CV 03 — Cloud Software Engineer**
- **Adaptação com IA (Gemini):** ajusta palavras-chave e expande siglas naturalmente sem inventar experiências nem alterar contatos (`PROTECTED_FIELDS`).
- **Prévia A4 em tempo real + Exportação:** nota **ATS explicável**, contador de páginas, cópia HTML, impressão, **Word (`.docx`) nativo sem dependências externas** e **PDF A4**.
- **Kit Rápido de Candidatura:** análise de aderência antes de aplicar, texto pronto para *"Apresente-se"* (Gupy), mensagem curta para recrutador (PT/EN), LinkedIn Headline ATS e checklist interativo de 10 itens.

### 2. Vagas Reais & Atualização Diária + Manual (`Vagas`)
- **Coleta diária automática às 07:00 BRT** via GitHub Actions (`.github/workflows/daily-jobs-sync.yml`, com `continue-on-error` nas etapas secundárias para nunca bloquear a coleta de vagas).
- **Botão “Atualizar vagas” funcional na nuvem:** `api/jobs.js` executa coleta ao vivo na Vercel (`maxDuration: 60`, cooldown inteligente de 5 minutos em `/tmp` e `Cache-Control: no-store`).
- **Fontes reais verificadas (`data/job-sources.json`):** Greenhouse, Lever, Ashby, Gupy (incluindo empresas da lista de 42 100% remotas), Workable, Moodle.org, ProgramaThor, Himalayas, Remotive, Jobicy, Remote OK e comunidades GitHub (`backend-br`, `frontendbr`, `react-brasil`).
- **Filtro anti-fantasma e Radar 2027/2028 (`lib/job-quality.mjs`, `lib/jobs-filter.mjs`):** descarta bancos de talentos, links quebrados, vagas expiradas e duplicatas; reconhece e filtra cargos emergentes como **FDE (Forward Deployed Engineer)**, **Applied AI**, **Agentic Systems**, **LLM/RAG** e **MLOps**.

### 3. Simulador de Entrevistas com Áudio, Agenda & Prontidão Combinada (`Entrevistas & Áudio`)
- **Gravação de Áudio + Transcrição ao Vivo (EN & PT-BR):** grava sua voz pelo microfone (`MediaRecorder` + Web Speech API com `Permissions-Policy: microphone=(self)`), permite ouvir o áudio e analisa **palavras por minuto (WPM)**, **vícios de linguagem** (`um/like/tipo/né`), estrutura **STAR** e cobertura de vocabulário técnico (Inglês Técnico, FDE/IA, System Design verbal, Negociação USD).
- **Agenda de Entrevistas + Google Calendar:** cadastre entrevistas marcadas, adicione com 1 clique ao **Google Calendar** ou baixe o arquivo **`.ics`**.
- **Ponte Firebase em Tempo Real com o StudyFlow (`integrationBridge/{bridgeKey}`):**
  - Ao agendar uma entrevista aqui, o **StudyFlow** recebe os dados automaticamente e gera o **plano de revisão e módulos para estudar**.
  - O **StudyFlow** devolve sua **Prontidão de Estudos (%)**, que se soma ao seu desempenho no **Simulador de Áudio do ATS (%)** para exibir sua **Prontidão Combinada Real (%)**.

### 4. Recrutadores, LinkedIn Auto-Connect, 42 Remotas & Tendências (`Recrutadores & Remotas`)
- **Planilha de Recrutadores & LinkedIn Auto-Connect Pro:** importe linhas do Google Sheets/Excel ou CSV com URLs do LinkedIn, acompanhe status (`Na fila`, `Enviado`, `Conectado`, `Respondeu`), copie notas personalizadas com `{{nome}}` (PT/EN) e exporte a fila pronta para a extensão Chrome em `auto-connect/auto-connect`.
- **42 Empresas 100% Remotas:** diretório completo e pesquisável organizado por setor (Bancos/Pagamentos, Seguros/RH, Tecnologia, Indústria/Saúde/Energia e Educação) + acesso à curadoria de **+50 sites de vagas**.
- **Preenchimento Rápido da Extensão Currículo (`curriculo.html`):** formulário estruturado 1:1 com botão para puxar dados do currículo atual e copiar JSON completo.
- **Radar 2027/2028 (FDE & IA), Playbook Carreira Internacional (estilo Coders) & Guia Claude/IA:** estratégias de vagas para fora (USD, UTC-3 overlap, cold outreach) e links curados (`simplifica-claude-guia`, `AIMLInterviews`, `designed-to-scale`, `ai-job-search`).

### 5. Cadastros & Guia Campo-a-Campo (`Cadastros & Guias`)
- **35+ plataformas de recrutamento** (Brasil e Internacional), incluindo **GeekHunter**, **Revelo**, **Hired**, **Andela**, **Cord**, **Turing**, Wellfound, YC Work at a Startup, OpenAbroad, Globally Remote Jobs, Gupy, etc., com alerta automático quando seu portfólio fica mais novo que o cadastro.
- **Guia Campo-a-Campo pronto para copiar:** textos otimizados por campo para **LinkedIn** (Headline PT/EN, Sobre, Destaques, Open to Work, Skills), **GeekHunter**, **Revelo**, **Hired**, **Andela**, **Cord**, **Turing** e **Gupy**.

### 6. Candidaturas, Learning Hub, Ideias de Projetos, Eventos & Artigos
- **Candidaturas (`Candidaturas`):** funil completo com histórico de etapas, versão do CV usada, exportação CSV e **diagnóstico automático de conversão**.
- **Learning Hub (`Learning Hub`, `/api/study-plan`, `/api/learning-budget`):** cursos, certificações oficiais, matriz de evidência de skills em 4 níveis, roadmap com dependências e APIs para o **StudyFlow** e **Finance App**.
- **Ideias de Projetos (`Ideias de projetos`):** backlog automático e evolutivo (`v1 → v2 → v3`) baseado nas lacunas reais entre o mercado e seu portfólio.
- **Eventos Tech (`Eventos`) & Artigos Técnicos (`Artigos`):** curadoria diária de meetups/conferências (BH + Online) com Google Calendar e artigos de engenharia PT/EN.

### 7. Estética Dev Terrosa, Multilíngue & Nuvem
- **Visual Emprego / Dev Studio (Rosa & Verde Terroso):** tema claro/escuro/automático sem cara genérica de IA, com favicon temático de carreira.
- **Multilíngue (`web/i18n.js`):** alternador de interface **PT-BR / EN / ES** salvo no navegador.
- **Firebase Auth + Firestore (`web/cloud.js`, `firestore.rules`):** sincronização segura entre dispositivos e ponte em tempo real com o StudyFlow (funciona 100% offline/local sem login).

---

## Estrutura do Projeto

```text
ats-resume-generator-html/
├─ api/                        # 11 funções serverless na Vercel (dentro do limite Hobby de 12)
├─ data/                       # Currículos base, caches diários, fontes de vagas e plataformas
├─ lib/                        # Motor puro compartilhado (ATS score, DOCX, Gemini, vagas, learning)
├─ scripts/                    # Servidor local Express, PDF Playwright e coletores diários
├─ templates/                  # Template HTML + CSS A4 ATS-first
├─ web/                        # Frontend sem framework (app.js, i18n.js, interview-studio.js, career-hub.js, learning-hub.js, cloud.js)
├─ auto-connect/               # Extensão Chrome LinkedIn Auto-Connect Pro (Manifest V3)
├─ tests/                      # Suíte node:test (60 testes unitários)
├─ firestore.rules             # Regras de segurança por usuário + ponte integrationBridge
└─ vercel.json                 # Rotas, rewrites, includeFiles, maxDuration e headers OWASP
```

---

## Como Rodar Localmente

Requisitos: **Node.js 20+** e **npm**.

```bash
npm install
npm run server      # Inicia em http://localhost:3000
npm test            # Roda os 60 testes unitários (node --test)
```

### Comandos Disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run server` | Inicia o Career Studio localmente (`http://localhost:3000`) |
| `npm run build` | Gera `dist/cv.html` a partir de `data/resume.json` |
| `npm run pdf` | Exporta `dist/cv.pdf` em A4 via Playwright |
| `npm run optimize` | Adapta `data/resume.json` para `data/job-description.txt` com Gemini |
| `npm run jobs` | Atualiza `data/jobs-cache.json` manualmente |
| `npm run sync` | Sincroniza o currículo base com o portfólio no GitHub |
| `npm test` | Executa toda a suíte de testes unitários |

---

## Variáveis de Ambiente

| Variável | Onde | Finalidade |
| --- | --- | --- |
| `GEMINI_API_KEY` | `.env` / Vercel | Chave padrão para adaptação de currículo e geração de ideias |
| `GEMINI_MODELS` | opcional | Lista de modelos com fallback (separados por vírgula) |
| `JOBS_MAX_AGE_DAYS` | opcional | Idade máxima das vagas em dias (padrão `30`) |
| `GITHUB_TOKEN` | opcional | Limite ampliado na API do GitHub (automático no GitHub Actions) |
| `CRON_SECRET` | opcional | Token para forçar coleta ignorando cooldown de 5 min |
| `STUDYFLOW_ORIGIN` / `FINANCE_APP_ORIGIN` | opcional | Origens adicionais permitidas no CORS das APIs de integração |
