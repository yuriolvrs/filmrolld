// Keeps one visitor from hammering the lookups.
// shortcut: counts live in one server's memory, so this is a speed bump, not a wall; use a paid or KV-backed limiter if abused.
const LIMIT = 200, WINDOW = 60_000; // a full 60-film month is about 60 lookups
const seen = new Map();

export async function onRequest({ request, next }) {
  const ip = request.headers.get('cf-connecting-ip') ?? 'local', now = Date.now();
  if (seen.size > 5000) seen.clear();
  let hit = seen.get(ip);
  if (!hit || now >= hit.until) seen.set(ip, hit = { count: 0, until: now + WINDOW });
  if (++hit.count > LIMIT)
    return Response.json({ error: 'slow-down' }, { status: 429, headers: { 'retry-after': String(Math.ceil((hit.until - now) / 1000)) } });
  return next();
}
