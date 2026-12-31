import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import * as f from '../site/lib/films.js';
import { readZip } from '../site/lib/zip.js';

const head = 'Date,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date';
const diary = `\uFEFF${head}\r
2026-12-03,"Crouching Tiger, Hidden Dragon",2000,u1,4.5,,,2026-12-02\r
2026-12-04,Heat,1995,u2,,Yes,,2026-12-01\r
2026-12-05,Heat,1995,u3,4,Yes,,2026-12-05\r
2027-01-02,Old One,1950,u4,3,,,2026-11-30\r
`;
const reviews = `Date,Name,Year,Letterboxd URI,Rating,Rewatch,Review,Tags,Watched Date\r
2026-12-03,x,2000,u1,4.5,,"Line one, with ""quotes""
line two",,2026-12-02\r
`;

test('export: quotes, line breaks, missing ratings, rewatches, date order', () => {
  const { username, films } = f.filmsFromExport({
    'diary.csv': diary, 'reviews.csv': reviews,
    'profile.csv': 'Date Joined,Username,Email Address\n2020-01-01,sam,sam@example.com\n',
  });
  assert.equal(username, 'sam');
  assert.ok(!JSON.stringify(films).includes('example.com'));
  assert.deepEqual(films.map(x => x.watchedDate), ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-05']);
  assert.equal(films[2].title, 'Crouching Tiger, Hidden Dragon');
  assert.equal(films[2].reviewText, 'Line one, with "quotes"\nline two');
  assert.equal(films[1].rating, null);
  assert.ok(films[1].rewatch);

  const dec = f.monthFilms(films, '2026-12');
  assert.deepEqual(f.stats(dec), { watches: 3, films: 2, average: 4.25 });
  assert.equal(f.monthFilms(films, '2026-12', true).length, 1);
  assert.equal(f.monthFilms(films, '2026-09').length, 0);
  assert.equal(f.stats([]).average, null);
});

test('export: wrong file and empty diary', () => {
  assert.throws(() => f.filmsFromExport({}));
  assert.throws(() => f.filmsFromExport({ 'diary.csv': 'a,b\n1,2\n' }));
  assert.deepEqual(f.filmsFromExport({ 'diary.csv': head + '\n' }).films, []);
});

test('review HTML becomes text with its line breaks', () => {
  const csv = '"<i>Heat</i> &amp; <3<br>two\r\n\r\nthree <a href=""x"">link</a><blockquote>q</blockquote>end"';
  const { films } = f.filmsFromExport({
    'diary.csv': `${head}\nd,Heat,1995,u,4,,,2026-12-01`,
    'reviews.csv': `Letterboxd URI,Review\nu,${csv}`,
  });
  assert.equal(films[0].reviewText, 'Heat & <3\ntwo\n\nthree link\n\nq\n\nend');
});

test('feed: lists skipped, missing fields, entities, review flag', () => {
  const films = f.parseFeed(`<rss>
    <item><guid isPermaLink="false">letterboxd-watch-2</guid><letterboxd:watchedDate>2026-12-09</letterboxd:watchedDate>
      <letterboxd:filmTitle>Tom &amp; Jerry</letterboxd:filmTitle><description><![CDATA[ <p>Watched on Wednesday.</p> ]]></description></item>
    <item><guid isPermaLink="false">letterboxd-review-1</guid><letterboxd:watchedDate>2026-12-08</letterboxd:watchedDate>
      <letterboxd:rewatch>Yes</letterboxd:rewatch><letterboxd:filmTitle>Heat</letterboxd:filmTitle><letterboxd:filmYear>1995</letterboxd:filmYear>
      <letterboxd:memberRating>4.5</letterboxd:memberRating><tmdb:movieId>949</tmdb:movieId>
      <description><![CDATA[ <p><img src="x.jpg"/></p> <p>it&#039;s long</p> ]]></description></item>
    <item><guid>letterboxd-list-3</guid><title>a list</title></item></rss>`);
  assert.deepEqual(films.map(x => x.title), ['Heat', 'Tom & Jerry']);
  assert.deepEqual(films[0], { title: 'Heat', year: 1995, watchedDate: '2026-12-08', rating: 4.5, rewatch: true, reviewText: "it's long", tmdbId: 949 });
  assert.equal(films[1].year, null);
  assert.equal(films[1].rating, null);
  assert.equal(films[1].reviewText, null);
  assert.deepEqual(f.parseFeed('<html>nothing</html>'), []);
});

test('default month: day 7 and 8, January looks back at December', () => {
  assert.equal(f.defaultMonth(new Date(2026, 11, 7)), '2026-11');
  assert.equal(f.defaultMonth(new Date(2026, 11, 8)), '2026-12');
  assert.equal(f.defaultMonth(new Date(2027, 0, 3)), '2026-12');
});

test('poster match: title and year, one year off, accents, no match', () => {
  const c = (title, year, originalTitle) => ({ title, year, originalTitle });
  const list = [c('Heat', 1986), c('The Heat', 1995), c('Heat', 1995)];
  assert.equal(f.pickMatch({ title: 'Heat', year: 1995 }, list), list[2]);
  assert.equal(f.pickMatch({ title: 'Amelie', year: 2000 }, [c('Amélie', 2001)]).year, 2001);
  assert.equal(f.pickMatch({ title: '千と千尋の神隠し', year: 2001 }, [c('Spirited Away', 2001, '千と千尋の神隠し')]).title, 'Spirited Away');
  assert.equal(f.pickMatch({ title: 'Heat', year: 1960 }, list), null);
  const enemies = [c('Enemy', 2014), c('Enemy', 2013)]; // the well-known one is listed first
  assert.equal(f.pickMatch({ title: 'Enemy', year: 2013 }, enemies), enemies[0]);
});

function zip(entries) {
  const locals = [], central = [];
  let offset = 0;
  for (const [name, text, method] of entries) {
    const n = Buffer.from(name), data = method ? zlib.deflateRawSync(text) : Buffer.from(text);
    const local = Buffer.alloc(30), dir = Buffer.alloc(46);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(n.length, 26);
    dir.writeUInt32LE(0x02014b50, 0); dir.writeUInt16LE(method, 10); dir.writeUInt32LE(data.length, 20);
    dir.writeUInt16LE(n.length, 28); dir.writeUInt32LE(offset, 42);
    locals.push(local, n, data); central.push(dir, n);
    offset += 30 + n.length + data.length;
  }
  const dirs = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(offset, 16);
  const all = Buffer.concat([...locals, dirs, end]);
  return all.buffer.slice(all.byteOffset, all.byteOffset + all.length);
}

test('zip: stored and deflated, only the named files, wrong file', async () => {
  const buffer = zip([['diary.csv', diary, 8], ['deleted/diary.csv', 'no', 0], ['profile.csv', 'Username\nsam', 0]]);
  assert.deepEqual(await readZip(buffer, ['diary.csv', 'profile.csv']), { 'diary.csv': diary.replace(/^\uFEFF/, ''), 'profile.csv': 'Username\nsam' });
  await assert.rejects(readZip(new TextEncoder().encode('not a zip at all, just text').buffer, []));
});

test('titles sort on the word after The, A or An', () => {
  const titles = ['Up', 'The Holdovers', 'A Quiet Place', 'Heat', 'An Education', 'Anora', 'Theater Camp', 'A.I.'];
  assert.deepEqual(titles.sort(f.byName), ['A.I.', 'Anora', 'An Education', 'Heat', 'The Holdovers', 'A Quiet Place', 'Theater Camp', 'Up']);
});
