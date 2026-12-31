// Pure data functions, shared by the page, the server functions and the tests.

export function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head = [], ...body] = rows;
  return body.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

export function filmsFromExport(files) {
  if (!files['diary.csv']) throw new Error('no diary.csv');
  const diary = parseCsv(files['diary.csv']);
  if (diary.length && !('Watched Date' in diary[0])) throw new Error('unknown diary.csv');
  const reviews = new Map(parseCsv(files['reviews.csv'] ?? '').map(r => [r['Letterboxd URI'], r.Review]));
  // profile.csv also holds the email and real name: take Username and nothing else.
  const username = parseCsv(files['profile.csv'] ?? '')[0]?.Username ?? '';
  const films = diary.filter(r => r.Name && r['Watched Date']).map(r => ({
    title: r.Name,
    year: Number(r.Year) || null,
    watchedDate: r['Watched Date'],
    rating: Number(r.Rating) || null,
    rewatch: r.Rewatch === 'Yes',
    reviewText: reviews.has(r['Letterboxd URI']) ? reviewPlain(reviews.get(r['Letterboxd URI'])) : null,
  }));
  // The diary keeps the rating given at the time; ratings.csv has the current one.
  const latest = Object.fromEntries(parseCsv(files['ratings.csv'] ?? '').filter(r => r.Name && Number(r.Rating))
    .map(r => [filmKey({ title: r.Name, year: Number(r.Year) || null }), Number(r.Rating)]));
  return { username, films: byDate(films), latest };
}

const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = s => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (all, e) => {
  if (e[0] !== '#') return entities[e] ?? all;
  const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1));
  return n <= 0x10ffff ? String.fromCodePoint(n) : all;
});

// Review HTML to plain text that keeps the writer's line breaks. A "<" that does not open a tag stays.
const reviewPlain = html => decode(html.replace(/\r\n?/g, '\n')
  .replace(/<br\s*\/?>\n?/gi, '\n')
  .replace(/<\/(p|blockquote)>\s*|\s*<blockquote[^>]*>/gi, '\n\n')
  .replace(/<\/?[a-z][^>]*>/gi, ''))
  .replace(/[^\S\n]*\n[^\S\n]*/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

// The feed has at most 10 films and 10 lists. Lists have no watched date and are skipped.
export function parseFeed(xml) {
  const films = [];
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const tag = name => {
      const m = item.match(new RegExp(`<${name}(?: [^>]*)?>([\\s\\S]*?)</${name}>`));
      return m ? decode(m[1].trim()) : '';
    };
    const title = tag('letterboxd:filmTitle'), watchedDate = tag('letterboxd:watchedDate');
    if (!title || !watchedDate) continue;
    const body = item.match(/<!\[CDATA\[([\s\S]*?)\]\]>/)?.[1] ?? '';
    films.push({
      title,
      year: Number(tag('letterboxd:filmYear')) || null,
      watchedDate,
      rating: Number(tag('letterboxd:memberRating')) || null,
      rewatch: tag('letterboxd:rewatch') === 'Yes',
      reviewText: tag('guid').startsWith('letterboxd-review')
        ? reviewPlain(body.replace(/<p><img[^>]*><\/p>/, ''))
        : null,
      tmdbId: Number(tag('tmdb:movieId')) || undefined,
    });
  }
  return byDate(films.reverse()); // the feed lists newest first
}

// Alphabetical as a shelf is: a leading "The", "A" or "An" does not count, so The Holdovers is under H.
const shelved = title => title.replace(/^(the|an|a)\s+/i, '');
export const byName = (a, b) => shelved(a).localeCompare(shelved(b));

const byDate = films => films.sort((a, b) => a.watchedDate.localeCompare(b.watchedDate));

export const monthOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

// Days 1 to 7 open on the previous month.
export const defaultMonth = (today = new Date()) =>
  monthOf(new Date(today.getFullYear(), today.getMonth() - (today.getDate() <= 7 ? 1 : 0), 1));

export const monthFilms = (films, month, reviewedOnly = false) =>
  byDate(films.filter(f => f.watchedDate.startsWith(month) && (!reviewedOnly || f.reviewText != null)));

export const filmKey = f => `${f.title.toLowerCase()}|${f.year ?? ''}`;

export function stats(films) {
  const rated = films.filter(f => f.rating);
  return {
    watches: films.length,
    films: new Set(films.map(filmKey)).size,
    average: rated.length ? rated.reduce((sum, f) => sum + f.rating, 0) / rated.length : null,
  };
}

const plain = s => s.normalize('NFKD').replace(/\p{M}/gu, '').replace(/&/g, 'and').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();

// Letterboxd and TMDB can disagree on the year by one, so among same-titled films
// within a year, TMDB's order (most relevant first) beats the exact year.
export function pickMatch({ title, year }, candidates) {
  const near = candidates.filter(c => !year || Math.abs(c.year - year) <= 1);
  const named = c => [c.title, c.originalTitle].some(t => t && plain(t) === plain(title));
  return near.find(named)
    ?? near.find(c => c.year === year)
    ?? near[0]
    ?? null;
}
