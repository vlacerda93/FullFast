# 🚀 FullFast — Plataforma de Deploy e Automação de Infraestrutura (Terabits)

> **Do código ao ar em minutos.** Plataforma *self-service* (estilo Vercel/Render) desenvolvida sob medida para pequenas e médias empresas, eliminando intervenções manuais via SSH e reduzindo custos operacionais com tecnologias *open-source*.

![Status](https://img.shields.io/badge/Status-Etapas%20Finais%20%7C%20Pronto%20para%20Execu%C3%A7%C3%A3o-198754)
![Branch](https://img.shields.io/badge/Stack-Node.js%20%2B%20NestJS%20%2B%20React-0F5132)
![Docker](https://img.shields.io/badge/Docker-Multi--Stage%20%7C%20Non--Root-2496ED?logo=docker&logoColor=white)
![CI/CD](https://img.shields.io/badge/CI%2FCD-GitHub%20Actions%20%2B%20GHCR-2088FF?logo=github-actions&logoColor=white)
![DevSecOps](https://img.shields.io/badge/DevSecOps-Semgrep%20%2B%20Trivy%20%2B%20AES--256--GCM-C8961E)

> **📌 Nota sobre esta branch (`poc/backend-node`):** esta é a versão funcional ponta a ponta em **Node.js (NestJS + Prisma + React/Vite)**, construída para validar toda a arquitetura DevOps, segurança, CI/CD e deploy real em execução local a custo zero. O projeto encontra-se nas **etapas finais de acabamento e pronto para execução e demonstração**.

---

## 📋 Sobre o Projeto

Desenvolvido como Projeto Integrador na etapa final da formação **DevOps (FAP 2026 / Aponti Academy — Porto Digital)**, este repositório contém a implementação funcional da **Plataforma FullFast (Terabits)**.

O objetivo central é substituir processos manuais e fragmentados de publicação por um ciclo automatizado e seguro, permitindo que desenvolvedores publiquem, monitorem logs e realizem *rollbacks* de aplicações diretamente por uma interface web, sem necessidade de acesso direto ao servidor.

### 🎯 Cenário Anterior vs. Solução Entregue

| Dimensão | Cenário Anterior | Com o FullFast |
| :--- | :--- | :--- |
| **Acesso ao Servidor** | Manual via SSH (restrito a perfis técnicos) | Interface Web intuitiva (zero acesso SSH manual à VPS) |
| **Fluxo de Deploy** | Manual e propenso a erro humano | Pipeline automatizada (Testes → Build → GHCR → Deploy) |
| **Rollback** | Complexo, exigindo recriação manual do ambiente | **Rollback em 1 clique** usando tags imutáveis no GHCR |
| **Segredos / `.env`** | Variáveis gerenciadas manualmente em texto puro | **AES-256-GCM** no banco + envio via **SFTP (`chmod 600`)** + `--env-file` |
| **Infraestrutura** | Custo alto ou dependência de nuvem paga | **Custo Zero no MVP** via VPS Linux simulada em Docker (DinD + OpenSSH) |

---

## 🏗️ Arquitetura e Fluxo do Motor de Deploy

Para garantir eficiência máxima e custo zero de nuvem durante o MVP, a arquitetura delega o processamento pesado de *build* e testes para o **GitHub Actions** e simula um ambiente de produção real utilizando um contêiner Linux com **OpenSSH endurecido + Docker Engine** rodando localmente.

```mermaid
graph LR
    A[Frontend Web<br/>React + Vite] -->|1. Dispara Deploy| B[API Backend<br/>NestJS + Prisma]
    B -->|2. Criptografa .env<br/>& Aloca Porta 4000-4020| C[(PostgreSQL 16)]
    B -->|3. workflow_dispatch| D[GitHub Actions]
    D -->|4. Testes & Build OCI| E[GHCR<br/>Container Registry]
    B -->|5. Polling de Status| D
    B -->|6. SFTP .env chmod 600<br/>& Comandos SSH| F[Execution Server<br/>Docker + OpenSSH]
    E -->|7. docker pull| F
    F -->|8. App Online| G((localhost:Porta))
```

---

## ✅ O que já está implementado e validado

### 1. Backend API (`backend/`) — NestJS + Prisma + PostgreSQL
- **Autenticação & Acesso:** registro/login com **JWT**, fluxo **GitHub OAuth** (`/auth/github` e callback) e base de **RBAC** (`RolesGuard`).
- **Gestão de Aplicações:** CRUD completo, geração de slug, alocação automática de portas na faixa `4000–4020` e validações de DTO (`ValidationPipe`).
- **Cofre de Variáveis de Ambiente:** criptografia autenticada **AES-256-GCM** (IV único de 12 bytes + `authTag` de 16 bytes validada), mascaramento na API e arquitetura desacoplada pronta para migrar para HashiCorp Vault.
- **Motor de Deploy, Rollback & Logs:** disparo via `workflow_dispatch`, acompanhamento de status (`QUEUED → BUILDING → DEPLOYING → ONLINE / COMPLETED / FAILED`), **rollback em 1 clique** em transação atômica e leitura de logs (`docker logs --tail`) pela API.
- **Documentação & Saúde:** Swagger interativo em `/docs` e endpoint de sanidade em `GET /health`.
- **Containerização Produção-Ready:** `backend/Dockerfile` **multi-stage** (`node:20-alpine` com OpenSSL para Prisma), rodando como **usuário não-root (`USER node`)**, com `backend/.dockerignore` e migrations automáticas no boot.

### 2. Frontend Web (`frontend/`) — React + Vite + Nginx (Docker Non-Root)
- Telas de Login (JWT + GitHub OAuth), Dashboard de aplicações, Cadastro de novo projeto e Detalhes da aplicação (variáveis `.env`, histórico de deploys, rollback em 1 clique e visualizador de logs).
- **Containerização Produção-Ready:** `frontend/Dockerfile` **multi-stage** (`node:22-alpine` → `nginxinc/nginx-unprivileged:1.27-alpine` não-root na porta `8080`), com `nginx.conf` (gzip, headers de segurança, `/healthz` e fallback SPA para React Router).

### 3. Infraestrutura & App de Demonstração (`database/`, `infra/execution-server/`, `demo-app/`)
- **Banco PostgreSQL (`database/docker-compose.yml`):** `postgres:16-alpine` com volume persistente, `healthcheck` (`pg_isready`) e limite enxuto de memória (`mem_limit: 256m`).
- **Execution Server (`infra/execution-server/`):** VPS simulada com Docker-in-Docker + OpenSSH endurecido (`PermitRootLogin no`, `PasswordAuthentication no`, apenas chave pública `ed25519`, `internal-sftp`, bloqueio de forwarding, `LogLevel VERBOSE`), rede isolada `fullfast-net` e `entrypoint.sh` idempotente.
- **Demo App (`demo-app/`):** aplicação Node.js pronta com `Dockerfile`, testes automatizados e pipeline de publicação no GHCR para demonstração ao vivo.

### 4. CI/CD, Qualidade e DevSecOps (`.github/workflows/ci-fullfast.yml`)
- **Frontend CI:** lint com **Oxlint** + build de produção Vite.
- **Backend E2E CI:** serviço **PostgreSQL 16** real, `prisma migrate deploy`, healthcheck com `curl` e suíte de **12 testes integrados (`T01` a `T12`)** — validados **12/12 aprovados (0 falhas)** inclusive rodando diretamente contra a imagem Docker.
- **DevSecOps:** **Semgrep (SAST)** com regras `p/typescript`, `p/react` e `p/owasp-top-ten`, **Trivy** (`vuln, misconfig, secret`) e validação de build Docker multi-stage no CI.

---

## ⚡ Como Executar (Pronto para Rodar)

### Pré-requisitos
- Docker e Docker Compose
- Node.js 20+ (apenas para rodar o frontend localmente ou a suíte de testes E2E)

### 1. Clonar e entrar na branch
```bash
git clone https://github.com/vlacerda93/FullFast.git
cd FullFast
git checkout poc/backend-node
```

### 2. Configurar variáveis de ambiente
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
> Ajuste em `backend/.env` a `DATABASE_URL` (porta `5433` por padrão do `database/.env`), `JWT_SECRET` e `ENCRYPTION_KEY` (64 caracteres hexadecimais).

### 3. Subir a stack completa integrada (Postgres + Backend + Frontend) com 1 comando
```bash
docker compose up -d --build
```

Todos os serviços sobem com `healthcheck` e limites enxutos de memória (~90 MiB de RAM ao todo):
- **Frontend Web:** `http://localhost:5173`
- **Backend API (`/health`):** `http://localhost:3001/health`
- **Swagger:** `http://localhost:3001/docs`

### 4. Executar a suíte de testes integrados (12 testes E2E)
```bash
cd backend && npm run test:integration
```

### 5. (Opcional) Subir o Execution Server (VPS simulada com SSH/SFTP + Docker)
```bash
cd infra/execution-server && docker compose up -d
```

### 6. Encerrar o ambiente após os testes (liberar RAM)
```bash
docker compose down
```

---

## 🗺️ Etapas Finais e Visão Pós-MVP

O motor principal, o ambiente integrado em Docker Compose (`Postgres + Backend + Frontend`), a segurança de segredos e os testes integrados já estão operacionais. Como polimento final e evolução futura (Pós-MVP), estão mapeados:
- **Curto prazo (fechamento):** importação direta de lista de repositórios via API do GitHub.
- **Evolução Pós-MVP:** provisionamento em nuvem com **Terraform**, cofre dedicado com **HashiCorp Vault**, orquestração com **Kubernetes**, observabilidade com **Prometheus + Alertmanager + Grafana Loki** e encaminhamento de eventos para **SIEM**.
