# FullFast Demo App

Aplicação Node.js enxuta (zero dependências externas) criada para validar o ciclo completo da plataforma **FullFast (Terabits)**:

- Variáveis de ambiente criptografadas (**AES-256-GCM**) injetadas via SFTP (`chmod 600`)
- Publicação em container Docker na VPS simulada (`infra/execution-server`)
- Visualização de logs reais via SSH no painel
- Rollback em 1 clique entre tags versionadas

## Testes e Build Local

```bash
npm test
docker build -t fullfast-demo-app:local .
```

> Para uso com GitHub Actions + GHCR em um repositório separado, copie `deploy.yml.example` para `.github/workflows/deploy.yml`.
