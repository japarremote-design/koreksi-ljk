// Penyimpanan data Koreksi LJK di file data.json pada repo GitHub (boleh repo privat).
// Environment Variables di Vercel:
//   GITHUB_TOKEN  : fine-grained token, izin "Contents: Read and write" ke repo data
//   GITHUB_REPO   : pemilik/nama-repo, mis. japarremote-design/koreksi-ljk-data
//   GITHUB_BRANCH : (opsional) default "main"
//   DATA_PATH     : (opsional) default "data.json"
//   APP_PIN       : (opsional tapi disarankan) PIN untuk membuka aplikasi

const API = 'https://api.github.com';

function cfg() {
  return {
    token: process.env.GITHUB_TOKEN,
    repo: process.env.GITHUB_REPO,
    branch: process.env.GITHUB_BRANCH || 'main',
    path: process.env.DATA_PATH || 'data.json',
    pin: process.env.APP_PIN || '',
  };
}

async function gh(c, method, body) {
  const url = `${API}/repos/${c.repo}/contents/${encodeURIComponent(c.path)}` + (method === 'GET' ? `?ref=${encodeURIComponent(c.branch)}` : '');
  const r = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${c.token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'koreksi-ljk',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return r;
}

async function readData(c) {
  const r = await gh(c, 'GET');
  if (r.status === 404) return { data: { exams: [], results: [] }, sha: null };
  if (!r.ok) throw new Error('GitHub baca gagal: ' + r.status + ' ' + (await r.text()).slice(0, 200));
  const j = await r.json();
  let text = Buffer.from(j.content || '', 'base64').toString('utf8');
  if (!text && j.download_url) { // file > 1 MB
    const raw = await fetch(j.download_url, { headers: { Authorization: `Bearer ${c.token}` } });
    text = await raw.text();
  }
  let data;
  try { data = JSON.parse(text || '{}'); } catch { data = {}; }
  data.exams = Array.isArray(data.exams) ? data.exams : [];
  data.results = Array.isArray(data.results) ? data.results : [];
  data.rosters = data.rosters && typeof data.rosters === 'object' ? data.rosters : {};
  data.deleted = Array.isArray(data.deleted) ? data.deleted : [];
  return { data, sha: j.sha };
}

function tomb(data, id) { if (!data.deleted.includes(id)) data.deleted.push(id); if (data.deleted.length > 5000) data.deleted = data.deleted.slice(-5000); }

function apply(data, op, p) {
  const del = new Set(data.deleted);
  switch (op) {
    case 'addResult':
      if (!p || !p.id) throw new Error('data nilai tidak valid');
      data.results = data.results.filter(r => r.id !== p.id);
      data.results.push(p);
      break;
    case 'deleteResult':
      data.results = data.results.filter(r => r.id !== p.id);
      tomb(data, p.id);
      break;
    case 'saveExam': {
      if (!p || !p.id) throw new Error('data ujian tidak valid');
      const i = data.exams.findIndex(e => e.id === p.id);
      if (i >= 0) data.exams[i] = p; else data.exams.push(p);
      break;
    }
    case 'deleteExam':
      data.exams = data.exams.filter(e => e.id !== p.id);
      data.results = data.results.filter(r => r.examId !== p.id);
      tomb(data, p.id);
      break;
    case 'saveRoster':
      if (!p || !p.kelas) throw new Error('daftar siswa tidak valid');
      if (Array.isArray(p.names)) { data.rosters[p.kelas] = p.names; data.deleted = data.deleted.filter(x => x !== 'roster:' + p.kelas); }
      else { delete data.rosters[p.kelas]; tomb(data, 'roster:' + p.kelas); }
      break;
    case 'merge': { // kiriman tertunda dari HP: tambahkan yang belum ada
      for (const e of (p && p.exams) || []) if (e && e.id && !del.has(e.id) && !data.exams.some(x => x.id === e.id)) data.exams.push(e);
      for (const r of (p && p.results) || []) if (r && r.id && !del.has(r.id) && !del.has(r.examId) && !data.results.some(x => x.id === r.id)) data.results.push(r);
      for (const [k, v] of Object.entries((p && p.rosters) || {})) if (Array.isArray(v) && !(k in data.rosters) && !del.has('roster:' + k)) data.rosters[k] = v;
      break;
    }
    case 'replace':
      if (!p || !Array.isArray(p.exams) || !Array.isArray(p.results)) throw new Error('backup tidak valid');
      data.exams = p.exams; data.results = p.results; data.rosters = p.rosters || {}; data.deleted = p.deleted || data.deleted;
      break;
    default:
      throw new Error('operasi tidak dikenal');
  }
  data.updatedAt = new Date().toISOString();
  return data;
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const c = cfg();
  if (!c.token || !c.repo) return res.status(503).json({ error: 'Server belum diatur (GITHUB_TOKEN / GITHUB_REPO kosong)' });
  if (c.pin && (req.headers['x-pin'] || '') !== c.pin) return res.status(401).json({ error: 'PIN salah' });

  try {
    if (req.method === 'GET') {
      const { data } = await readData(c);
      return res.status(200).json(data);
    }
    if (req.method === 'POST') {
      let body = req.body;
      if (typeof body === 'string') body = JSON.parse(body || '{}');
      const { op, data: payload } = body || {};
      for (let attempt = 0; attempt < 5; attempt++) {
        const { data, sha } = await readData(c);
        const next = apply(data, op, payload);
        const content = Buffer.from(JSON.stringify(next)).toString('base64');
        const w = await gh(c, 'PUT', { message: `koreksi-ljk: ${op}`, content, sha: sha || undefined, branch: c.branch });
        if (w.ok) return res.status(200).json(next);
        if (w.status === 409 || w.status === 422) { await new Promise(r => setTimeout(r, 300 + Math.random() * 500)); continue; } // bentrok, ulangi
        throw new Error('GitHub tulis gagal: ' + w.status + ' ' + (await w.text()).slice(0, 200));
      }
      return res.status(409).json({ error: 'Sedang ramai, coba simpan lagi' });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Metode tidak didukung' });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
};
