// 2026 Rewind: the year's numbers. Pure, shared by the page, the film lookup and the tests.
import { filmKey } from './films.js';

// Until June the recap is still about the year before.
export const rewindYear = (today = new Date()) => today.getFullYear() - (today.getMonth() < 6 ? 1 : 0);

const count = text => text.split(/\s+/).filter(Boolean).length;
const dayNumber = date => Date.parse(date) / 86400000;

// latest: the current rating of each film, from ratings.csv. Diary entries keep old ones.
export function yearData(all, latest, year) {
  const watches = all.filter(f => !f.excluded && f.watchedDate.startsWith(`${year}-`))
    .sort((a, b) => a.watchedDate.localeCompare(b.watchedDate));
  const byFilm = new Map(), byDay = new Map(), weekdays = Array(7).fill(0);
  for (const watch of watches) {
    const key = filmKey(watch), film = byFilm.get(key) ?? { key, title: watch.title, year: watch.year, rating: null, watches: [] };
    film.watches.push(watch);
    film.rating = latest?.[key] ?? watch.rating ?? film.rating;
    byFilm.set(key, film);
    byDay.set(watch.watchedDate, [...byDay.get(watch.watchedDate) ?? [], watch]);
    weekdays[new Date(watch.watchedDate).getUTCDay()]++;
  }
  let streak = [], running = [];
  for (const day of byDay.keys()) { // already in date order
    running = running.length && dayNumber(day) - dayNumber(running.at(-1)) === 1 ? [...running, day] : [day];
    if (running.length > streak.length) streak = running;
  }
  const busiest = [...byDay].sort((a, b) => b[1].length - a[1].length)[0] ?? null;
  const reviewed = watches.filter(w => w.reviewText).map(w => ({ watch: w, words: count(w.reviewText) }));
  return {
    year, watches, films: [...byFilm.values()],
    days: byDay.size,
    streak: streak.map(day => ({ day, watch: byDay.get(day)[0] })),
    busiest: busiest && { day: busiest[0], watches: busiest[1] },
    weekdays,
    words: reviewed.reduce((sum, r) => sum + r.words, 0),
    longest: reviewed.sort((a, b) => b.words - a.words)[0] ?? null,
  };
}

// The three people in the most films (two or more), and the three best rated with three or more.
export function rankPeople(films, details, role) {
  const people = new Map();
  for (const film of films) for (const person of details.get(film.key)?.[role] ?? []) {
    const found = people.get(person.name) ?? { ...person, films: [] };
    if (!found.films.includes(film)) found.films.push(film);
    people.set(person.name, found);
  }
  const all = [...people.values()];
  for (const p of all) {
    const rated = p.films.filter(f => f.rating);
    p.average = rated.reduce((sum, f) => sum + f.rating, 0) / (rated.length || 1);
    p.films.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  }
  const by = (first, then) => (a, b) => b[first] - a[first] || b[then] - a[then] || a.name.localeCompare(b.name);
  all.forEach(p => { p.count = p.films.length; });
  return {
    most: all.filter(p => p.count > 1).sort(by('count', 'average')).slice(0, 3),
    top: all.filter(p => p.count > 2 && p.average).sort(by('average', 'count')).slice(0, 3),
  };
}

const person = p => ({ name: p.name, photo: p.profile_path ? `https://image.tmdb.org/t/p/w342${p.profile_path}` : null });

// A TMDB film or series with its credits, keywords and release dates, cut to what the recap uses.
export function shapeDetails(m) {
  // Cinema date, not the festival premiere that release_date can be.
  const cinemas = (m.release_dates?.results ?? []).flatMap(r => r.release_dates)
    .filter(d => d.type === 2 || d.type === 3).map(d => d.release_date.slice(0, 10)).sort();
  return {
    runtime: m.runtime ?? ((m.episode_run_time?.[0] ?? 0) * (m.number_of_episodes ?? 0) || null),
    genres: (m.genres ?? []).map(g => g.name),
    directors: (m.created_by ?? m.credits?.crew?.filter(c => c.job === 'Director') ?? []).map(person),
    cast: (m.credits?.cast ?? []).slice(0, 10).map(person),
    composers: (m.credits?.crew ?? []).filter(c => c.job === 'Original Music Composer').map(person),
    released: cinemas[0] ?? (m.release_date || m.first_air_date || null),
    keywords: (m.keywords?.keywords ?? m.keywords?.results ?? []).map(k => k.name),
    series: m.belongs_to_collection?.name ?? null,
  };
}
