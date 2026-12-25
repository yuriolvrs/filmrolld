import { parseFeed } from '../../site/lib/films.js';

export async function onRequestGet({ request }) {
  const user = new URL(request.url).searchParams.get('user') ?? '';
  if (!/^\w{1,30}$/.test(user)) return Response.json({ error: 'bad-username' }, { status: 400 });
  try {
    const res = await fetch(`https://letterboxd.com/${user}/rss/`, { headers: { 'user-agent': 'Filmrolld' } });
    if (res.status === 404) return Response.json({ error: 'unknown-user' }, { status: 404 });
    if (!res.ok) return Response.json({ error: 'letterboxd', status: res.status }, { status: 502 });
    return Response.json({ films: parseFeed(await res.text()) }, { headers: { 'cache-control': 'no-store' } });
  } catch {
    return Response.json({ error: 'letterboxd' }, { status: 502 });
  }
}
