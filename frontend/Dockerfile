# Dockerfile Multi-Stage para o Frontend FullFast (React + Vite -> Nginx unprivileged)
# Estagio 1 compila os assets estaticos; Estagio 2 serve em container enxuto e nao-root.

# ============================================================================
# ESTAGIO 1 (builder): instala dependencias e gera o bundle de producao Vite
# ============================================================================
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Variaveis de build do Vite (podem ser sobrescritas via --build-arg / compose)
ARG VITE_API_URL=http://localhost:3001
ARG VITE_USE_MOCK=false
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_USE_MOCK=$VITE_USE_MOCK

RUN npm run build

# ============================================================================
# ESTAGIO 2 (runner): Nginx nao-root servindo os arquivos estaticos na porta 8080
# ============================================================================
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runner

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder --chown=nginx:nginx /app/dist /usr/share/nginx/html

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
