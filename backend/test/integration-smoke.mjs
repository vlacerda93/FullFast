#!/usr/bin/env node
/**
 * Suite enxuta de testes de integracao — FullFast (DevOps / QA)
 *
 * Requisitos: Node 22+ (usa fetch e node:assert nativos — zero dependencias extras).
 * Execucao:   node test/integration-smoke.mjs
 * Variaveis opcionais:
 *   API_URL=http://localhost:3001
 *   FRONTEND_ORIGIN=http://localhost:5173
 */

import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const API_URL = (process.env.API_URL || 'http://localhost:3001').replace(/\/$/, '');
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';

const TEST_USER = {
  name: 'Carlos Eduardo',
  email: 'carlos@terabitssoftware.com.br',
  password: '123456',
};

const results = [];
let accessToken = null;
let createdAppId = null;

async function request(path, options = {}) {
  const { method = 'GET', body, token, headers = {}, redirect = 'follow' } = options;
  const reqHeaders = { ...headers };

  if (body !== undefined) {
    reqHeaders['Content-Type'] = 'application/json';
  }
  if (token) {
    reqHeaders.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: reqHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    redirect,
  });

  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  return {
    status: response.status,
    headers: response.headers,
    text,
    json,
  };
}

async function runTest(id, name, fn) {
  const startedAt = Date.now();
  try {
    const details = await fn();
    const durationMs = Date.now() - startedAt;
    results.push({ id, name, status: 'PASS', durationMs, details: details || '' });
    console.log(`[PASS] ${id} - ${name} (${durationMs}ms)${details ? ` :: ${details}` : ''}`);
  } catch (error) {
    const durationMs = Date.now() - startedAt;
    const message = error instanceof Error ? error.message : String(error);
    results.push({ id, name, status: 'FAIL', durationMs, error: message });
    console.error(`[FAIL] ${id} - ${name} (${durationMs}ms) :: ${message}`);
  }
}

async function main() {
  console.log('====================================================================');
  console.log(`FullFast — Suite de Testes de Integracao`);
  console.log(`API alvo: ${API_URL} | Origem Front: ${FRONTEND_ORIGIN}`);
  console.log('====================================================================\n');

  await runTest('T01', 'Healthcheck da API (GET /health)', async () => {
    const res = await request('/health');
    assert.equal(res.status, 200, `Esperado HTTP 200, recebido ${res.status}`);
    assert.equal(res.json?.status, 'ok');
    assert.equal(res.json?.service, 'fullfast-api');
    assert.ok(res.json?.timestamp, 'Timestamp ausente');
    return `service=${res.json.service}`;
  });

  await runTest('T02', 'CORS liberado para Frontend Vite (OPTIONS /auth/login)', async () => {
    const res = await request('/auth/login', {
      method: 'OPTIONS',
      headers: {
        Origin: FRONTEND_ORIGIN,
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type,authorization',
      },
    });
    assert.ok(
      res.status === 204 || res.status === 200,
      `Preflight retornou HTTP ${res.status}`,
    );
    const allowOrigin = res.headers.get('access-control-allow-origin');
    assert.equal(
      allowOrigin,
      FRONTEND_ORIGIN,
      `CORS esperado "${FRONTEND_ORIGIN}", recebido "${allowOrigin}"`,
    );
    return `Allow-Origin=${allowOrigin}`;
  });

  await runTest('T03', 'Protecao JWT em rota privada sem token (GET /applications)', async () => {
    const res = await request('/applications');
    assert.equal(res.status, 401, `Esperado HTTP 401 sem token, recebido ${res.status}`);
    return 'Bloqueado com HTTP 401';
  });

  await runTest('T04', 'Bootstrap usuario e autenticacao JWT (/auth/register, /login, /me)', async () => {
    const reg = await request('/auth/register', {
      method: 'POST',
      body: TEST_USER,
    });
    assert.ok(
      reg.status === 201 || reg.status === 409,
      `Register retornou HTTP inesperado: ${reg.status} (${reg.text})`,
    );

    const login = await request('/auth/login', {
      method: 'POST',
      body: { email: TEST_USER.email, password: TEST_USER.password },
    });
    assert.equal(login.status, 200, `Login falhou com HTTP ${login.status}: ${login.text}`);
    assert.ok(login.json?.accessToken, 'accessToken ausente no retorno do login');
    assert.equal(login.json?.user?.email, TEST_USER.email);
    assert.equal(login.json?.user?.passwordHash, undefined, 'passwordHash nao pode vazar');

    accessToken = login.json.accessToken;

    const me = await request('/auth/me', { token: accessToken });
    assert.equal(me.status, 200, `GET /auth/me retornou HTTP ${me.status}`);
    assert.equal(me.json?.email, TEST_USER.email);

    return `role=${me.json.role}`;
  });

  await runTest('T05', 'Validacao DTO rejeita campo fora do contrato (ValidationPipe)', async () => {
    assert.ok(accessToken, 'Token JWT indisponivel');
    const res = await request('/applications', {
      method: 'POST',
      token: accessToken,
      body: {
        name: 'App Payload Invalido',
        repoOwner: 'terabits',
        repoName: 'invalid-app',
        internalPort: 3000,
        campoNaoPermitido: true,
      },
    });
    assert.equal(res.status, 400, `Esperado HTTP 400 para campo extra, recebido ${res.status}`);
    return 'Campo extra rejeitado (HTTP 400)';
  });

  await runTest('T06', 'Criar aplicacao com slug, porta 4000-4020 e env inicial', async () => {
    assert.ok(accessToken, 'Token JWT indisponivel');
    const res = await request('/applications', {
      method: 'POST',
      token: accessToken,
      body: {
        name: 'API Smoke Integracao',
        repoOwner: 'terabits',
        repoName: 'smoke-integracao',
        branch: 'main',
        workflowFile: 'deploy.yml',
        internalPort: 3000,
        envVariables: [
          { envKey: 'DATABASE_URL', value: 'postgresql://secret-value-smoke-test' },
        ],
      },
    });
    assert.equal(res.status, 201, `Criacao falhou com HTTP ${res.status}: ${res.text}`);
    assert.ok(res.json?.id, 'ID ausente');
    assert.match(res.json.slug, /^api-smoke-integracao/);
    assert.ok(
      res.json.externalPort >= 4000 && res.json.externalPort <= 4020,
      `Porta externa fora da faixa: ${res.json.externalPort}`,
    );
    assert.equal(res.json.currentStatus, 'NOT_DEPLOYED');

    createdAppId = res.json.id;
    return `slug=${res.json.slug}, port=${res.json.externalPort}`;
  });

  await runTest('T07', 'Listar, filtrar e detalhar aplicacao (GET /applications e /:id)', async () => {
    assert.ok(createdAppId, 'Aplicacao de teste nao criada');

    const list = await request('/applications?search=Smoke', { token: accessToken });
    assert.equal(list.status, 200);
    assert.ok(Array.isArray(list.json), 'Retorno de /applications deve ser array');
    assert.ok(
      list.json.some((app) => app.id === createdAppId),
      'Aplicacao criada nao encontrada na listagem com filtro',
    );

    const detail = await request(`/applications/${createdAppId}`, { token: accessToken });
    assert.equal(detail.status, 200);
    assert.equal(detail.json.id, createdAppId);
    assert.equal(detail.json.envVariablesCount, 1);

    return `envCount=${detail.json.envVariablesCount}`;
  });

  await runTest('T08', 'Atualizar configuracoes da aplicacao (PATCH /applications/:id)', async () => {
    assert.ok(createdAppId, 'Aplicacao de teste nao criada');
    const res = await request(`/applications/${createdAppId}`, {
      method: 'PATCH',
      token: accessToken,
      body: { branch: 'develop', internalPort: 8080 },
    });
    assert.equal(res.status, 200, `PATCH retornou HTTP ${res.status}: ${res.text}`);
    assert.equal(res.json.branch, 'develop');
    assert.equal(res.json.internalPort, 8080);
    return 'branch=develop, internalPort=8080';
  });

  await runTest('T09', 'CRUD de variaveis de ambiente com mascaramento (AES-256-GCM)', async () => {
    assert.ok(createdAppId, 'Aplicacao de teste nao criada');
    const secretValue = 'super-segredo-nao-pode-vazar-123';

    const putRes = await request(`/applications/${createdAppId}/env`, {
      method: 'PUT',
      token: accessToken,
      body: { envKey: 'API_SECRET_KEY', value: secretValue },
    });
    assert.equal(putRes.status, 200, `PUT /env retornou HTTP ${putRes.status}: ${putRes.text}`);
    assert.equal(putRes.json.envKey, 'API_SECRET_KEY');
    assert.notEqual(putRes.json.value, secretValue, 'Valor real vazou no PUT /env!');

    const getRes = await request(`/applications/${createdAppId}/env`, { token: accessToken });
    assert.equal(getRes.status, 200);
    assert.ok(!getRes.text.includes(secretValue), 'Segredo apareceu em texto puro no GET /env!');
    const found = getRes.json.items.find((i) => i.envKey === 'API_SECRET_KEY');
    assert.ok(found, 'Variavel API_SECRET_KEY nao listada');
    assert.equal(found.value, '••••••••');

    const delRes = await request(`/applications/${createdAppId}/env/API_SECRET_KEY`, {
      method: 'DELETE',
      token: accessToken,
    });
    assert.equal(delRes.status, 200);
    assert.equal(delRes.json.deleted, true);

    return 'Mascaramento confirmado + DELETE ok';
  });

  await runTest('T10', 'Consultar historico de deploys (GET /applications/:id/deployments)', async () => {
    assert.ok(createdAppId, 'Aplicacao de teste nao criada');
    const res = await request(`/applications/${createdAppId}/deployments`, {
      token: accessToken,
    });
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.json), 'Historico deve ser array');
    assert.equal(res.json.length, 0);
    return 'Historico vazio [] conforme esperado';
  });

  await runTest('T11', 'Excluir aplicacao de teste e confirmar limpeza (DELETE + 404)', async () => {
    assert.ok(createdAppId, 'Aplicacao de teste nao criada');
    const del = await request(`/applications/${createdAppId}`, {
      method: 'DELETE',
      token: accessToken,
    });
    assert.equal(del.status, 200, `DELETE falhou com HTTP ${del.status}: ${del.text}`);
    assert.equal(del.json.deleted, true);

    const check = await request(`/applications/${createdAppId}`, { token: accessToken });
    assert.equal(check.status, 404, `Esperado HTTP 404 apos exclusao, recebido ${check.status}`);
    createdAppId = null;
    return 'Projeto removido e porta liberada';
  });

  await runTest('T12', 'Fluxo OAuth GitHub (redirect /auth/github e erro no callback)', async () => {
    const startRes = await request('/auth/github', { redirect: 'manual' });
    assert.equal(
      startRes.status,
      302,
      `Esperado HTTP 302 em GET /auth/github, recebido ${startRes.status}`,
    );
    const startLocation = startRes.headers.get('location') || '';
    assert.ok(
      startLocation.startsWith('https://github.com/login/oauth/authorize?') ||
        startLocation.startsWith(`${FRONTEND_ORIGIN}/login?error=`),
      `Redirect inesperado em /auth/github: ${startLocation}`,
    );

    const cancelRes = await request('/auth/github/callback?error=access_denied', {
      redirect: 'manual',
    });
    assert.equal(
      cancelRes.status,
      302,
      `Esperado HTTP 302 no callback cancelado, recebido ${cancelRes.status}`,
    );
    const cancelLocation = cancelRes.headers.get('location') || '';
    assert.ok(
      cancelLocation.startsWith(`${FRONTEND_ORIGIN}/login?error=`),
      `Callback cancelado deveria voltar para /login?error=, recebido: ${cancelLocation}`,
    );

    const configured = startLocation.startsWith('https://github.com/login/oauth/authorize?');
    return configured
      ? 'Redirect OAuth GitHub + fallback de cancelamento OK'
      : 'Fallback seguro sem credenciais OAuth OK';
  });

  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;

  const report = {
    executedAt: new Date().toISOString(),
    apiUrl: API_URL,
    frontendOrigin: FRONTEND_ORIGIN,
    summary: { total: results.length, passed, failed },
    tests: results,
  };

  const reportPath = resolve(process.cwd(), 'test', 'last-report.json');
  writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');

  console.log('\n====================================================================');
  console.log(`Resumo: ${passed}/${results.length} aprovados | ${failed} falhas`);
  console.log(`Relatorio salvo em: ${reportPath}`);
  console.log('====================================================================');

  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('Erro fatal ao executar a suite de integracao:', err);
  process.exit(1);
});
