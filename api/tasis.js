// Vercel serverless function for "تأسيس حساب" quizzes: نموذج ١ (/tasis-hisab-1/) and نموذج ٢ (/tasis-hisab-2/), نموذج ٣ (/tasis-hisab-3/), نموذج ٤ (/tasis-hisab-4/), نموذج ٥ (/tasis-hisab-5/), نموذج ٦ (/tasis-hisab-6/).
// Students submit answers (no login); the server scores them. The teacher lists/deletes
// results with her password (PBKDF2 hash below) or ADMIN_KEY. Same Upstash Redis as /api/db, under "th1:" keys.
const crypto = require('crypto');
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOK = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const ADMIN = process.env.ADMIN_KEY || '';
const SALT = '041e9ad394dad5d562eff71de26719e5';
const HASH = '9e147b98be545bf8a0219e9a38fcaebc33ad19e3e0cb46930a99ea0da555fda3';
const KEYS = { '1': [1, 0, 2, 3, 1, 2, 1, 0, 3, 0, 2, 2, 1, 3, 2], '2': [0, 1, 3, 3, 2, 3, 2, 0, 2, 0, 1, 2, 2, 2, 1, 3, 1, 0, 1, 0], '3': [2, 1, 3, 0, 1, 0, 2, 3, 3, 0, 1, 0, 2, 1, 2, 2, 3, 0, 2, 1], '4': [2, 1, 0, 1, 0, 1, 3, 2, 2, 0, 0, 1, 2, 2, 3, 3, 3, 0, 1, 3], '5': [0, 2, 3, 2, 1, 0, 3, 2, 2, 1, 0, 1, 3, 2, 3, 0, 1, 1, 0, 3], '6': [3, 2, 3, 2, 0, 3, 2, 0, 0, 1, 2, 1, 0, 3, 1, 2, 2, 1, 3, 0] };
// تحصيلي الرياضيات ١–٨ (/tahsili-math-N/) under model 'mN'.
Object.assign(KEYS, {"m1": [2, 0, 3, 1, 1, 3, 0, 2, 3, 1, 2, 0], "m2": [0, 3, 1, 1, 3, 0, 2, 3, 1, 2, 0, 2], "m3": [3, 1, 1, 3, 0, 2, 3, 1, 2, 0, 2, 0], "m4": [1, 1, 3, 0, 2, 3, 1, 2, 0, 2, 0, 3], "m5": [1, 3, 0, 2, 3, 1, 2, 0, 2, 0, 3, 1], "m6": [3, 0, 2, 3, 1, 2, 0, 2, 0, 3, 1, 1], "m7": [0, 2, 3, 1, 2, 0, 2, 0, 3, 1, 1, 3], "m8": [2, 3, 1, 2, 0, 2, 0, 3, 1, 1, 3, 0]});
// قدرات كمي ١–٤ (/qudurat-kammi-N/, 'mqN') ولفظي ١–٤ (/qudurat-lafzi-N/, 'mvN') لمنصة العب وتدرب.
Object.assign(KEYS, {"mq1": [1, 0, 2, 3, 1, 3, 0, 1, 2, 2, 0, 1], "mq2": [0, 3, 2, 3, 0, 1, 3, 1, 1, 0, 2, 2], "mq3": [0, 1, 0, 2, 1, 3, 0, 3, 1, 3, 0, 1], "mq4": [1, 0, 2, 0, 1, 3, 2, 3, 0, 0, 2, 0], "mv1": [2, 3, 1, 0, 2, 1, 2, 3, 2, 3, 1, 2], "mv2": [0, 3, 2, 1, 0, 3, 3, 0, 3, 1, 0, 2], "mv3": [1, 2, 3, 1, 3, 0, 2, 3, 3, 2, 1, 3], "mv4": [1, 1, 0, 1, 1, 2, 3, 2, 3, 2, 0, 2]});
// اختبار رياضيات ثاني ثانوي (math2: /ikhtibar-1/). The student is never told the score or the answers.
Object.assign(KEYS, { r2a: [2, 1, 2, 0, 0, 2, 2, 1, 2, 1, 3, 1, 1, 2, 0, 3, 1, 0, 0, 3] });
// اختبار رياضيات أول ثانوي (math1: /ikhtibar-1/). Same rule: the student never sees the score or the answers.
Object.assign(KEYS, { r1a: [2, 0, 1, 3, 1, 2, 2, 3, 2, 0, 3, 3, 1, 2, 3, 1, 2, 0, 1] });
// النسخة المعدلة (20 سؤالًا مرتبة حسب الفصول)؛ نتائج r1a السابقة تبقى محفوظة وحدها.
Object.assign(KEYS, { r1b: [2, 1, 0, 2, 2, 1, 3, 2, 0, 3, 0, 3, 1, 2, 0, 2, 2, 0, 3, 1] });
const HIDE_SCORE = new Set(['r2a', 'r1a', 'r1b']);
// Practice copies (/tasis-hisab-N-tadrib/) keep their own results under model 'Nt'.
for (const k of Object.keys(KEYS)) if (/^\d/.test(k)) KEYS[k + 't'] = KEYS[k];

async function redis(cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: 'Bearer ' + TOK }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}
function isTeacher(p) {
  if (typeof p !== 'string' || !p || p.length > 100) return false;
  if (ADMIN && p === ADMIN) return true;
  const h = crypto.pbkdf2Sync(p, SALT, 200000, 32, 'sha256');
  return crypto.timingSafeEqual(h, Buffer.from(HASH, 'hex'));
}
const okId = s => typeof s === 'string' && /^[a-z0-9-]{6,40}$/.test(s);

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!URL_ || !TOK) return res.status(500).json({ error: 'storage not configured' });
  let b;
  try { b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {}); } catch (e) { return res.status(400).json({ error: 'json' }); }
  const model = KEYS[b.model] ? String(b.model) : '1';
  const KEY = KEYS[model], N = KEY.length, HK = 'th' + model + ':results';
  try {
    if (b.op === 'submit') {
      const name = String(b.name || '').trim().replace(/\s+/g, ' ').slice(0, 60);
      if (name.length < 2) return res.status(400).json({ error: 'name' });
      const raw = Array.isArray(b.answers) ? b.answers : [];
      const answers = Array.from({ length: N }, (_, i) => { const v = Number(raw[i]); return Number.isInteger(v) && v >= 0 && v < 4 ? v : -1; });
      const score = answers.reduce((n, v, i) => n + (v === KEY[i] ? 1 : 0), 0);
      const at = new Date(b.at);
      const rec = {
        name, cls: String(b.cls || '').trim().slice(0, 30), ...(b.sec ? { sec: String(b.sec).trim().slice(0, 20) } : {}), ...(b.auto ? { auto: true } : {}), answers, score, total: N,
        dur: Math.max(0, Math.min(86400, Math.round(Number(b.dur) || 0))),
        at: isNaN(at) ? new Date().toISOString() : at.toISOString(), receivedAt: new Date().toISOString()
      };
      // An optional client-made id keeps a retried submission from being stored twice (first one wins).
      const id = okId(b.sid) ? b.sid : Date.now().toString(36) + '-' + crypto.randomBytes(4).toString('hex');
      await redis(['HSETNX', HK, id, JSON.stringify(rec)]);
      return res.json(HIDE_SCORE.has(model) ? { ok: true } : { ok: true, score });
    }
    if (b.op === 'count') {
      // Public: number of distinct students who took this test (by name).
      const vals = (await redis(['HVALS', HK])) || [];
      const names = new Set();
      for (const v of vals) { try { names.add(String(JSON.parse(v).name || '').trim().replace(/\s+/g, ' ')); } catch (e) {} }
      names.delete('');
      return res.json({ count: names.size });
    }
    const fails = Number(await redis(['GET', 'th1:fails'])) || 0;
    if (fails >= 20) return res.status(429).json({ error: 'locked' });
    if (!isTeacher(b.pass)) {
      await redis(['INCR', 'th1:fails']);
      if (!fails) await redis(['EXPIRE', 'th1:fails', '900']);
      return res.status(401).json({ error: 'auth' });
    }
    if (b.op === 'list') {
      const arr = (await redis(['HGETALL', HK])) || [];
      const results = [];
      for (let i = 0; i < arr.length; i += 2) { try { results.push({ id: arr[i], ...JSON.parse(arr[i + 1]) }); } catch (e) {} }
      return res.json(HIDE_SCORE.has(model) ? { results, key: KEY } : { results });
    }
    if (b.op === 'delete') {
      if (!okId(b.id)) return res.status(400).json({ error: 'id' });
      await redis(['HDEL', HK, b.id]);
      return res.json({ ok: true });
    }
    return res.status(400).json({ error: 'op' });
  } catch (e) {
    return res.status(500).json({ error: 'server' });
  }
};
