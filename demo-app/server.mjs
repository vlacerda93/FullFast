import http from 'node:http';
import os from 'node:os';

const PORT = Number(process.env.PORT || 3000);
const STARTED_AT = new Date().toISOString();

const IGNORED_ENV_KEYS = new Set([
  'PATH',
  'HOSTNAME',
  'HOME',
  'NODE_VERSION',
  'YARN_VERSION',
  'PWD',
  'SHLVL',
  '_',
]);

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getInjectedEnvRows() {
  return Object.entries(process.env)
    .filter(([key]) => !IGNORED_ENV_KEYS.has(key) && !key.startsWith('npm_'))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value = '']) => {
      const isSensitive = /(SECRET|PASSWORD|TOKEN|KEY|DATABASE_URL)/i.test(key);
      return {
        key,
        displayValue: isSensitive ? '•••••••• (protegida)' : value,
        isSensitive,
      };
    });
}

export function createServer() {
  return http.createServer((req, res) => {
    const url = req.url || '/';
    const now = new Date().toISOString();

    console.log(`[${now}] ${req.method} ${url} -> ${req.headers['user-agent'] || 'client'}`);

    if (url === '/health') {
      const payload = {
        status: 'ok',
        service: 'fullfast-demo-app',
        version: process.env.APP_VERSION || 'v1.0.0',
        hostname: os.hostname(),
        startedAt: STARTED_AT,
        uptimeSeconds: Math.floor(process.uptime()),
      };
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(payload, null, 2));
      return;
    }

    const appTitle = process.env.APP_TITLE || 'FullFast Demo App';
    const appVersion = process.env.APP_VERSION || 'v1.0.0';
    const welcomeMessage =
      process.env.WELCOME_MESSAGE ||
      'Aplicação publicada automaticamente via GitHub Actions + GHCR + SSH/SFTP na VPS Terabits!';
    const envRows = getInjectedEnvRows();

    const rowsHtml =
      envRows.length === 0
        ? '<tr><td colspan="2" style="color:#94a3b8;text-align:center;">Nenhuma variável customizada injetada ainda.</td></tr>'
        : envRows
            .map(
              (row) => `
          <tr>
            <td><code>${escapeHtml(row.key)}</code></td>
            <td><code style="color:${row.isSensitive ? '#fbbf24' : '#34d399'}">${escapeHtml(row.displayValue)}</code></td>
          </tr>`,
            )
            .join('');

    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(appTitle)} — FullFast</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: system-ui, -apple-system, sans-serif;
      background: linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #172554 100%);
      color: #f8fafc;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .card {
      width: 100%;
      max-width: 720px;
      background: rgba(15, 23, 42, 0.82);
      border: 1px solid rgba(148, 163, 184, 0.25);
      border-radius: 20px;
      padding: 32px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.4);
    }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: rgba(16, 185, 129, 0.16);
      border: 1px solid rgba(52, 211, 153, 0.4);
      color: #6ee7b7;
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      margin-bottom: 16px;
    }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: #10b981; }
    h1 { font-size: 28px; margin-bottom: 8px; }
    p.sub { color: #cbd5e1; font-size: 15px; line-height: 1.5; margin-bottom: 24px; }
    .meta {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 12px;
      margin-bottom: 24px;
    }
    .meta-box {
      background: rgba(30, 41, 59, 0.8);
      border: 1px solid rgba(148, 163, 184, 0.18);
      border-radius: 12px;
      padding: 12px 14px;
    }
    .meta-label { font-size: 11px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.6px; }
    .meta-val { font-family: monospace; font-size: 14px; font-weight: 700; color: #93c5fd; margin-top: 4px; word-break: break-all; }
    h2 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.8px; color: #94a3b8; margin-bottom: 10px; }
    table { width: 100%; border-collapse: collapse; background: rgba(30, 41, 59, 0.55); border-radius: 12px; overflow: hidden; }
    th, td { text-align: left; padding: 10px 14px; border-bottom: 1px solid rgba(148, 163, 184, 0.15); font-size: 13px; }
    th { color: #94a3b8; font-size: 11px; text-transform: uppercase; }
    code { font-family: ui-monospace, monospace; }
    .footer { margin-top: 20px; font-size: 12px; color: #64748b; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <main class="card">
    <div class="pill"><span class="dot"></span> ONLINE NA VPS FULLFAST</div>
    <h1>${escapeHtml(appTitle)}</h1>
    <p class="sub">${escapeHtml(welcomeMessage)}</p>

    <section class="meta">
      <div class="meta-box">
        <div class="meta-label">Versão</div>
        <div class="meta-val">${escapeHtml(appVersion)}</div>
      </div>
      <div class="meta-box">
        <div class="meta-label">Container ID (Hostname)</div>
        <div class="meta-val">${escapeHtml(os.hostname())}</div>
      </div>
      <div class="meta-box">
        <div class="meta-label">Porta Interna</div>
        <div class="meta-val">${PORT}</div>
      </div>
    </section>

    <h2>Variáveis Injetadas via SFTP (.env chmod 600)</h2>
    <table>
      <thead><tr><th>Chave</th><th>Valor</th></tr></thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div class="footer">
      <span>Iniciado em: ${STARTED_AT}</span>
      <span>Healthcheck: <a href="/health" style="color:#60a5fa;">/health</a></span>
    </div>
  </main>
</body>
</html>`;

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const server = createServer();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[fullfast-demo-app] Servidor iniciado na porta ${PORT} (container=${os.hostname()})`);
  });
}
