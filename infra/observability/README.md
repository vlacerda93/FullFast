# Observabilidade Opcional — FullFast (Prometheus + Blackbox + Grafana)

## O que é
Stack leve de monitoramento de **disponibilidade e latência** (item de pós-MVP) usando **Prometheus**, **Blackbox Exporter** e **Grafana** com dashboard e regras de alerta pré-provisionados — **sem alterar o `compose.yaml` principal nem o código da API**.

## Como usar na prática

Subir a stack principal junto com observabilidade:
```bash
docker compose -f compose.yaml -f infra/observability/compose.observability.yaml up -d
```

Acessos locais:
- **Grafana (Dashboard pronto):** http://localhost:3001 *(visualização direta habilitada; admin padrão: `admin` / `fullfast` ou `GRAFANA_ADMIN_PASSWORD`)*
- **Prometheus (Métricas & Alertas):** http://localhost:9090

Endpoints monitorados automaticamente a cada `10s`:
- `http://api:8080/api/health`
- `http://api:8080/actuator/health` *(valida PostgreSQL + Redis)*
- `http://frontend:5173`

## Regra de ouro (RAM)
Ao encerrar os testes em máquinas com 8 GB de RAM, derrube a stack completa:
```bash
docker compose -f compose.yaml -f infra/observability/compose.observability.yaml down
```
