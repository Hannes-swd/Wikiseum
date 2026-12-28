// Kleiner Speicher für Spielstände: Redis (REDIS_URL / KV_URL aus dem Vercel Marketplace),
// sonst nur im Arbeitsspeicher (lokal zum Testen; auf Vercel ohne Redis nicht dauerhaft).
// nur echte Adressen (während der Einrichtung steht dort ein Platzhalter)
const url = [process.env.REDIS_URL, process.env.KV_URL].find((u) => /^rediss?:\/\//.test(u || '')) || null;
let redis = null;
async function client() {
  if (!url) return null;
  if (!redis) {
    redis = (async () => {
      const { createClient } = await import('redis');
      const c = createClient({ url });
      c.on('error', () => {});
      await c.connect();
      return c;
    })().catch((e) => { redis = null; throw e; });
  }
  return redis;
}

const mem = new Map(); // key -> { v, exp }
const memGet = (k) => { const e = mem.get(k); if (!e) return null; if (e.exp && e.exp < Date.now()) { mem.delete(k); return null; } return e.v; };

export const persistent = !!url;

export async function getJson(key) {
  const r = await client();
  if (r) { const v = await r.get(key); return v ? JSON.parse(v) : null; }
  return memGet(key);
}
export async function setJson(key, value, ttlSec) {
  const r = await client();
  if (r) { await r.set(key, JSON.stringify(value), ttlSec ? { EX: ttlSec } : undefined); return; }
  mem.set(key, { v: value, exp: ttlSec ? Date.now() + ttlSec * 1000 : 0 });
}
export async function del(key) {
  const r = await client();
  if (r) { await r.del(key); return; }
  mem.delete(key);
}
// Hash: ein Eintrag pro Spieler
export async function hset(key, field, value, ttlSec) {
  const r = await client();
  if (r) { await r.hSet(key, field, JSON.stringify(value)); if (ttlSec) await r.expire(key, ttlSec); return; }
  const h = memGet(key) || {};
  h[field] = value;
  mem.set(key, { v: h, exp: ttlSec ? Date.now() + ttlSec * 1000 : 0 });
}
export async function hget(key, field) {
  const r = await client();
  if (r) { const v = await r.hGet(key, field); return v ? JSON.parse(v) : null; }
  return (memGet(key) || {})[field] || null;
}
export async function hgetall(key) {
  const r = await client();
  if (r) { const o = await r.hGetAll(key); return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, JSON.parse(v)])); }
  return { ...(memGet(key) || {}) };
}
export async function hdel(key, field) {
  const r = await client();
  if (r) { await r.hDel(key, field); return; }
  const o = memGet(key);
  if (o) delete o[field];
}

// Gemeinsames Tagesrätsel auch bei gleichzeitigen ersten Zugriffen.
export async function firstJson(key,value,ttlSec) {
  const r=await client();
  if (r) {
    await r.set(key,JSON.stringify(value),{NX:true, EX:ttlSec});
    return getJson(key);
  }
  if (!memGet(key)) mem.set(key,{v:value,exp:Date.now()+1000*ttlSec});
  return memGet(key);
}
