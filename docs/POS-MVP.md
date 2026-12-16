# FullFast — Evoluções Pós-MVP (`feat/pos-mvp`)

Guia direto das **4 entregas de Pós-MVP** consolidadas na branch `feat/pos-mvp`, implementadas sem alterar nenhuma linha do código de produção do Back-end Java (`back-end/api/src/main/`) nem do `compose.yaml` principal da `main`.

---

## 1. Ampliação dos Security Gates (CI/CD DevSecOps)

**O que é**
Pipeline automatizado de segurança em `.github/workflows/security-gates.yml` (+ calibração em `.gitleaks.toml`) com **4 portões independentes** executados em paralelo no GitHub Actions:

1. **Policy & Hardening Gate:** bloqueia `.env` reais e chaves privadas (`id_ed25519`, `id_rsa`, `.pem`, `.key`) no Git, valida `USER fullfast` e `HEALTHCHECK` no `back-end/api/Dockerfile` e impede segredos preenchidos em `.env.example`.
2. **Secret Scanning (Gitleaks):** varre a árvore de arquivos em busca de tokens e credenciais vazadas, gerando artefato JSON auditável (`security-gitleaks-report`) com `.gitleaks.toml` eliminando falso positivo de `JWT_SECRET=` vazio → `JWT_EXPIRATION_MS`.
3. **Dependency & CVE Scan (Trivy FS):** audita `back-end/api/pom.xml` e `front-end/package-lock.json` para vulnerabilidades `CRITICAL` e `HIGH` com correção disponível (`--ignore-unfixed`), bloqueando merges se houver CVE `CRITICAL`.
4. **Container & IaC Audit (Trivy Config + Hadolint):** inspeciona os 3 `Dockerfile`s e os arquivos `compose.yaml`, gerando resumo no *Job Summary* e artefatos baixáveis (`security-iac-audit-reports`).

**Como usar na prática**
- Roda automaticamente em todo `push` (`main`, `develop`, `feat/**`), em todo `pull_request` (`main`, `develop`) e toda segunda-feira às `06:00 UTC` (cron semanal).
- Também pode ser disparado sob demanda na aba **Actions → FullFast - Security Gates → Run workflow**.

**Regra de ouro**
- Nunca adicione exceções amplas no `.gitleaks.toml`: só permita falsos positivos cirúrgicos e documentados, e trate alertas `CRITICAL` do Trivy antes de dar merge na `main`.

---

## 2. Notificações de Deploy & Tratamento de Erros no Front-end

**O que é**
Central de notificações integrada à Navbar (`front-end/src/components/Navbar.jsx`), módulo utilitário (`front-end/src/utils/deployNotifications.js`) e resiliência a erros nas ações do painel (`front-end/src/pages/ProjectDetailsPage.jsx`):

- **Sininho de Notificações na Navbar:** mantém histórico das últimas 20 notificações de deploy no `localStorage`, com contador de não lidas, clique direto para abrir o projeto e botão *Limpar*.
- **Web Notifications API:** botão *Ativar* dentro do popover solicita permissão do navegador e dispara alerta nativo do sistema operacional quando um deploy termina (**Online** ou **Erro**), mesmo se o usuário estiver em outra aba.
- **Tratamento de erros (`try/catch` + `toast.error`):** cobre Deploy (incluindo `409 Conflict` quando já existe deploy em andamento), Rollback, Variáveis de Ambiente, Configurações e Excluir Projeto — fechando o modal corretamente e exibindo mensagem clara ao usuário em caso de falha.

**Como usar na prática**
1. Acesse o painel (`http://localhost:5173`) e clique no ícone de **sino** no canto superior direito.
2. Clique em **Ativar** para autorizar notificações nativas do navegador.
3. Dispare um deploy em qualquer projeto: ao concluir em **Online** ou **Erro**, o evento aparece no toast, na central do sininho e no alerta nativo do navegador.

**Regra de ouro**
- A permissão de notificação só é pedida quando o usuário clica explicitamente em *Ativar* (nunca via pop-up intrusivo no carregamento da página).

---

## 3. Observabilidade Opcional (Prometheus + Blackbox Exporter + Grafana)

**O que é**
Stack leve e isolada em `infra/observability/` para monitorar disponibilidade (UP/DOWN) e latência HTTP dos serviços do FullFast sem mexer no `compose.yaml` principal nem no código Java:

- **Blackbox Exporter (`prom/blackbox-exporter:v0.25.0`, limite 64 MB):** sonda a cada `10s` os endpoints `http://api:8080/api/health`, `http://api:8080/actuator/health` (PostgreSQL + Redis) e `http://frontend:5173`.
- **Prometheus (`prom/prometheus:v3.2.1`, limite 256 MB):** coleta as métricas das sondas e avalia regras em `infra/observability/alerts.yml` (`FullFastServiceDown` > 30s e `FullFastHighLatency` > 1s).
- **Grafana (`grafana/grafana:11.5.2`, limite 256 MB):** sobe com datasource Prometheus e o dashboard **FullFast — Disponibilidade & Latência** (`fullfast-overview.json`) já provisionados automaticamente.

**Como usar na prática**
Subir a aplicação junto com a stack de observabilidade:
```bash
docker compose -f compose.yaml -f infra/observability/compose.observability.yaml up -d
```
- **Grafana (Dashboard pronto):** http://localhost:3001 *(visualização direta habilitada; login admin padrão: `admin` / `fullfast` ou `GRAFANA_ADMIN_PASSWORD`)*
- **Prometheus (Métricas e Alertas):** http://localhost:9090

**Regra de ouro**
- Em máquinas de 8 GB de RAM, use essa stack apenas quando precisar demonstrar métricas e derrube tudo ao finalizar:
```bash
docker compose -f compose.yaml -f infra/observability/compose.observability.yaml down
```

---

## 4. Integração com Trello & Rastreabilidade de QA

**O que é**
Automação de governança entre Pull Requests do GitHub e o board da sprint no Trello:

- **Template de PR (`.github/PULL_REQUEST_TEMPLATE.md`):** padroniza descrição, link do card no Trello, tipo da mudança e checklist de QA + Security Gates em todo novo Pull Request.
- **Workflow de sincronização (`.github/workflows/trello-sync.yml`):** ao abrir ou encerrar/mergear um PR para `main` ou `develop`, extrai o link `https://trello.com/c/<cardId>` da descrição e publica automaticamente um comentário no card com número do PR, autor, status e link.

**Como usar na prática**
1. Em **Settings → Secrets and variables → Actions** no GitHub, cadastre `TRELLO_API_KEY` e `TRELLO_TOKEN`.
2. Ao abrir um PR usando o template, cole a URL do card Trello no campo **Card Trello**.
3. O workflow registra automaticamente a abertura e o merge no card.

**Regra de ouro**
- Se `TRELLO_API_KEY` / `TRELLO_TOKEN` não estiverem configurados (ou se o PR não citar card), o job finaliza verde em modo *standby* — nunca trava o merge da equipe.

---

## Itens mantidos para próxima fase (fora desta branch)

- **Autenticação reforçada / MFA:** depende de alterações no fluxo Spring Security + JWT da API.
- **Redução de privilégios do Execution Server:** evolução de Docker-in-Docker privilegiado para execução rootless/isolada em ambiente de produção (já mapeado automaticamente nos relatórios `DS-0002` / `DS-0004` do Trivy IaC).
