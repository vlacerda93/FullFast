FROM node:22-alpine

WORKDIR /app

COPY package.json server.mjs ./

USER node

EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=3s --start-period=5s \
  CMD wget -qO- http://127.0.0.1:3000/health >/dev/null || exit 1

CMD ["node", "server.mjs"]
