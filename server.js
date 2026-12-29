'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const SESSION_MS = 8 * 60 * 60 * 1000;
const STATUS = ['baru', 'diproses', 'selesai', 'ditolak'];
const KATEGORI = ['Administrasi', 'Pengaduan', 'Perbaikan', 'Informasi', 'Lainnya'];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
function hashPassword(pw, salt = crypto.randomBytes(16).toString('hex')) {
  return `${salt}:${crypto.scryptSync(pw, salt, 64).toString('hex')}`;
}
function checkPassword(pw, stored) {
  const [salt] = stored.split(':');
  return crypto.timingSafeEqual(Buffer.from(hashPassword(pw, salt)), Buffer.from(stored));
}
const fail = (code, message) => Object.assign(new Error(message), { code });

function createApp({ dbFile = 'data.db', adminEmail, adminPassword, secureCookie = false } = {}) {
  const db = new DatabaseSync(dbFile);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users(
      id INTEGER PRIMARY KEY, nama TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user');
    CREATE TABLE IF NOT EXISTS sessions(
      token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS requests(
      id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id),
      judul TEXT NOT NULL, kategori TEXT NOT NULL, deskripsi TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'baru', catatan TEXT NOT NULL DEFAULT '',
      dibuat TEXT NOT NULL, diubah TEXT NOT NULL);
  `);

  if (adminEmail && adminPassword) {
    if (adminPassword.length < 8) throw new Error('ADMIN_PASSWORD minimal 8 karakter');
    const email = adminEmail.trim().toLowerCase();
    // Tidak menaikkan akun yang sudah ada menjadi admin.
    db.prepare(`INSERT OR IGNORE INTO users(nama,email,password,role) VALUES('Administrator',?,?,'admin')`)
      .run(email, hashPassword(adminPassword));
  }

  const clients = new Map(); // res -> user
  const attempts = new Map(); // ip|email -> {n, reset}

  function broadcast(ownerId) {
    for (const [res, u] of clients) {
      if (u.role === 'admin' || u.id === ownerId) res.write('data: update\n\n');
    }
  }

  function send(res, code, body, headers = {}) {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
    res.end(JSON.stringify(body));
  }

  async function readJson(req) {
    if (!String(req.headers['content-type']).startsWith('application/json')) throw fail(415, 'Harus JSON');
    let raw = '';
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 20000) throw fail(413, 'Data terlalu besar');
    }
    try { return JSON.parse(raw || '{}') || {}; } catch { throw fail(400, 'JSON tidak valid'); }
  }

  function text(v, label, min, max) {
    const s = typeof v === 'string' ? v.trim() : '';
    if (s.length < min || s.length > max) throw fail(400, `${label} harus ${min}-${max} karakter`);
    return s;
  }

  const getToken = (req) => /(?:^|;\s*)sid=([a-f0-9]{64})/.exec(req.headers.cookie || '')?.[1];
  function currentUser(req) {
    const t = getToken(req);
    if (!t) return null;
    return db.prepare(`SELECT u.id,u.nama,u.email,u.role FROM sessions s JOIN users u ON u.id=s.user_id
      WHERE s.token=? AND s.expires>?`).get(sha(t), Date.now()) || null;
  }
  const cookie = (value, maxAge) =>
    `sid=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secureCookie ? '; Secure' : ''}`;

  function login(res, user) {
    const token = crypto.randomBytes(32).toString('hex');
    db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());
    db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(sha(token), user.id, Date.now() + SESSION_MS);
    send(res, 200, { id: user.id, nama: user.nama, email: user.email, role: user.role },
      { 'Set-Cookie': cookie(token, SESSION_MS / 1000) });
  }

  function listRequests(user, q) {
    const where = [], args = [];
    if (user.role !== 'admin') { where.push('r.user_id=?'); args.push(user.id); }
    if (STATUS.includes(q.get('status'))) { where.push('r.status=?'); args.push(q.get('status')); }
    // Tanggal dihitung menurut WIB (UTC+7).
    if (q.get('dari')) { where.push("date(r.dibuat,'+7 hours')>=?"); args.push(q.get('dari')); }
    if (q.get('sampai')) { where.push("date(r.dibuat,'+7 hours')<=?"); args.push(q.get('sampai')); }
    return db.prepare(`SELECT r.*, u.nama AS pemohon FROM requests r JOIN users u ON u.id=r.user_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY r.id DESC`).all(...args);
  }

  // Awalan ' mencegah isi sel dijalankan sebagai rumus di Excel.
  const csvCell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };

  async function handle(req, res) {
    res.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    const url = new URL(req.url, 'http://localhost');
    const p = url.pathname;
    const m = req.method;

    if (!p.startsWith('/api/')) {
      const file = { '/': 'index.html', '/app.js': 'app.js', '/style.css': 'style.css' }[p];
      if (!file || m !== 'GET') return send(res, 404, { error: 'Tidak ditemukan' });
      res.writeHead(200, { 'Content-Type': `${MIME[path.extname(file)]}; charset=utf-8` });
      return res.end(fs.readFileSync(path.join(__dirname, 'public', file)));
    }

    if (m === 'POST' && (p === '/api/register' || p === '/api/login')) {
      const b = await readJson(req);
      const email = text(b.email, 'Email', 5, 120).toLowerCase();
      const password = typeof b.password === 'string' ? b.password : '';
      const key = `${req.socket.remoteAddress}|${email}`;
      const a = attempts.get(key);
      const rec = a && a.reset > Date.now() ? a : { n: 0, reset: Date.now() + 15 * 60000 };
      if (rec.n >= 10) throw fail(429, 'Terlalu banyak percobaan, coba lagi 15 menit lagi');

      if (p === '/api/register') {
        const nama = text(b.nama, 'Nama', 2, 80);
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw fail(400, 'Email tidak valid');
        if (password.length < 8 || password.length > 128) throw fail(400, 'Kata sandi harus 8-128 karakter');
        if (db.prepare('SELECT 1 FROM users WHERE email=?').get(email)) throw fail(409, 'Email sudah terdaftar');
        const r = db.prepare('INSERT INTO users(nama,email,password) VALUES(?,?,?)').run(nama, email, hashPassword(password));
        return login(res, { id: Number(r.lastInsertRowid), nama, email, role: 'user' });
      }
      const user = db.prepare('SELECT * FROM users WHERE email=?').get(email);
      if (!user || password.length > 128 || !checkPassword(password, user.password)) {
        rec.n++; attempts.set(key, rec);
        throw fail(401, 'Email atau kata sandi salah');
      }
      attempts.delete(key);
      return login(res, user);
    }

    const user = currentUser(req);
    if (!user) throw fail(401, 'Silakan masuk');

    if (m === 'GET' && p === '/api/me') return send(res, 200, { ...user, kategori: KATEGORI, status: STATUS });

    if (m === 'POST' && p === '/api/logout') {
      await readJson(req);
      db.prepare('DELETE FROM sessions WHERE token=?').run(sha(getToken(req)));
      for (const [r, u] of clients) if (u.token === sha(getToken(req))) r.end();
      return send(res, 200, { ok: true }, { 'Set-Cookie': cookie('', 0) });
    }

    if (m === 'GET' && p === '/api/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
      res.write('retry: 3000\n\n');
      clients.set(res, { ...user, token: sha(getToken(req)) });
      const beat = setInterval(() => (currentUser(req) ? res.write(': ping\n\n') : res.end()), 25000);
      req.on('close', () => { clearInterval(beat); clients.delete(res); });
      return;
    }

    if (m === 'GET' && p === '/api/requests') return send(res, 200, listRequests(user, url.searchParams));

    if (m === 'POST' && p === '/api/requests') {
      const b = await readJson(req);
      const judul = text(b.judul, 'Judul', 3, 120);
      const deskripsi = text(b.deskripsi, 'Deskripsi', 5, 2000);
      if (!KATEGORI.includes(b.kategori)) throw fail(400, 'Kategori tidak valid');
      const now = new Date().toISOString();
      const r = db.prepare('INSERT INTO requests(user_id,judul,kategori,deskripsi,dibuat,diubah) VALUES(?,?,?,?,?,?)')
        .run(user.id, judul, b.kategori, deskripsi, now, now);
      broadcast(user.id);
      return send(res, 201, { id: Number(r.lastInsertRowid) });
    }

    const match = /^\/api\/requests\/(\d+)$/.exec(p);
    if (m === 'PATCH' && match) {
      if (user.role !== 'admin') throw fail(403, 'Khusus admin');
      const b = await readJson(req);
      if (!STATUS.includes(b.status)) throw fail(400, 'Status tidak valid');
      const catatan = text(b.catatan ?? '', 'Catatan', 0, 500);
      const row = db.prepare('SELECT user_id FROM requests WHERE id=?').get(Number(match[1]));
      if (!row) throw fail(404, 'Tidak ditemukan');
      db.prepare('UPDATE requests SET status=?, catatan=?, diubah=? WHERE id=?')
        .run(b.status, catatan, new Date().toISOString(), Number(match[1]));
      broadcast(row.user_id);
      return send(res, 200, { ok: true });
    }

    if (m === 'GET' && p === '/api/report.csv') {
      const cols = ['id', 'dibuat', 'pemohon', 'kategori', 'judul', 'deskripsi', 'status', 'catatan', 'diubah'];
      const lines = [cols, ...listRequests(user, url.searchParams).map((r) => cols.map((c) => r[c]))];
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'no-store',
        'Content-Disposition': 'attachment; filename="laporan.csv"',
      });
      return res.end('\uFEFF' + lines.map((l) => l.map(csvCell).join(',')).join('\r\n'));
    }

    throw fail(404, 'Tidak ditemukan');
  }

  const server = http.createServer((req, res) => {
    handle(req, res).catch((e) => {
      const known = Number.isInteger(e.code) && e.code >= 400 && e.code < 500;
      if (!known) console.error(e);
      if (!res.headersSent) send(res, known ? e.code : 500, { error: known ? e.message : 'Kesalahan server' });
    });
  });
  server.on('close', () => db.close());
  return server;
}

module.exports = { createApp };

if (require.main === module) {
  const { PORT = 3000, DB_FILE, ADMIN_EMAIL, ADMIN_PASSWORD, NODE_ENV } = process.env;
  createApp({
    dbFile: DB_FILE || 'data.db', adminEmail: ADMIN_EMAIL, adminPassword: ADMIN_PASSWORD,
    secureCookie: NODE_ENV === 'production',
  }).listen(PORT, () => console.log(`Berjalan di http://localhost:${PORT}`));
}
