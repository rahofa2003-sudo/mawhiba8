// Vercel serverless function for the Unit 4 lesson (triangle bisectors 4-1):
// students submit one answer per activity (multiple choice or a photo),
// the teacher's screen lists submissions, closes activities and marks photos.
// Uses the same Upstash Redis as /api/db, under its own "u4:" keys (expire after 14 days).
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOK = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const TTL = String(14 * 24 * 3600);

async function redis(cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: 'Bearer ' + TOK }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}
const okS = s => typeof s === 'string' && /^[A-Z0-9]{4,12}$/.test(s);
const okA = s => typeof s === 'string' && /^[a-z0-9]{1,12}$/.test(s);
const okD = s => typeof s === 'string' && /^[A-Za-z0-9]{4,24}$/.test(s);
const okT = s => typeof s === 'string' && /^[A-Za-z0-9]{16,64}$/.test(s);
const K = { own: s => 'u4:o:' + s, sub: s => 'u4:h:' + s, closed: s => 'u4:c:' + s, img: (s, a, d) => 'u4:i:' + s + ':' + a + ':' + d };

async function isTeacher(s, tok) {
  if (!okT(tok)) return false;
  return (await redis(['GET', K.own(s)])) === tok;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') {
    let ping = 'skipped';
    if (URL_ && TOK) { try { ping = await redis(['PING']); } catch (e) { ping = 'error: ' + String(e.message).slice(0, 80); } }
    return res.json({ configured: !!(URL_ && TOK), ping });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!URL_ || !TOK) return res.status(500).json({ error: 'storage not configured' });
  let b;
  try { b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {}); } catch (e) { return res.status(400).json({ error: 'json' }); }
  const { op, s } = b;
  if (!okS(s)) return res.status(400).json({ error: 'session' });
  try {
    if (op === 'init') {
      if (!okT(b.tok)) return res.status(400).json({ error: 'tok' });
      await redis(['SET', K.own(s), b.tok, 'NX', 'EX', TTL]);
      return res.json({ ok: await isTeacher(s, b.tok) });
    }
    if (op === 'submit') {
      const { a, d } = b;
      if (!okA(a) || !okD(d)) return res.status(400).json({ error: 'id' });
      if (!(await redis(['EXISTS', K.own(s)]))) return res.json({ error: 'nosession' });
      if ((await redis(['HGET', K.closed(s), a])) === '1') return res.json({ closed: true });
      const field = a + '|' + d;
      if (await redis(['HEXISTS', K.sub(s), field])) return res.json({ dup: true });
      const n = String(b.n || '').trim().slice(0, 40);
      if (!n) return res.status(400).json({ error: 'name' });
      const c = Number.isInteger(b.c) && b.c >= 0 && b.c < 5 ? b.c : null;
      const txt = String(b.txt || '').slice(0, 800);
      let img = false;
      if (b.img != null) {
        if (typeof b.img !== 'string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.img) || b.img.length > 900000) return res.status(413).json({ error: 'image' });
        await redis(['SET', K.img(s, a, d), b.img, 'EX', TTL]);
        img = true;
      }
      const set = await redis(['HSETNX', K.sub(s), field, JSON.stringify({ n, c, txt, img, t: Date.now(), ok: false })]);
      await redis(['EXPIRE', K.sub(s), TTL]);
      return res.json(set ? { ok: true } : { dup: true });
    }
    // everything below is for the teacher's screen only
    if (!(await isTeacher(s, b.tok))) return res.status(403).json({ error: 'forbidden' });
    if (op === 'list') {
      const arr = (await redis(['HGETALL', K.sub(s)])) || [];
      const cl = (await redis(['HGETALL', K.closed(s)])) || [];
      const subs = [];
      for (let i = 0; i < arr.length; i += 2) {
        const [a, d] = arr[i].split('|');
        try { subs.push({ a, d, ...JSON.parse(arr[i + 1]) }); } catch (e) {}
      }
      const closed = {};
      for (let i = 0; i < cl.length; i += 2) if (cl[i + 1] === '1') closed[cl[i]] = true;
      return res.json({ subs, closed });
    }
    if (op === 'close') {
      if (!okA(b.a)) return res.status(400).json({ error: 'id' });
      if (b.closed) { await redis(['HSET', K.closed(s), b.a, '1']); await redis(['EXPIRE', K.closed(s), TTL]); }
      else await redis(['HDEL', K.closed(s), b.a]);
      return res.json({ ok: true });
    }
    if (op === 'img') {
      if (!okA(b.a) || !okD(b.d)) return res.status(400).json({ error: 'id' });
      return res.json({ img: await redis(['GET', K.img(s, b.a, b.d)]) });
    }
    if (op === 'mark') {
      if (!okA(b.a) || !okD(b.d)) return res.status(400).json({ error: 'id' });
      const field = b.a + '|' + b.d, v = await redis(['HGET', K.sub(s), field]);
      if (!v) return res.status(404).json({ error: 'missing' });
      const o = JSON.parse(v); o.ok = !!b.ok;
      await redis(['HSET', K.sub(s), field, JSON.stringify(o)]);
      return res.json({ ok: true });
    }
    return res.status(400).json({ error: 'op' });
  } catch (e) {
    return res.status(500).json({ error: 'server' });
  }
};
