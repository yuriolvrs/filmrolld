import { pickMatch } from '../../site/lib/films.js';
import { shapeDetails, actorYear } from '../../site/lib/rewind.js';

const shape = m => ({
  tmdbId: m.id,
  tv: m.title === undefined,
  title: m.title ?? m.name,
  originalTitle: m.original_title ?? m.original_name,
  year: Number((m.release_date ?? m.first_air_date ?? '').slice(0, 4)) || null,
  // The first genre TMDB lists, for the tape lettering. Searches give ids, a film by id gives objects.
  genre: m.genre_ids?.[0] ?? m.genres?.[0]?.id ?? null,
  posterUrl: m.poster_path ? `https://image.tmdb.org/t/p/w342${m.poster_path}` : null,
});

async function tmdb(key, path, params = {}) {
  const url = new URL(`https://api.themoviedb.org/3/${path}`);
  const headers = { accept: 'application/json' };
  if (key.startsWith('eyJ')) headers.authorization = `Bearer ${key}`;
  else url.searchParams.set('api_key', key);
  for (const [name, value] of Object.entries(params)) if (value) url.searchParams.set(name, value);
  const res = await fetch(url, { headers });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`tmdb ${res.status}`);
  return res.json();
}

// ?id=&tv=  one film    ?posters=id&tv=  its other posters    ?title=&year=  best match    ?q=  search results for adding a film
// ?person=&year=  an actor's films from that year
// &details=1 adds what the year recap needs, so a film stays one request against the visitor's limit (D-48).
export async function onRequestGet({ request, env }) {
  const key = env.TMDB_API_KEY;
  if (!key) return Response.json({ error: 'no-key' }, { status: 500 });
  const p = new URL(request.url).searchParams;
  const id = p.get('id'), title = p.get('title')?.slice(0, 200), q = p.get('q')?.slice(0, 200);
  const year = /^\d{4}$/.test(p.get('year')) ? Number(p.get('year')) : null;
  const reply = body => Response.json(body, { headers: { 'cache-control': 'public, max-age=604800' } });
  const answer = async film => {
    if (film && p.has('details')) {
      const full = await tmdb(key, `${film.tv ? 'tv' : 'movie'}/${film.tmdbId}`, { append_to_response: 'credits,keywords,release_dates' });
      if (full) film.details = shapeDetails(full);
    }
    return reply({ film });
  };
  try {
    if (q) {
      const found = await tmdb(key, 'search/movie', { query: q });
      return reply({ films: found.results.slice(0, 8).map(shape) });
    }
    const person = p.get('person');
    if (/^\d{1,9}$/.test(person)) {
      const found = await tmdb(key, `person/${person}/movie_credits`);
      return reply({ titles: actorYear(found?.cast, year, new Date().toISOString().slice(0, 10)) });
    }
    const postersOf = p.get('posters');
    if (/^\d{1,9}$/.test(postersOf)) {
      const found = await tmdb(key, `${p.get('tv') === '1' ? 'tv' : 'movie'}/${postersOf}/images`, { include_image_language: 'en,null' });
      return reply({ posters: (found?.posters ?? []).map(x => x.file_path) });
    }
    if (/^\d{1,9}$/.test(id)) {
      const found = await tmdb(key, `${p.get('tv') === '1' ? 'tv' : 'movie'}/${id}`);
      return await answer(found && shape(found));
    }
    if (!title) return Response.json({ error: 'bad-request' }, { status: 400 });
    // Diaries also hold some TV miniseries, so TV is the last try.
    const searches = [['search/movie', { year }], ['search/movie', {}], ['search/tv', {}]];
    for (const [path, extra] of year ? searches : searches.slice(1)) {
      const found = await tmdb(key, path, { query: title, ...extra });
      const film = pickMatch({ title, year }, found.results.map(shape));
      if (film) return await answer(film);
    }
    return reply({ film: null });
  } catch {
    return Response.json({ error: 'tmdb' }, { status: 502 });
  }
}
