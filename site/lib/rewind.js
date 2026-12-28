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
  let streaks = [], running = [];
  for (const day of byDay.keys()) { // already in date order
    running = running.length && dayNumber(day) - dayNumber(running.at(-1)) === 1 ? [...running, day] : [day];
    if (running.length > (streaks[0]?.length ?? 0)) streaks = [running];
    else if (running.length === streaks[0].length) streaks.push(running);
  }
  const most = Math.max(0, ...[...byDay.values()].map(list => list.length));
  const busiest = [...byDay].filter(([, list]) => list.length === most).map(([day, list]) => ({ day, watches: list }));
  const runs = streaks.map(run => run.map(day => ({ day, watch: byDay.get(day)[0] })));
  const reviewed = watches.filter(w => w.reviewText).map(w => ({ watch: w, words: count(w.reviewText) }));
  return {
    year, watches, films: [...byFilm.values()],
    days: byDay.size,
    // The first of each is shown; the rest tie with it, for the person to choose from.
    streak: runs[0] ?? [], streaks: runs,
    busiest: busiest[0] ?? null, busiestDays: busiest,
    weekdays,
    words: reviewed.reduce((sum, r) => sum + r.words, 0),
    longest: reviewed.sort((a, b) => b.words - a.words)[0] ?? null,
  };
}

// What the share images say about a year beyond yearData.
export function yearFacts(data, details) {
  const months = Array(12).fill(0), genres = new Map();
  for (const w of data.watches) months[Number(w.watchedDate.slice(5, 7)) - 1]++;
  for (const film of data.films) for (const g of details.get(film.key)?.genres ?? []) genres.set(g, (genres.get(g) ?? 0) + 1);
  const minutes = data.watches.reduce((sum, w) => sum + (details.get(filmKey(w))?.runtime ?? 0), 0);
  const most = Math.max(...data.weekdays);
  return {
    months,
    hours: Math.round(minutes / 60),
    genre: [...genres].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null,
    nights: [1, 2, 3, 4, 5, 6, 0].filter(day => most && data.weekdays[day] === most), // Monday first
  };
}

// The first n of a ranked list. Where several tie for a place, the person's pick takes it (D-103).
export function order(ranked, score, picked = [], n = 3) {
  const shown = [];
  for (let i = 0; i < Math.min(n, ranked.length); i++) {
    const tied = ranked.filter(p => score(p) === score(ranked[i]) && !shown.includes(p));
    shown.push(tied.find(p => p.name === picked[i]) ?? tied[0]);
  }
  return shown;
}

// The three people in the most films (two or more), and the three best rated with three or more.
export function rankPeople(films, details, role, picked = {}) {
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
  const allMost = all.filter(p => p.count > 1).sort(by('count', 'average'));
  const allTop = all.filter(p => p.count > 2 && p.average).sort(by('average', 'count'));
  const everyone = [...all].sort(by('count', 'average')); // one film is enough to be someone's favorite
  return { most: order(allMost, p => p.count, picked.most), top: order(allTop, p => p.average, picked.top), allMost, allTop, everyone };
}

const person = p => ({ id: p.id, name: p.name, photo: p.profile_path ? `https://image.tmdb.org/t/p/w342${p.profile_path}` : null });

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
    votes: m.vote_count ?? 0,
    score: m.vote_average ? m.vote_average / 2 : null, // out of 5, like the diary
  };
}

// The films seen this year that also came out this year, with how long after release each was first seen.
export function releases(films, details, year) {
  return films.flatMap(film => {
    const d = details.get(film.key);
    if (!d?.released?.startsWith(`${year}-`)) return [];
    const seen = film.watches.map(w => w.watchedDate).sort()[0];
    return [{ film, d, seen, after: Math.round(dayNumber(seen) - dayNumber(d.released)) }];
  });
}

// An actor's films from one year, best known first, leaving out documentaries and appearances as themselves.
export function actorYear(credits, year, today) {
  return [...new Set((credits ?? [])
    .filter(c => c.release_date?.startsWith(`${year}-`) && c.release_date <= today
      && !c.genre_ids?.includes(99) && !/\b(self|himself|herself|themselves)\b/i.test(c.character ?? ''))
    .sort((a, b) => b.popularity - a.popularity).map(c => c.title))].slice(0, 5);
}

// Sweet 16 (the code still says bingo): the 16 films of 2026 at the top of Letterboxd's popularity order,
// read by the owner on 2026-12-29 (D-105). [TMDB id, title, poster]
// shortcut: a fixed list, redo it for another year.
export const BINGO = { 2026: [
  [1368337, 'The Odyssey', '5rhTDKUhPYvpdQIijFIs5VoWsON'],
  [687163, 'Project Hail Mary', 'kWZ7RkvFqxjgmSzveIF4NwOG9qW'],
  [969681, 'Spider-Man: Brand New Day', 'bjiS5ipwxb9JFy3XRRN4OAilSeX'],
  [1339713, 'Obsession', 'bRwnj8WEKBCvmfeUNOukJPwB43K'],
  [1325734, 'The Drama', 'rnIOUhzwJDfgQakx8EjoNyItKgs'],
  [1003596, 'Avengers: Doomsday', '3DSrNTHvf7Kiaz6yCqx1665pm9T'],
  [1300968, 'The Hunger Games: Sunrise on the Reaping', '5ffVOGY3x3Sn3jovzvycJeizpks'],
  [1423191, 'Resident Evil', 'gAgWJhUSQWCgtKR8170nMkYlBda'],
  [1765072, 'You Can See Everything', '1CfIdJEAm3m1bgZ0jgjmZRxiCi5'],
  [936075, 'Michael', 'dueFqKLvjftnELZaGYwY7xinfaI'],
  [1375441, 'Primetime', 'lmrulvLbmaejTix1YaMxo1oGhH1'],
  [1314481, 'The Devil Wears Prada 2', 'fCAURTUx3YfsJ8k9I0UamjSILiR'],
  [1316092, 'Wuthering Heights', 'tHEUPDaoE9qZHNT6d6Bo4jKedbr'],
  [1170608, 'Dune: Part Three', 'd43fvHQsIMa4kpyhKXw0haEJIvI'],
  [950028, 'The Invite', 'b7Dr8Chzse8VagexAporUu2RtLx'],
  [1084244, 'Toy Story 5', 'sfQtVlIHljToOwYjhe21KPGzZWK'],
] };
