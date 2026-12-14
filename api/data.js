// Penyimpanan data Koreksi LJK di file data.json pada repo GitHub PRIVAT.
// Environment Variables di Vercel:
//   GITHUB_TOKEN  : fine-grained token, izin "Contents: Read and write" HANYA ke repo data
//   GITHUB_REPO   : pemilik/nama-repo, mis. japarremote-design/koreksi-ljk-data
//   APP_PIN       : WAJIB, minimal 8 karakter (huruf + angka) — untuk guru
//   ADMIN_PIN     : WAJIB untuk hapus ujian / hapus daftar kelas / pulihkan backup, minimal 8 karakter, beda dari APP_PIN
//   GITHUB_BRANCH : (opsional) default "main"
//   DATA_PATH     : (opsional) default "data.json"

const crypto = require('crypto');
const API = 'https://api.github.com';
const MIN_PIN = 8;
const OPTS = ['A', 'B', 'C', 'D'];
const LIM = { exams: 200, results: 20000, rosters: 300, names: 200, text: 80, kelas: 30, deleted: 5000, batch: 100 };
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function cfg() {
  return {
    token: process.env.GITHUB_TOKEN, repo: process.env.GITHUB_REPO,
    branch: process.env.GITHUB_BRANCH || 'main', path: process.env.DATA_PATH || 'data.json',
    pin: process.env.APP_PIN || '', admin: process.env.ADMIN_PIN || '',
  };
}

// ---------- validasi & pembersihan (hanya kunci yang dikenal) ----------
class Bad extends Error {}
const isId = v => typeof v === 'string' && /^[a-z0-9]{1,40}$/i.test(v);
const tooLong = (...v) => v.some(x => typeof x === 'string' && x.length > 2000);
const txt = (v, max) => (typeof v === 'string' || typeof v === 'number') ? String(v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '';
function cleanExam(e) {
  if (!e || typeof e !== 'object' || !isId(e.id) || tooLong(e.name)) return null;
  const n = Number(e.n);
  if (!Number.isInteger(n) || n < 1 || n > 50) return null;
  const key = Array.from({ length: 50 }, (_, i) => (Array.isArray(e.key) && OPTS.includes(e.key[i])) ? e.key[i] : null);
  const bonus = Array.from({ length: 50 }, (_, i) => Array.isArray(e.bonus) && e.bonus[i] === true);
  return { id: e.id, name: txt(e.name, LIM.text) || 'Ujian', n, key, bonus };
}
function cleanResult(r) {
  if (!r || typeof r !== 'object' || !isId(r.id) || !isId(r.examId)) return null;
  if (r.ans !== undefined && !Array.isArray(r.ans)) return null;
  if (tooLong(r.nama, r.kelas, r.absen) || (r.ans && r.ans.length > 50)) return null;
  const ans = Array.from({ length: 50 }, (_, i) => { const a = (r.ans || [])[i]; return (a === 'X' || OPTS.includes(a)) ? a : ''; });
  const t = Number(r.t);
  return { id: r.id, examId: r.examId, nama: txt(r.nama, LIM.text), kelas: txt(r.kelas, LIM.kelas), absen: txt(r.absen, 6).replace(/[^0-9]/g, ''), ans, t: Number.isFinite(t) && t > 0 ? Math.floor(t) : Date.now() };
}
function cleanKelas(k) { const v = txt(k, LIM.kelas); return v && !BAD_KEYS.has(v) ? v : null; }
function cleanNames(a) { return Array.isArray(a) ? a.slice(0, LIM.names).map(x => txt(x, LIM.text)).filter(Boolean) : null; }
function cleanData(d) { // dipakai untuk data dari GitHub & untuk backup
  d = d && typeof d === 'object' ? d : {};
  const exams = (Array.isArray(d.exams) ? d.exams : []).map(cleanExam).filter(Boolean).slice(0, LIM.exams);
  const results = (Array.isArray(d.results) ? d.results : []).map(cleanResult).filter(Boolean).slice(0, LIM.results);
  const rosters = Object.create(null);
  if (d.rosters && typeof d.rosters === 'object') for (const [k, v] of Object.entries(d.rosters).slice(0, LIM.rosters)) { const kk = cleanKelas(k), nn = cleanNames(v); if (kk && nn) rosters[kk] = nn; }
  const deleted = (Array.isArray(d.deleted) ? d.deleted : []).filter(x => typeof x === 'string' && x.length <= 80).slice(-LIM.deleted);
  return { exams, results, rosters, deleted };
}

// ---------- GitHub ----------
async function gh(c, method, body) {
  const url = `${API}/repos/${c.repo}/contents/${encodeURIComponent(c.path)}` + (method === 'GET' ? `?ref=${encodeURIComponent(c.branch)}` : '');
  return fetch(url, { method, headers: { Authorization: `Bearer ${c.token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'koreksi-ljk', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
}
async function readData(c) {
  const r = await gh(c, 'GET');
  if (r.status === 404) return { data: cleanData({}), sha: null };
  if (!r.ok) throw new Error('GitHub baca gagal: ' + r.status);
  const j = await r.json();
  let text = Buffer.from(j.content || '', 'base64').toString('utf8');
  if (!text && j.download_url) text = await (await fetch(j.download_url, { headers: { Authorization: `Bearer ${c.token}` } })).text(); // file > 1 MB
  let raw; try { raw = JSON.parse(text || '{}'); } catch { raw = {}; }
  return { data: cleanData(raw), sha: j.sha };
}

// ---------- operasi ----------
const ADMIN_OPS = new Set(['deleteExam', 'replace', 'deleteRoster']);
function tomb(data, id) { if (!data.deleted.includes(id)) data.deleted.push(id); if (data.deleted.length > LIM.deleted) data.deleted = data.deleted.slice(-LIM.deleted); }
function apply(data, op, p) {
  const del = new Set(data.deleted);
  const need = cond => { if (!cond) throw new Bad('data tidak valid'); };
  switch (op) {
    case 'addResult': {
      const r = cleanResult(p); need(r); need(data.results.length < LIM.results);
      data.results = data.results.filter(x => x.id !== r.id); data.results.push(r); break;
    }
    case 'deleteResult': need(p && isId(p.id)); data.results = data.results.filter(r => r.id !== p.id); tomb(data, p.id); break;
    case 'saveExam': {
      const e = cleanExam(p); need(e); const i = data.exams.findIndex(x => x.id === e.id);
      if (i >= 0) data.exams[i] = e; else { need(data.exams.length < LIM.exams); data.exams.push(e); }
      data.deleted = data.deleted.filter(x => x !== e.id); break;
    }
    case 'deleteExam':
      need(p && isId(p.id)); need(data.exams.length > 1);
      data.exams = data.exams.filter(e => e.id !== p.id); data.results = data.results.filter(r => r.examId !== p.id); tomb(data, p.id); break;
    case 'saveRoster': {
      const k = cleanKelas(p && p.kelas), n = cleanNames(p && p.names); need(k && n && n.length);
      need(k in data.rosters || Object.keys(data.rosters).length < LIM.rosters);
      data.rosters[k] = n; data.deleted = data.deleted.filter(x => x !== 'roster:' + k); break;
    }
    case 'deleteRoster': { const k = cleanKelas(p && p.kelas); need(k); delete data.rosters[k]; tomb(data, 'roster:' + k); break; }
    case 'merge': { // kiriman tertunda dari HP: tambahkan yang belum ada
      need(p && typeof p === 'object');
      for (const e of (Array.isArray(p.exams) ? p.exams : []).slice(0, LIM.exams)) { const x = cleanExam(e); if (x && !del.has(x.id) && !data.exams.some(y => y.id === x.id) && data.exams.length < LIM.exams) data.exams.push(x); }
      for (const r of (Array.isArray(p.results) ? p.results : []).slice(0, 2000)) { const x = cleanResult(r); if (x && !del.has(x.id) && !del.has(x.examId) && !data.results.some(y => y.id === x.id) && data.results.length < LIM.results) data.results.push(x); }
      if (p.rosters && typeof p.rosters === 'object') for (const [k, v] of Object.entries(p.rosters).slice(0, LIM.rosters)) { const kk = cleanKelas(k), nn = cleanNames(v); if (kk && nn && nn.length && !(kk in data.rosters) && !del.has('roster:' + kk) && Object.keys(data.rosters).length < LIM.rosters) data.rosters[kk] = nn; }
      break;
    }
    case 'replace': { // pulihkan backup
      need(p && typeof p === 'object' && Array.isArray(p.exams) && Array.isArray(p.results));
      const d = cleanData(p); need(d.exams.length > 0); // tidak boleh mengosongkan semua
      data.exams = d.exams; data.results = d.results; data.rosters = d.rosters; break;
    }
    default: throw new Bad('operasi tidak dikenal');
  }
  return data;
}

// ---------- PIN & pembatas percobaan ----------
const hashPin = s => crypto.createHash('sha256').update(String(s)).digest();
const samePin = (a, b) => typeof a === 'string' && b.length > 0 && crypto.timingSafeEqual(hashPin(a), hashPin(b));
const fails = new Map(); // ip -> {n, until, first}  (per instance; ditambah jeda & PIN panjang)
const WINDOW = 15 * 60e3, MAX_FAIL = 10;
const ipOf = req => String(req.headers['x-real-ip'] || (req.headers['x-forwarded-for'] || '').split(',')[0] || (req.socket && req.socket.remoteAddress) || '?').trim();
function blocked(ip) { const f = fails.get(ip); return f && f.until > Date.now(); }
function noteFail(ip) {
  const now = Date.now(); let f = fails.get(ip);
  if (!f || now - f.first > WINDOW) f = { n: 0, first: now, until: 0 };
  f.n++; if (f.n >= MAX_FAIL) f.until = now + WINDOW; fails.set(ip, f);
  if (fails.size > 5000) for (const [k, v] of fails) if (now - v.first > WINDOW) fails.delete(k);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

function readBody(req) {
  let b = req.body;
  if (Buffer.isBuffer(b)) b = b.toString('utf8');
  if (typeof b === 'string') { if (b.length > 4e6) throw new Bad('terlalu besar'); b = JSON.parse(b); }
  if (!b || typeof b !== 'object' || Array.isArray(b)) throw new Bad('format salah');
  return b;
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const c = cfg();
  if (!c.token || !c.repo) return res.status(503).json({ error: 'Server belum diatur.', code: 'setup' });
  if (c.pin.length < MIN_PIN) return res.status(503).json({ error: `APP_PIN belum diatur atau kurang dari ${MIN_PIN} karakter.`, code: 'setup' });

  const ip = ipOf(req);
  if (blocked(ip)) return res.status(429).json({ error: 'Terlalu banyak percobaan PIN. Coba lagi 15 menit lagi.' });
  if (!samePin(req.headers['x-pin'], c.pin)) { noteFail(ip); await sleep(700); return res.status(401).json({ error: 'PIN salah' }); }

  const dev = txt(req.headers['x-dev'], 30).replace(/[^\w .-]/g, '') || 'perangkat';
  try {
    if (req.method === 'GET') return res.status(200).json((await readData(c)).data);
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'Metode tidak didukung' }); }

    let body;
    try { body = readBody(req); } catch (e) { return res.status(400).json({ error: 'Permintaan tidak valid' }); }
    const ops = body.op === 'batch' ? (Array.isArray(body.data) ? body.data.slice(0, LIM.batch) : null) : [{ op: body.op, data: body.data }];
    if (!ops || !ops.length || ops.some(o => !o || typeof o.op !== 'string')) return res.status(400).json({ error: 'Permintaan tidak valid' });

    // bentuk dasar dicek dulu (400) sebelum minta PIN admin
    const objs = a => Array.isArray(a) && a.every(x => x && typeof x === 'object' && !Array.isArray(x));
    if (ops.some(o => o.op === 'replace' && !(o.data && objs(o.data.exams) && objs(o.data.results) && o.data.exams.length))) return res.status(400).json({ error: 'Data tidak valid' });
    if (ops.some(o => ADMIN_OPS.has(o.op))) {
      if (c.admin.length < MIN_PIN || c.admin === c.pin) return res.status(403).json({ error: 'ADMIN_PIN belum diatur di server (min 8 karakter, beda dari APP_PIN).', code: 'admin-setup' });
      if (!samePin(req.headers['x-admin'], c.admin)) { noteFail(ip); await sleep(700); return res.status(403).json({ error: 'PIN admin salah', code: 'admin' }); }
    }

    for (let attempt = 0; attempt < 5; attempt++) {
      const { data, sha } = await readData(c);
      try { for (const o of ops) apply(data, o.op, o.data); }
      catch (e) { if (e instanceof Bad) return res.status(400).json({ error: 'Data tidak valid' }); throw e; }
      data.updatedAt = new Date().toISOString();
      const content = Buffer.from(JSON.stringify(data)).toString('base64');
      const label = ops.length === 1 ? ops[0].op : `${ops.length} perubahan`;
      const w = await gh(c, 'PUT', { message: `koreksi-ljk: ${label} (${dev})`, content, sha: sha || undefined, branch: c.branch });
      if (w.ok) return res.status(200).json(data);
      if (w.status === 409 || w.status === 422) { await sleep(300 + Math.random() * 500); continue; }
      if (w.status === 403 || w.status === 429) return res.status(503).json({ error: 'Server sedang sibuk, coba simpan lagi sebentar.' });
      throw new Error('GitHub tulis gagal: ' + w.status);
    }
    return res.status(409).json({ error: 'Sedang ramai, coba simpan lagi' });
  } catch (e) {
    console.error('koreksi-ljk', e && e.message);
    return res.status(500).json({ error: 'Terjadi kesalahan di server.' });
  }
};
module.exports.cleanData = cleanData;
