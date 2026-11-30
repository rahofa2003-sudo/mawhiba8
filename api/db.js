// Vercel serverless function: tiny document store on Upstash Redis.
// Env: ADMIN_KEY (teacher password) + KV_REST_API_URL/KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL/TOKEN).
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOK = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const ADMIN = process.env.ADMIN_KEY || '';
const COLS = ['board', 'answers', 'bonus', 'meta', 'photos'];
const PUBLIC_READ = ['board', 'bonus', 'meta'];
const PUBLIC_WRITE = ['board', 'answers'];

async function redis(cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: 'Bearer ' + TOK }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}
const hk = (c) => 'mw:' + c;
const okId = (s) => typeof s === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(s);

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!URL_ || !TOK) return res.status(500).json({ error: 'storage not configured' });
  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const admin = !!ADMIN && b.key === ADMIN;
  const { op, col, id, data } = b;
  if (op === 'check') return res.json({ admin });
  if (!COLS.includes(col)) return res.status(400).json({ error: 'collection' });
  try {
    if (op === 'list') {
      if (!PUBLIC_READ.includes(col) && !admin) return res.status(403).json({ error: 'forbidden' });
      const arr = (await redis(['HGETALL', hk(col)])) || [];
      const docs = [];
      for (let i = 0; i < arr.length; i += 2) { try { docs.push({ id: arr[i], data: JSON.parse(arr[i + 1]) }); } catch (e) {} }
      return res.json({ docs });
    }
    if (!okId(id)) return res.status(400).json({ error: 'id' });
    if (op === 'get') {
      if (!PUBLIC_READ.includes(col) && !admin) return res.status(403).json({ error: 'forbidden' });
      const v = await redis(['HGET', hk(col), id]);
      return res.json({ exists: v != null, data: v ? JSON.parse(v) : null });
    }
    if (op === 'set') {
      if (!PUBLIC_WRITE.includes(col) && !admin) return res.status(403).json({ error: 'forbidden' });
      const s = JSON.stringify(data || {});
      if (s.length > 20000) return res.status(413).json({ error: 'too large' });
      await redis(['HSET', hk(col), id, s]);
      return res.json({ ok: true });
    }
    if (op === 'delete') {
      if (!admin) return res.status(403).json({ error: 'forbidden' });
      await redis(['HDEL', hk(col), id]);
      return res.json({ ok: true });
    }
    return res.status(400).json({ error: 'op' });
  } catch (e) {
    return res.status(500).json({ error: 'server' });
  }
};
