# Insights Aproveitados do `LinkedIn-Operacao-JobApply-Scraper` para o Career Studio

Documento de referência extraído antes da remoção do repositório clonado (`Lucasdfg07/LinkedIn-Operacao-JobApply-Scraper`). Contém os padrões arquiteturais e técnicas que valem incorporar nas próximas evoluções do **Career Studio** (sem depender de Selenium/automação agressiva que arrisca banimento no LinkedIn).

## 1. Descoberta Segura de Recrutadores via Google X-Ray (sem scraping no LinkedIn)
Em vez de automatizar navegação logada com Selenium, usar consultas X-Ray no Google (ou Serper API) para encontrar recrutadores e Hiring Managers por empresa-alvo e alimentar a aba **Recrutadores & Remotas**:
- **Brasil:** `site:linkedin.com/in ("Tech Recruiter" OR "Talent Acquisition" OR "Engineering Manager") "<Empresa>" ("Brasil" OR "Brazil")`
- **Internacional / FDE / AI:** `site:linkedin.com/in ("Technical Recruiter" OR "Engineering Manager" OR "Head of Engineering") "<Empresa>" ("Remote" OR "LATAM" OR "AI")`

## 2. Threshold de Aderência & Top Requisitos (`top_requisites`)
- Definir um **limiar mínimo configurável de aderência** (ex.: `65%`) antes de priorizar uma vaga no *Career Intelligence Dashboard* (evita gastar energia em vagas de baixa conversão).
- Agregar os **Top Requisitos** das vagas aplicadas/salvas para alimentar automaticamente o *Skill Gap Radar* e o *Portfolio Gap Engine*.

## 3. Funil de Outreach & Resiliência de Rate-Limit
- Rastrear o funil completo de contatos (`Descoberto → Convite enviado → Conectado → Respondeu → Indicação`) com taxa de resposta por template de mensagem.
- Detecção de limite/rate-limit com fallback e pausas humanizadas (já presente na extensão `auto-connect/`), mantendo ações sempre sob controle humano.

## 4. Regra Arquitetural de Preservação de Fallbacks (ADR-001)
- **Sempre somar novos coletores/seletores como fallback**, nunca remover um parser que ainda funciona em parte das fontes (especialmente relevante para Gupy, Greenhouse, Lever, Ashby e feeds de eventos/artigos).
- Em caso de erro/timeout numa fonte, manter reaproveitamento do cache anterior + registro de saúde da fonte para o futuro painel de observabilidade.
