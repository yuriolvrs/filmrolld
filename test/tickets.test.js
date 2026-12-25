import test from 'node:test';
import assert from 'node:assert/strict';
import { drawTickets, TICKETS, colours } from '../site/lib/tickets.js';

// A stand-in canvas that fails on any NaN or negative radius, which a real one ignores silently.
function fake() {
  const gradient = { addColorStop() {} };
  return new Proxy({}, {
    get: (seen, key) => seen[key] ?? (key === 'measureText' ? t => ({ width: String(t).length * 9 })
      : key === 'createLinearGradient' ? () => gradient
      : (...args) => {
        for (const a of args) if (typeof a === 'number') assert.ok(Number.isFinite(a), `${key} got ${a}`);
        if (key === 'arc') assert.ok(args[2] > 0, `arc radius ${args[2]}`);
      }),
  });
}

test('every ticket layout draws short and long months', () => {
  for (const layout of Object.keys(TICKETS)) for (const size of ['story', 'post']) for (const n of [1, 2, 16, 32, 60]) {
    const films = Array.from({ length: n }, (_, i) => ({ title: `A rather long film title ${i}`, rating: 4.5, watchedDate: '2026-11-07' }));
    drawTickets(fake(), { layout, size, theme: 'dark', month: 'November', year: 2026, films, favorite: films[0], review: 'Loved it.',
      count: `${n} films`, average: '4.0', username: 'someone', ratings: true, page: 1, pageCount: 1, seed: 3 }, new Map());
  }
});

test('the colour shuffle repeats for the same seed', () => {
  assert.deepEqual(colours(20, 3, 7), colours(20, 3, 7));
  assert.notDeepEqual(colours(20, 3, 7), colours(20, 3, 8));
});
