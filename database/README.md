# Banco de Dados — FullFast (PostgreSQL)

Container enxuto (`postgres:16-alpine`, limite de 256 MB de RAM) para testes locais de integração.

## Comandos Rápidos

```bash
# Subir apenas o banco
docker compose -f database/docker-compose.yml up -d

# Verificar saúde do banco
docker compose -f database/docker-compose.yml ps

# Derrubar o banco após o teste para liberar memória
docker compose -f database/docker-compose.yml down
```

- **Conexão padrão:** `postgresql://fullfast:fullfast@localhost:5432/fullfast?schema=public`
- **Schema oficial:** gerenciado pelo Prisma em [schema.prisma](../backend/prisma/schema.prisma) (`users`, `applications`, `env_variables`, `deployments`).
