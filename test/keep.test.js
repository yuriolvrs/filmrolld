import test from 'node:test';
import assert from 'node:assert/strict';
import { pack, unpack } from '../site/lib/keep.js';

test('a refresh brings back edits, and picks still point at the same films', () => {
  const films = [{ title: 'Heat', posterUrl: null }, { title: 'Ran', excluded: true, blurb: 'Good' }, { title: 'Up' }];
  const back = unpack(pack({ films, username: 'a', favorite: films[1], picked: films[2], screens: { '2026-11': [films[2], films[0]] } }));
  assert.deepEqual(back.films, films);
  assert.equal(back.favorite, back.films[1]);
  assert.equal(back.picked, back.films[2]);
  assert.deepEqual(back.screens['2026-11'], [back.films[2], back.films[0]]);
  assert.equal(back.screens['2026-11'][0], back.films[2]);
  assert.equal(unpack(pack({ films })).favorite, undefined);
});
