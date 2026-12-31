import test from 'node:test';
import assert from 'node:assert/strict';
import { drawTickets, TICKETS, TITLED, colours } from '../site/lib/tickets.js';
import { daysLate, lettersFor } from '../site/lib/store.js';
import { best } from '../site/lib/cinema.js';
import { drawGrid, fontsFor, LAYOUTS } from '../site/lib/grid.js';

// A stand-in canvas that fails on any NaN or negative radius, which a real one ignores silently.
function fake() {
  const gradient = { addColorStop() {} };
  return new Proxy({}, {
    get: (seen, key) => seen[key] ?? (key === 'measureText' ? t => ({ width: String(t).length * 9, actualBoundingBoxAscent: 8 })
      : key === 'createLinearGradient' || key === 'createRadialGradient' ? () => gradient
      : (...args) => {
        for (const a of args) if (typeof a === 'number') assert.ok(Number.isFinite(a), `${key} got ${a}`);
        if (key === 'arc') assert.ok(args[2] > 0, `arc radius ${args[2]}`);
      }),
  });
}

test('every ticket layout draws short and long months', () => {
  for (const layout of Object.keys(TICKETS)) for (const size of ['story', 'post', 'square']) for (const n of [1, 2, 16, 32, 60]) {
    const films = Array.from({ length: n }, (_, i) => ({ title: `A rather long film title ${i}`, rating: 4.5, watchedDate: '2026-11-07' }));
    drawTickets(fake(), { layout, size, theme: 'dark', month: 'November', year: 2026, films, favorite: films[0], review: 'Loved it.',
      count: `${n} films`, average: '4.0', username: 'someone', ratings: true, page: 1, pageCount: 1, seed: 3 }, new Map());
  }
});

test('layouts draw with ratings, username and review off, and half or missing ratings', () => {
  const films = [4.5, null, 2, 3.5].map((rating, i) => ({ title: 'Heat', rating, watchedDate: `2026-11-0${i + 1}` }));
  for (const layout of Object.keys(TICKETS)) for (const ratings of [true, false]) {
    drawTickets(fake(), { layout, size: 'post', theme: 'light', month: 'November', year: 2026, films, review: '',
      count: '4 films', average: '', username: null, ratings, page: 1, pageCount: 1, seed: 3 }, new Map());
  }
});

test('every font a layout draws with is one it asks to have loaded', () => {
  const genres = [28, 878, 16, 35, 80, 18, 10749, 27, 37, undefined];
  const films = genres.map((genre, i) => ({ title: 'Heat', genre, rating: 4.5, watchedDate: `2026-11-${10 + i}` }));
  for (const layout of Object.keys({ ...LAYOUTS, ...TICKETS })) for (const size of ['story', 'post', 'square']) {
    const used = new Set(), ctx = fake();
    const spy = new Proxy(ctx, { set: (t, k, v) => { if (k === 'font') used.add(v.match(/px '([^']+)'/)?.[1]); return Reflect.set(t, k, v); } });
    (layout in TICKETS ? drawTickets : drawGrid)(spy, { layout, size, theme: 'dark', month: 'November', year: 2026, films, favorite: films[0], faves: films.slice(0, 4),
      review: 'Loved it.', count: '10 films', average: '4.5', fiveStars: 0, username: 'someone', ratings: true, page: 1, pageCount: 1, seed: 3 }, new Map());
    for (const family of used) assert.ok(fontsFor(layout).some(f => f.includes(`'${family}'`)), `${layout} draws with ${family}`);
  }
});

test('layouts with a titles switch draw titles only when it is on', () => {
  const films = [{ title: 'Heat', rating: 4.5, watchedDate: '2026-11-07' }, { title: 'Heat', watchedDate: '2026-11-08' }];
  const count = (layout, titles) => {
    let drawn = 0;
    const spy = new Proxy(fake(), { get: (t, k) => (k === 'fillText' ? value => { drawn += /heat/i.test(value); } : t[k]) });
    (layout in TICKETS ? drawTickets : drawGrid)(spy, { layout, size: 'story', theme: 'dark', month: 'November', year: 2026, films, review: '',
      count: '2 films', average: '4.5', username: null, ratings: true, titles, page: 1, pageCount: 1, seed: 3 },
    new Map(films.map(f => [f, { width: 2, height: 3 }]))); // with posters, or their stand-ins write the title
    return drawn;
  };
  for (const layout of Object.keys(TITLED)) {
    assert.ok(count(layout, true) > count(layout, false), `${layout} loses titles when off`);
    // Shelf cases keep the title on their spine, and the counter board stays a list of films.
    if (!['rack', 'aisles', 'counter'].includes(layout)) assert.equal(count(layout, false), 0, layout);
  }
});

test('Favorites titles only its picks once a month passes 30 films', () => {
  const films = Array.from({ length: 40 }, (_, i) => ({ title: `Heat ${i}`, watchedDate: '2026-11-07' }));
  const titled = new Set();
  const spy = new Proxy(fake(), { get: (t, k) => (k === 'fillText' ? value => { if (/^Heat/.test(value)) titled.add(value); } : t[k]) });
  drawGrid(spy, { layout: 'row', size: 'story', theme: 'dark', month: 'November', year: 2026, films, faves: films.slice(0, 4),
    count: '40 films', average: '', username: null, ratings: false, titles: true, page: 1, pageCount: 1 },
  new Map(films.map(f => [f, { width: 2, height: 3 }])));
  assert.equal(titled.size, 4);
});

test('late fees count the days after the month ends; tapes letter by genre', () => {
  assert.equal(daysLate(2026, 10, new Date(2026, 11, 3, 23)), 3);
  assert.equal(daysLate(2026, 11, new Date(2026, 11, 26)), 0);
  assert.equal(daysLate(2026, 11, new Date(2027, 0, 1)), 1);
  assert.equal(lettersFor(37)[1], "'Rye', serif");
  assert.equal(lettersFor(undefined)[2], 600);
});

test('the colour shuffle repeats for the same seed', () => {
  assert.deepEqual(colours(20, 3, 7), colours(20, 3, 7));
  assert.notDeepEqual(colours(20, 3, 7), colours(20, 3, 8));
});

test('a rewatched film gets one screen, the favorite first', () => {
  const films = [{ title: 'Heat', rating: 5 }, { title: 'Heat', rating: 5 }, { title: 'Ran', rating: 3 }, { title: 'Up', rating: 4 }];
  assert.deepEqual(best({ films, favorite: films[2] }).map(f => f.title), ['Ran', 'Heat', 'Up']);
  assert.deepEqual(best({ films, favorite: undefined }).map(f => f.title), ['Heat', 'Up', 'Ran']);
});
