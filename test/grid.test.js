import test from 'node:test';
import assert from 'node:assert/strict';
import { place, pages, wrap, drawGrid, SIZES } from '../site/lib/grid.js';

test('posters stay inside the box and never overlap', () => {
  const boxes = [{ x: 10, y: 100, w: 340, h: 460 }, { x: 92, y: 8, w: 260, h: 434 }, { x: 10, y: 80, w: 340, h: 220 }];
  for (const box of boxes) for (const favorite of [false, true]) for (const n of [1, 2, 3, 16, 32, 60]) {
    const cells = place(box, n, { favorite, label: favorite ? 0 : 14 });
    assert.equal(cells.length, n);
    for (const [i, a] of cells.entries()) {
      assert.ok(a.w > 0 && a.h > 0);
      assert.ok(a.x >= box.x - 0.01 && a.y >= box.y - 0.01 && a.x + a.w <= box.x + box.w + 0.01 && a.y + a.h <= box.y + box.h + 0.01, `${n} films leave the box`);
      for (const b of cells.slice(i + 1))
        assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${n} films overlap`);
    }
  }
});

test('long months split into images and drop nothing', () => {
  const films = Array.from({ length: 130 }, (_, i) => i);
  assert.deepEqual(pages(films).map(p => p.length), [60, 60, 10]);
  assert.deepEqual(pages(films).flat(), films);
});

test('a long review is cut with an ellipsis', () => {
  const measure = text => text.length;
  assert.deepEqual(wrap(measure, 'one two three four five', 9, 2), ['one two', 'three…']);
  assert.deepEqual(wrap(measure, 'short', 9, 2), ['short']);
  assert.deepEqual(wrap(measure, '', 9, 2), []);
  assert.deepEqual(wrap(measure, 'one\n\ntwo', 9, 3), ['one', '', 'two']);
  assert.deepEqual(wrap(measure, 'one\n\ntwo', 9, 2), ['one', 'two']);
  assert.deepEqual(wrap(measure, 'one\ntwo\nsix', 9, 2), ['one', 'two…']);
});

test('the favorites layout keeps every poster on the image, picks included', () => {
  for (const size of ['story', 'post', 'square']) for (const n of [1, 4, 5, 16, 32, 60]) for (const picks of [0, 1, 3, 4]) {
    const films = Array.from({ length: n }, (_, i) => ({ title: `Film ${i}`, rating: 4 }));
    const boxes = [];
    const ctx = new Proxy({}, {
      get: (target, key) => target[key] ?? (key === 'roundRect' ? (x, y, w, h) => boxes.push({ x, y, w, h })
        : () => ({ width: 10, actualBoundingBoxAscent: 8, addColorStop() {} })),
    });
    drawGrid(ctx, { layout: 'row', size, theme: 'dark', month: 'November', year: 2026, films, faves: films.slice(-picks || n),
      count: `${n} films`, average: '4.0', fiveStars: 0, ratings: true, page: 1, pageCount: 1 }, new Map());
    assert.equal(boxes.length, n, `${n} films, ${picks} picks`);
    for (const [i, a] of boxes.entries()) {
      assert.ok(a.w > 0 && a.h > 0 && a.x >= 0 && a.x + a.w <= 360 && a.y >= 0 && a.y + a.h <= SIZES[size], `${size} ${n} ${picks} off the image`);
      for (const b of boxes.slice(i + 1))
        assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${size} ${n} ${picks} overlap`);
    }
  }
});
