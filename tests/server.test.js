'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { createServer } = require('node:net');
const path = require('node:path');

const root = path.join(__dirname, '..');
const TOKEN = 'token-de-teste-local';
let child, base;

async function freePort() {
  const srv = createServer();
  await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
  const { port } = srv.address();
  await new Promise((resolve) => srv.close(resolve));
  return port;
}

before(async () => {
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, ['server.js'], {
    cwd: root,
    env: { ...process.env, PORT: String(port), ARA428_INGEST_TOKEN: TOKEN },
    stdio: 'ignore',
  });
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`${base}/api/health`)).ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('servidor não subiu');
});

after(() => child && child.kill());

test('GET / serve o painel', async () => {
  const res = await fetch(`${base}/`);
  assert.equal(res.status, 200);
  assert.match(await res.text(), /ARA 428/);
});

test('GET /api/health indica ingestão protegida', async () => {
  const data = await (await fetch(`${base}/api/health`)).json();
  assert.equal(data.ok, true);
  assert.equal(data.ingestion, 'protected');
});

test('POST /api/demo cria evento de demonstração marcado', async () => {
  const res = await fetch(`${base}/api/demo`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
  });
  assert.equal(res.status, 201);
  const { event } = await res.json();
  assert.equal(event.demo, true);
  assert.ok(['instagram', 'tiktok', 'x'].includes(event.network));
});

test('ingestão sem token é recusada com 401', async () => {
  const res = await fetch(`${base}/api/events/instagram`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind: 'follow', actor: '@alguem' }),
  });
  assert.equal(res.status, 401);
});

test('ingestão com Bearer válido cria evento real (demo=false)', async () => {
  const res = await fetch(`${base}/api/events/tiktok`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
    body: JSON.stringify({ kind: 'like', actor: '@teste', target: '@conta' }),
  });
  assert.equal(res.status, 201);
  const { event } = await res.json();
  assert.equal(event.demo, false);
  assert.equal(event.network, 'tiktok');
  assert.equal(event.kind, 'like');
});

test('ingestão com tipo inválido retorna 400', async () => {
  const res = await fetch(`${base}/api/events/x`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
    body: JSON.stringify({ kind: 'comment', actor: '@teste' }),
  });
  assert.equal(res.status, 400);
});

test('GET /api/events lista os eventos criados', async () => {
  const { events } = await (await fetch(`${base}/api/events`)).json();
  assert.ok(events.length >= 2);
});
