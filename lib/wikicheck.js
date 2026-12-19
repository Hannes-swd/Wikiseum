// Prüft auf dem Server, ob ein gemeldeter Weg wirklich über Links von Wikipedia führt.
const UA = 'Wikiseum/1.0 (https://wikiseum.hannes-swd.com)';
const api = (lang) => `https://${lang}.wikipedia.org/w/api.php`;

async function q(lang, params) {
  const u = new URL(api(lang));
  for (const [k, v] of Object.entries({ format: 'json', formatversion: '2', ...params })) u.searchParams.set(k, v);
  const r = await fetch(u, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA } });
  if (!r.ok) throw new Error('Wikipedia antwortet nicht');
  return r.json();
}

// Titel -> kanonischer Titel (Normalisierung + Weiterleitungen)
export async function canonical(lang, titles) {
  const out = new Map();
  const uniq = [...new Set(titles)];
  for (let i = 0; i < uniq.length; i += 50) {
    const part = uniq.slice(i, i + 50);
    const d = await q(lang, { action: 'query', redirects: '1', titles: part.join('|') });
    const norm = new Map((d.query?.normalized || []).map((x) => [x.from, x.to]));
    const red = new Map((d.query?.redirects || []).map((x) => [x.from, x.to]));
    const missing = new Set((d.query?.pages || []).filter((p) => p.missing || p.invalid).map((p) => p.title));
    for (const t of part) {
      let c = norm.get(t) || t;
      c = red.get(c) || c;
      out.set(t, missing.has(c) ? null : c);
    }
  }
  return out;
}

// Titel aus der Wikipedia "from" in die Sprache "to" übersetzen (Sprachlinks). Map: Titel -> Titel oder null
export async function translate(from, to, titles) {
  const out = new Map();
  if (from === to) { for (const t of titles) out.set(t, t); return out; }
  const d = await q(from, { action: 'query', redirects: '1', prop: 'langlinks', lllang: to, lllimit: 'max', titles: titles.join('|') });
  const norm = new Map((d.query?.normalized || []).map((x) => [x.from, x.to]));
  const red = new Map((d.query?.redirects || []).map((x) => [x.from, x.to]));
  const byTitle = new Map((d.query?.pages || []).map((p) => [p.title, p.langlinks?.[0]?.title || null]));
  for (const t of titles) {
    let c = norm.get(t) || t;
    c = red.get(c) || c;
    out.set(t, byTitle.get(c) || null);
  }
  return out;
}

async function hasLink(lang, from, to) {
  const d = await q(lang, { action: 'query', titles: from, prop: 'links', pltitles: to, pllimit: '1' });
  return !!d.query?.pages?.[0]?.links?.length;
}

/**
 * steps: [{ via, back }] — via ist der Linktitel, so wie er im Artikel steht.
 * Liefert { ok, reason }.
 */
export async function checkPath(lang, start, target, steps) {
  if (!Array.isArray(steps) || steps.length < 1 || steps.length > 80) return { ok: false, reason: { code: 'invalid' } };
  const vias = steps.map((s) => String(s?.via || '').slice(0, 300));
  const canon = await canonical(lang, vias);
  const visited = [start];
  let cur = start;
  const checks = [];
  for (let i = 0; i < steps.length; i++) {
    const next = canon.get(vias[i]);
    if (!next) return { ok: false, reason: { code: 'unknown', title: vias[i] } };
    if (steps[i].back) {
      if (!visited.includes(next)) return { ok: false, reason: { code: 'badback' } };
    } else {
      const from = cur, via = vias[i];
      checks.push(hasLink(lang, from, via).then((ok) => ok || hasLink(lang, from, next)).then((ok) => ok || Promise.reject(Object.assign(new Error('nolink'), { reason: { code: 'nolink', from, to: next } }))));
    }
    visited.push(next);
    cur = next;
  }
  if (cur !== target) return { ok: false, reason: { code: 'notarget' } };
  try { await Promise.all(checks); } catch (e) { return { ok: false, reason: e.reason || { code: 'invalid' } }; }
  return { ok: true };
}
