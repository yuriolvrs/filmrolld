import test from 'node:test';
import assert from 'node:assert/strict';
import { rewindYear, yearData, rankPeople, shapeDetails, releases, actorYear, yearFacts, BINGO } from '../site/lib/rewind.js';

const watch = (title, watchedDate, rating = null, reviewText = null) => ({ title, year: 2000, watchedDate, rating, reviewText });

test('year numbers: latest rating, streak, busiest day, longest review', () => {
  const data = yearData([
    watch('Old', '2025-12-31', 5),
    watch('A', '2026-01-01', 2, 'one two'),
    watch('A', '2026-01-02', 3),
    watch('B', '2026-01-02', 4, 'one two three'),
    watch('C', '2026-01-03'),
    watch('D', '2026-03-01', 1),
    { ...watch('Gone', '2026-01-04', 5), excluded: true },
  ], { 'a|2000': 4.5 }, 2026);
  assert.equal(data.watches.length, 5);
  assert.deepEqual(data.films.map(f => [f.title, f.rating, f.watches.length]), [['A', 4.5, 2], ['B', 4, 1], ['C', null, 1], ['D', 1, 1]]);
  assert.equal(data.days, 4);
  assert.deepEqual(data.streak.map(s => s.day), ['2026-01-01', '2026-01-02', '2026-01-03']);
  assert.equal(data.busiest.day, '2026-01-02');
  assert.equal(data.words, 5);
  assert.equal(data.longest.watch.title, 'B');
});

test('an empty year has no busiest day or review', () => {
  const data = yearData([], {}, 2026);
  assert.equal(data.busiest, null);
  assert.equal(data.longest, null);
  assert.deepEqual(data.streak, []);
});

test('the recap is about last year until June', () => {
  assert.equal(rewindYear(new Date(2026, 11, 31)), 2026);
  assert.equal(rewindYear(new Date(2027, 0, 5)), 2026);
  assert.equal(rewindYear(new Date(2027, 6, 1)), 2027);
});

test('people: the most watched, and the best rated with three films or more', () => {
  const films = [5, 1, 1, 1, 4, 4, 4].map((rating, i) => ({ key: String(i), rating }));
  const by = (...names) => ({ directors: names.map(name => ({ name })) });
  const details = new Map([['0', by('Once')], ['1', by('Busy', 'Two')], ['2', by('Busy', 'Two')], ['3', by('Busy')], ['4', by('Busy', 'Good')], ['5', by('Good')], ['6', by('Good')]]);
  const { most, top } = rankPeople(films, details, 'directors');
  assert.deepEqual(most.map(p => p.name), ['Busy', 'Good', 'Two']);
  assert.deepEqual(top.map(p => p.name), ['Good', 'Busy']);
  assert.deepEqual(rankPeople(films.slice(0, 1), details, 'directors').most, []);
});

test('details: cinema date beats the premiere, directors only from the crew', () => {
  const d = shapeDetails({
    runtime: 100, release_date: '2025-09-05', genres: [{ name: 'Horror' }],
    release_dates: { results: [{ release_dates: [{ type: 1, release_date: '2025-09-05T00:00:00Z' }, { type: 3, release_date: '2026-05-15T00:00:00Z' }] }] },
    credits: { crew: [{ job: 'Director', name: 'X' }, { job: 'Writer', name: 'Y' }, { job: 'Original Music Composer', name: 'M' }], cast: [{ name: 'Z', profile_path: '/z.jpg' }] },
  });
  assert.equal(d.released, '2026-05-15');
  assert.deepEqual(d.directors.map(p => p.name), ['X']);
  assert.deepEqual(d.composers.map(p => p.name), ['M']);
  assert.equal(d.cast[0].photo, 'https://image.tmdb.org/t/p/w342/z.jpg');
  assert.equal(shapeDetails({ release_date: '2000-01-01' }).released, '2000-01-01');
});

test('releases: only this year, counted from the first watch', () => {
  const films = [{ key: 'a', watches: [{ watchedDate: '2026-03-05' }, { watchedDate: '2026-03-01' }] }, { key: 'old', watches: [{ watchedDate: '2026-03-01' }] }];
  const out = releases(films, new Map([['a', { released: '2026-03-01' }], ['old', { released: '1999-01-01' }]]), 2026);
  assert.deepEqual(out.map(r => [r.film.key, r.seen, r.after]), [['a', '2026-03-01', 0]]);
});

test('an actor\'s year: no other years, no unreleased, no playing themselves', () => {
  const credit = (title, release_date, popularity, more = {}) => ({ title, release_date, popularity, character: 'Someone', ...more });
  assert.deepEqual(actorYear([
    credit('Small', '2026-02-01', 1), credit('Big', '2026-05-01', 9), credit('Old', '2025-05-01', 5), credit('Later', '2026-12-31', 5),
    credit('Chat', '2026-01-01', 5, { character: 'Self' }), credit('Doc', '2026-01-01', 5, { genre_ids: [99] }),
  ], 2026, '2026-12-28'), ['Big', 'Small']);
  assert.equal(BINGO[2026].length, 16);
});

test('share image facts: months, hours, top genre and film night', () => {
  const data = yearData([watch('A', '2026-01-05'), watch('B', '2026-01-12'), watch('C', '2026-03-03')], {}, 2026);
  const details = new Map([['a|2000', { runtime: 100, genres: ['Drama', 'Action'] }], ['b|2000', { runtime: 80, genres: ['Action'] }]]);
  const facts = yearFacts(data, details);
  assert.deepEqual(facts.months.slice(0, 3), [2, 0, 1]);
  assert.equal(facts.hours, 3);
  assert.equal(facts.genre, 'Action');
  assert.deepEqual(facts.nights, [1]); // Mondays
  assert.deepEqual(yearFacts(yearData([], {}, 2026), new Map()).nights, []);
});

test('ties: a pick takes a tied place, and nothing else', () => {
  const films = Array.from({ length: 7 }, (_, i) => ({ key: String(i), rating: i < 4 ? 4 : 2 }));
  const by = name => ({ directors: [{ name }] });
  const details = new Map(['A', 'A', 'B', 'B', 'C', 'C', 'C'].map((name, i) => [String(i), by(name)]));
  const names = picked => rankPeople(films, details, 'directors', picked).most.map(p => p.name);
  assert.deepEqual(names(), ['C', 'A', 'B']);
  assert.deepEqual(names({ most: ['A', 'B', 'A'] }), ['C', 'B', 'A']); // C has more films, so A cannot take first
});

test('ties: every longest run and busiest day is kept', () => {
  const films = ['01', '02', '05', '06'].flatMap(d => [d, d]).map((d, i) => ({ title: `F${i}`, watchedDate: `2026-01-${d}` }));
  const data = yearData(films, {}, 2026);
  assert.deepEqual(data.streaks.map(s => s[0].day), ['2026-01-01', '2026-01-05']);
  assert.equal(data.busiestDays.length, 4);
  assert.equal(data.busiest.day, '2026-01-01');
});
