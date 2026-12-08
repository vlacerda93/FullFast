import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from './server.mjs';

test('GET /health retorna status ok e metadados do container', async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const res = await fetch(`http://127.0.0.1:${port}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'fullfast-demo-app');
    assert.ok(body.hostname);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET / renderiza HTML com titulo e variaveis mascaradas', async () => {
  process.env.APP_TITLE = 'Teste FullFast';
  process.env.API_SECRET = 'segredo-super-confidencial';

  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const res = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /Teste FullFast/);
    assert.match(html, /API_SECRET/);
    assert.ok(!html.includes('segredo-super-confidencial'), 'Segredo nao pode aparecer em texto puro!');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
