// Vercel serverless function for the solo-mode results of the class games (math1/math2 → /games/).
// Students submit under their own name (no login); one record per play, updated after every answer.
// The teacher lists/deletes with the same password as /api/tasis (PBKDF2 hash) or ADMIN_KEY.
// Same Upstash Redis, key "gm:results". Failed logins share the "th1:fails" lock.
const crypto = require('crypto');
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOK = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const ADMIN = process.env.ADMIN_KEY || '';
const SALT = '041e9ad394dad5d562eff71de26719e5';
const HASH = '9e147b98be545bf8a0219e9a38fcaebc33ad19e3e0cb46930a99ea0da555fda3';
const HK = 'gm:results', MAX = 6000;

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
const okId = s => typeof s === 'string' && /^[a-z0-9-]{12,40}$/.test(s);
const text = (v, n) => String(v || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().replace(/\s+/g, ' ').slice(0, n);

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!URL_ || !TOK) return res.status(500).json({ error: 'storage not configured' });
  let b;
  try { b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {}); } catch (e) { return res.status(400).json({ error: 'json' }); }
  if (!b || typeof b !== 'object') return res.status(400).json({ error: 'json' });
  try {
    if (b.op === 'submit') {
      const name = text(b.name, 60);
      if (name.length < 2) return res.status(400).json({ error: 'name' });
      if (!okId(b.id)) return res.status(400).json({ error: 'id' });
      if (b.site !== 'math1' && b.site !== 'math2') return res.status(400).json({ error: 'site' });
      if (typeof b.game !== 'string' || !/^[a-z0-9]{2,20}$/.test(b.game)) return res.status(400).json({ error: 'game' });
      // ans: one character per question. 1 correct, 0 wrong, - not answered yet.
      if (typeof b.ans !== 'string' || !/^[01-]{1,60}$/.test(b.ans) || !/[01]/.test(b.ans)) return res.status(400).json({ error: 'ans' });
      if ((await redis(['HLEN', HK])) >= MAX && !(await redis(['HEXISTS', HK, b.id]))) return res.status(507).json({ error: 'full' });
      const at = new Date(b.at), now = Date.now();
      const rec = {
        s: b.site, g: b.game, n: name, c: text(b.cls, 20), a: b.ans,
        d: Math.max(0, Math.min(86400, Math.round(Number(b.dur) || 0))),
        t: isNaN(at) || at > now + 6e5 ? now : at.getTime(), r: now
      };
      await redis(['HSET', HK, b.id, JSON.stringify(rec)]);
      return res.json({ ok: true });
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
      return res.json({ results, max: MAX });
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
