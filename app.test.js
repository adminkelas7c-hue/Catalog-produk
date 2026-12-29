'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../server');

test('autentikasi, hak akses, realtime, dan laporan', async (t) => {
  const server = createApp({ dbFile: ':memory:', adminEmail: 'admin@contoh.id', adminPassword: 'rahasia-admin' });
  await new Promise((r) => server.listen(0, r));
  t.after(() => { server.closeAllConnections(); server.close(); });
  const base = `http://localhost:${server.address().port}`;
  const call = (path, { method = 'GET', body, cookie } = {}) => fetch(base + path, {
    method, body: body && JSON.stringify(body),
    headers: { ...(body && { 'Content-Type': 'application/json' }), ...(cookie && { cookie }) },
  });
  const sign = async (path, body) => {
    const r = await call(path, { method: 'POST', body });
    assert.strictEqual(r.status, 200);
    return r.headers.get('set-cookie').split(';')[0];
  };

  assert.strictEqual((await call('/api/requests')).status, 401);
  assert.strictEqual((await call('/server.js')).status, 404);
  const budi = await sign('/api/register', { nama: 'Budi', email: 'budi@contoh.id', password: 'sandi-budi' });
  const ani = await sign('/api/register', { nama: 'Ani', email: 'ani@contoh.id', password: 'sandi-ani1' });
  const admin = await sign('/api/login', { email: 'admin@contoh.id', password: 'rahasia-admin' });

  const events = await call('/api/events', { cookie: admin });
  const reader = events.body.getReader();
  await reader.read();

  const made = await call('/api/requests', { method: 'POST', cookie: budi,
    body: { judul: '=1+1', kategori: 'Pengaduan', deskripsi: 'Lampu mati' } });
  assert.strictEqual(made.status, 201);
  assert.match(Buffer.from((await reader.read()).value).toString(), /data: update/);

  assert.deepStrictEqual(await (await call('/api/requests', { cookie: ani })).json(), []);
  const patch = { method: 'PATCH', body: { status: 'selesai', catatan: 'Sudah diganti' } };
  assert.strictEqual((await call('/api/requests/1', { ...patch, cookie: budi })).status, 403);
  assert.strictEqual((await call('/api/requests/1', { ...patch, cookie: admin })).status, 200);

  const csv = await (await call('/api/report.csv?status=selesai', { cookie: admin })).text();
  assert.match(csv, /"'=1\+1"/);
  assert.match(csv, /Sudah diganti/);

  await call('/api/logout', { method: 'POST', body: {}, cookie: budi });
  assert.strictEqual((await call('/api/me', { cookie: budi })).status, 401);
});
