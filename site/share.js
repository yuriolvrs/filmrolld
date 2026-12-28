// The six share images of the Rewind (D-92), in Story, Post and Square. Laid out as in the approved mockups.
// shortcut: imports from rewind.js, which imports this back. Nothing here may use an import before a draw.
import { rect, write, disp, star, stars, FILM, CREAM, SOFT, HI, GOLD, SANS, DISPLAY, TITLE } from './rewind.js';
import { rankPeople, yearFacts } from './lib/rewind.js';
import { SIZES, wrap as wrapLines } from './lib/grid.js';

const MONTHS = 'January February March April May June July August September October November December'.split(' ');
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const date = (iso, style = 'long') => new Date(iso).toLocaleDateString('en', { month: style, day: 'numeric', timeZone: 'UTC' });

// "Dec 10–16", or both months when the run crosses one. Short, so it stays under its number.
const span = (from, to) => `${date(from, 'short')}${from.slice(0, 7) === to.slice(0, 7) ? `–${Number(to.slice(8))}` : ` – ${date(to, 'short')}`}`;

// One card being drawn: its height and which of the three shapes it is.
function frame(size) {
  const H = SIZES[size], story = size === 'story', sq = size === 'square';
  return {
    H, story, sq,
    pick: (a, b, c) => story ? a : sq ? c : b,
    start: story ? 90 : sq ? 60 : 70,
    bottom: H - 40,
  };
}

function cover(ctx, img, x, y, w, h) {
  if (!img) return rect(ctx, '#242b33', x, y, w, h);
  const k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

// The Rewind's frame at any of the three heights. A story keeps clear of Instagram's margins (D-36).
function reel(ctx, f, username) {
  rect(ctx, FILM, 0, 0, 360, f.H);
  for (let y = 8; y < f.H - 8; y += 32) { rect(ctx, CREAM, 7, y, 11, 12); rect(ctx, CREAM, 342, y, 11, 12); }
  if (f.story) { ctx.translate(180, 320); ctx.scale(0.9, 0.9); ctx.translate(-180, -321); }
  rect(ctx, '#f1ead840', 28, 8, 304, 1);
  rect(ctx, '#f1ead840', 28, f.H - 7, 304, 1);
  if (username) write(ctx, `@${username}`, 30, f.H - 28, 10, { weight: 700, max: 150 });
  write(ctx, 'filmrolld.pages.dev', 330, f.H - 28, 10, { weight: 700, align: 'right', max: 150 });
}

const titled = (ctx, text, x, y, size, style) => disp(ctx, text, x, y, size, { family: TITLE, weight: 400, ...style });
function head(ctx, f, title, line) {
  titled(ctx, title, 30, f.pick(22, 16, 14), f.pick(34, 28, 24));
  if (line) write(ctx, line, 30, f.pick(64, 50, 42), f.pick(12, 11, 10), { color: SOFT });
}
const rule = (ctx, y) => rect(ctx, '#f1ead833', 30, y, 300, 1);

const wide = (ctx, text, size) => { ctx.font = `800 ${size}px ${DISPLAY}`; return ctx.measureText(text.toUpperCase()).width; };
// One size for words that play the same part: the largest at which every one of them fits.
function fit(ctx, texts, size, width) {
  while (size > 7 && texts.some(t => wide(ctx, t, size) > width)) size -= 0.5;
  return size;
}
// Long names go onto a second line, so they keep their size.
function lines(ctx, text, size, width, most = 2, family = DISPLAY, weight = 800) {
  ctx.font = `${weight} ${size}px ${family}`;
  return wrapLines(t => ctx.measureText(t).width, family === DISPLAY ? text.toUpperCase() : text, width, most);
}

// Shrinks, down to a floor, before anything is cut off with …
function whole(ctx, text, size, width, floor, most = 2, family = DISPLAY, weight = 800) {
  let parts;
  for (;; size -= 0.5) {
    parts = lines(ctx, text, size, width, most, family, weight);
    if (size <= floor || !parts.some(p => p.endsWith('…'))) return [size, parts];
  }
}

// ---------- the six cards: each returns a draw function, or null when the year has too little for it ----------

function yearCard({ data, facts, films, people, art, yearKeys }) {
  if (!films.length) return null;
  return (ctx, f) => {
    const { pick, story, bottom } = f;
    // The five the person picked, or their highest rated.
    const chosen = yearKeys().map(key => films.find(film => film.key === key)).filter(Boolean);
    const five = chosen.length === Math.min(5, films.length) ? chosen : films.slice(0, 5);
    titled(ctx, `My ${data.year}`, 30, pick(20, 14, 10), pick(46, 34, 26), { color: SOFT });
    const count = String(data.films.length), words = data.films.length === 1 ? 'film' : 'films';
    const about = [facts.hours && plural(facts.hours, 'hour'), facts.genre && `mostly ${facts.genre.toLowerCase()}`].filter(Boolean).join(', ');
    let big = pick(108, 82, 62);
    const by = pick(70, 50, 36);
    big = Math.min(big, big * pick(160, 145, 145) / wide(ctx, count, big));
    disp(ctx, count, 30, by, big, { color: HI });
    const beside = 30 + wide(ctx, count, big) + 14;
    const small = fit(ctx, [words], big * 0.52, 330 - beside);
    // write() hangs letters 0.31 of their size below y, so this lines the tops up; the extra bit is because level tops look high.
    disp(ctx, words, beside, by + (big - small) * 0.31 + big * 0.07, small, { max: 330 - beside });
    // A big letter starts further in from its x than a small one: line up the ink, not the x.
    const inset = (font, text) => { ctx.font = font; ctx.textAlign = 'left'; return -ctx.measureText(text).actualBoundingBoxLeft; };
    const under12 = pick(12, 12, 10.5), shift = inset(`800 ${small}px ${DISPLAY}`, words.toUpperCase()) - inset(`600 ${under12}px ${SANS}`, about || ' ');
    write(ctx, about, beside + shift, by + big * 0.8, under12, { max: 330 - beside - shift });
    const under = by + big * 1.2 + pick(14, 6, 4);
    // Bottom up: the people with their number one's portrait, then the films take what is left.
    const sides = [['actors', people.cast], ['directors', people.directors]].filter(([, list]) => list.length);
    const step = pick(17, 15, 13), size = pick(12, 11, 9.5), faceH = pick(90, 72, 57), faceW = faceH / 1.5;
    const py = sides.length ? bottom - (story ? 15 + faceH + 8 + step * 3 : 15 + faceH + 2) : bottom;
    sides.forEach(([who, list], c) => {
      const x = 30 + c * 154;
      write(ctx, `Most watched ${who}`, x, py, 10, { color: SOFT, max: 146 });
      cover(ctx, art.face(list[0].photo), x, py + 15, faceW, faceH);
      const nx = story ? x : x + faceW + 7, ny = story ? py + 15 + faceH + 8 : py + 15 + (faceH - step * 3) / 2;
      list.forEach((p, i) => write(ctx, p.name, nx, ny + i * step, size, { max: x + 146 - nx, color: i ? SOFT : CREAM, weight: i ? 600 : 700 }));
    });
    if (sides.length) rule(ctx, py - pick(16, 9, 6));
    const space = py - pick(30, 18, 12) - under;
    const pw = Math.min(space / 1.5, 132), ph = pw * 1.5, top = under + (space - ph) / 2;
    cover(ctx, art.poster(five[0]), 30, top, pw, ph);
    const x = 30 + pw + 9, row = ph / 5, tx = x + 13, room = 330 - tx;
    const ls = pick(14.5, 12.5, 11), lh = ls + 2;
    five.forEach((film, i) => {
      const mid = top + (5 - five.length) * row / 2 + i * row + row / 2, num = pick(14, 12.5, 10.5);
      const [fs, parts] = whole(ctx, film.title, ls, room, ls - 3.5, row >= 2 * lh + 2 ? 2 : 1, SANS, 600);
      disp(ctx, `${i + 1}`, x, mid - num * 0.62, num, { color: GOLD });
      parts.forEach((part, k) => write(ctx, part, tx, mid - fs * 0.65 + (k - (parts.length - 1) / 2) * lh, fs, { max: room }));
    });
  };
}

const topName = n => ['number one', 'top two', 'top three', 'top four'][n - 1];
function topCard({ data, releases, art }) {
  if (!releases.length) return null;
  const list = releases.slice(0, 4), n = list.length;
  return (ctx, f) => {
    const { pick, sq, start, bottom } = f;
    head(ctx, f, `My ${topName(n)} of ${data.year}`, 'From the films released this year');
    const space = bottom - start;
    const rating = (film, x, y, size) => { if (film.rating) stars(ctx, x, y, film.rating, size, HI); };
    if (sq) { // number one large, the other three down the side: a 2 by 2 grid is too small here
      const h = Math.min(space - 28, 240), w = h / 1.5, y = start + (space - h - 28) / 2, row = (h + 4) / 3;
      const left = n === 1 ? 180 - w / 2 : 30;
      cover(ctx, art.poster(list[0]), left, y, w, h);
      const [fs, first] = whole(ctx, list[0].title, 10, w, 8, 2, SANS, 600);
      first.forEach((part, k) => write(ctx, part, left + w / 2, y + h + 5 + k * 12, fs, { align: 'center', max: w }));
      list.slice(1).forEach((film, i) => {
        const ry = y + (4 - n) * (row + 6) / 2 + i * (row + 6), rw = row / 1.5, rx = 30 + w + 10, tx = rx + rw + 8;
        cover(ctx, art.poster(film), rx, ry, rw, row);
        const parts = lines(ctx, film.title, 10, 330 - tx, 3, SANS, 600);
        const ty = ry + (row - (parts.length * 12 + 13)) / 2;
        parts.forEach((part, k) => write(ctx, part, tx, ty + k * 12, 10, { max: 330 - tx }));
        rating(film, tx, ty + parts.length * 12 + 3, 9);
      });
      return;
    }
    const cap = pick(49, 41), gap = 6, y = start - pick(0, 4), room = space + pick(0, 6);
    const rows = Math.ceil(n / 2);
    const w = Math.min(n === 1 ? 230 : (300 - gap) / 2, ((room - gap * (rows - 1)) / rows - cap) / 1.5), h = w * 1.5;
    const top = y + (room - rows * (h + cap) - gap * (rows - 1)) / 2;
    list.forEach((film, i) => {
      const x = i === n - 1 && i % 2 === 0 ? 180 - w / 2 : 180 - w - gap / 2 + (i % 2) * (w + gap), at = top + Math.floor(i / 2) * (h + cap + gap);
      cover(ctx, art.poster(film), x, at, w, h);
      const [fs, parts] = whole(ctx, film.title, pick(11, 10), w, 8, 2, SANS, 600);
      parts.forEach((part, k) => write(ctx, part, x + w / 2, at + h + 5 + k * (fs + 2), fs, { align: 'center', max: w }));
      const size = pick(12, 10);
      rating(film, x + w / 2 - (5 * size + 4) / 2, at + h + 8 + parts.length * (fs + 2), size);
    });
  };
}

// faves(): the people the person picked, number one first, each with their films in the order to show.
// Number one shows three films, the others one. With one actor and one director, both are drawn large.
function peopleCard({ data, faves, art }) {
  const picked = faves();
  const sides = [['actor', picked.cast], ['director', picked.directors]].filter(([, list]) => list.length);
  if (!sides.length) return null;
  return (ctx, f) => {
    const { pick, story, start, bottom } = f;
    head(ctx, f, 'Favorite faces', `From everything I watched in ${data.year}`);
    const solo = sides.every(([, list]) => list.length === 1), more = sides.some(([, list]) => list.length > 1);
    const main = solo ? pick(146, 130, 100) : pick(128, 88, 58), fw = solo ? pick(46, 44, 34) : pick(40, 34, 28);
    const small = pick(40, 30, 25), gap = pick(10, 7, 4), labelled = pick(17, 14, 12);
    const base = pick(14, 13, 11.5);
    const names = sides.map(([, list]) => whole(ctx, list[0].name, base, 146, base - 5));
    const size = Math.min(...names.map(n => n[0])), lh = size * 1.15;
    const parts = sides.map(([, list]) => lines(ctx, list[0].name, size, 146));
    const nameH = Math.max(...parts.map(p => p.length)) * lh;
    const restRow = story ? small * 1.5 + 8 : small * 1.5 + 26;
    const restH = more ? gap * 2 + (story ? Math.max(...sides.map(([, list]) => list.length - 1)) * restRow : restRow) : 0;
    const tall = labelled + main * 1.5 + gap + nameH + gap + fw * 1.5 + restH;
    const y0 = start + Math.max(0, (bottom - 8 - start - tall) / 2);
    sides.forEach(([role, [first, ...rest]], c) => {
      const x = sides.length === 1 ? 107 : 30 + c * 154, mid = x + 73;
      write(ctx, `Favorite ${role}${rest.length ? 's' : ''}`, mid, y0, pick(11, 10, 9), { color: HI, weight: 700, align: 'center', max: 146 });
      let y = y0 + labelled;
      cover(ctx, art.face(first.photo), mid - main / 2, y, main, main * 1.5);
      y += main * 1.5 + gap;
      parts[c].forEach((part, k) => disp(ctx, part, mid, y + k * lh - size * 0.25, size, { align: 'center', max: 146 }));
      y += nameH + gap;
      const seen = first.films.slice(0, 3), left = mid - (seen.length * (fw + 3) - 3) / 2;
      seen.forEach((film, i) => cover(ctx, art.poster(film), left + i * (fw + 3), y, fw, fw * 1.5));
      y += fw * 1.5;
      if (!rest.length) return;
      rect(ctx, '#f1ead833', x, y + gap, 146, 1);
      y += gap * 2;
      rest.forEach((p, i) => {
        if (story) { // a row each: face, film, then the name beside them
          const ry = y + i * restRow, tx = x + small * 2 + 7, room = x + 146 - tx;
          cover(ctx, art.face(p.photo), x, ry, small, small * 1.5);
          if (p.films[0]) cover(ctx, art.poster(p.films[0]), x + small + 3, ry, small, small * 1.5);
          const [fs, name] = whole(ctx, p.name, 10.5, room, 8, 3, SANS, 600), top = ry + (small * 1.5 - (name.length + 1) * (fs + 2)) / 2;
          write(ctx, `${i + 2}`, tx, top, fs, { color: GOLD, weight: 700 });
          name.forEach((part, k) => write(ctx, part, tx, top + (k + 1) * (fs + 2), fs, { max: room }));
          return;
        }
        const cx = x + 36 + i * 74, ih = small * 1.5;
        cover(ctx, art.face(p.photo), cx - small - 1, y, small, ih);
        if (p.films[0]) cover(ctx, art.poster(p.films[0]), cx + 1, y, small, ih);
        const [fs, name] = whole(ctx, `${i + 2}. ${p.name}`, pick(0, 10, 9), 70, 7.5, 2, SANS, 600);
        name.forEach((part, k) => write(ctx, part, cx, y + ih + 3 + k * (fs + 1.5), fs, { align: 'center', max: 70 }));
      });
    });
  };
}

function monthCard({ data, facts }) {
  if (!data.watches.length || !data.busiest) return null;
  const counts = facts.months, most = Math.max(...counts), top = counts.indexOf(most);
  // "Took over" only when one month really did.
  const title = most >= 1.5 * data.watches.length / counts.filter(Boolean).length ? `${MONTHS[top]} took over` : 'Month by month';
  const streak = data.streak, nights = facts.nights;
  const items = [
    ['Longest streak', plural(streak.length, 'day'), streak.length > 1 ? `in a row, ${span(streak[0].day, streak.at(-1).day)}` : 'in a row'],
    ['Busiest day', plural(data.busiest.watches.length, 'film'), `on ${date(data.busiest.day)}`],
    ['Film night', nights.length === 1 ? DAYS[nights[0]] : nights.length > 3 ? 'Varies' : nights.map(d => DAYS[d].slice(0, 3)).join(' & '), 'my most common day'],
  ];
  return (ctx, f) => {
    const { pick, story, start, bottom } = f;
    head(ctx, f, title, 'Films I watched each month');
    const fh = pick(150, 68, 54), fy = bottom - fh, y0 = start + pick(20, 16, 12), base = fy - pick(40, 30, 24), tall = base - y0;
    counts.forEach((n, i) => {
      const x = 30 + i * 25.4, h = Math.max(1, tall * n / most);
      rect(ctx, i === top ? HI : '#f1ead855', x, base - h, 21, h, 2);
      if (n) write(ctx, `${n}`, x + 10.5, base - h - 15, 10, { align: 'center', color: i === top ? HI : CREAM, weight: 700 });
      write(ctx, MONTHS[i][0], x + 10.5, base + 5, 10, { align: 'center', color: SOFT });
    });
    rule(ctx, fy - 6);
    let vs = pick(30, 24, 20), widths;
    const measure = () => { widths = items.map(x => wide(ctx, x[1], vs)); };
    for (measure(); vs > 10 && (Math.max(...widths) > (story ? 150 : 94)); vs -= 0.5, measure());
    items.forEach(([label, value, note], i) => {
      if (story) { // a row each: what it is on the left, the number on the right
        const y = fy + 4 + i * 49;
        if (i) rule(ctx, y - 6);
        write(ctx, label, 30, y + 4, 13, { weight: 700 });
        write(ctx, note, 30, y + 23, 11, { color: SOFT, max: 140 });
        disp(ctx, value, 330, y + 20 - vs * 0.66, vs, { color: HI, align: 'right' });
        return;
      }
      const x = 80 + i * 100;
      write(ctx, label, x, fy + 2, pick(0, 10.5, 9), { align: 'center', weight: 700, max: 96 });
      disp(ctx, value, x, fy + pick(0, 20, 16), vs, { color: HI, align: 'center' });
      write(ctx, note, x, fy + pick(0, 20, 16) + vs * 1.3 + pick(0, 8, 6), pick(0, 9.5, 9), { color: SOFT, align: 'center', max: 94 });
    });
  };
}

function tasteCard({ data, takes, art }) {
  const rated = data.films.filter(film => film.rating);
  if (!rated.length) return null;
  const mean = rated.reduce((sum, film) => sum + film.rating, 0) / rated.length;
  const fives = rated.filter(film => film.rating === 5).length;
  const counts = Array.from({ length: 10 }, (_, i) => rated.filter(film => film.rating === (i + 1) / 2).length);
  const take = takes[0];
  return (ctx, f) => {
    const { pick, bottom } = f;
    head(ctx, f, 'How I rated');
    const y = pick(70, 50, 42), big = pick(92, 66, 50);
    disp(ctx, `${mean.toFixed(1)}★`, 30, y, big, { color: HI });
    write(ctx, fives ? `average, and ${plural(fives, 'film')} got five stars` : `average of ${plural(rated.length, 'film')}`, 30, y + big * 1.22, pick(12, 11, 10), { color: SOFT });
    const th = take ? pick(176, 116, 84) : 0, ty = bottom - th;
    const top = y + big * 1.22 + pick(30, 22, 18), base = ty - pick(46, 30, 22), most = Math.max(...counts);
    counts.forEach((n, i) => {
      const x = 30 + i * 30.3, h = Math.max(2, (base - top) * n / most);
      rect(ctx, i === 9 ? GOLD : '#f1ead855', x, base - h, 27, h, 2);
    });
    write(ctx, '½★', 30, base + 4, 10, { color: SOFT });
    write(ctx, 'films at each rating', 180, base + 4, 10, { color: SOFT, align: 'center' });
    write(ctx, '5★', 330, base + 4, 10, { color: SOFT, align: 'right' });
    if (!take) return;
    rect(ctx, '#1f4d3a', 30, ty, 300, th, 4);
    for (const x of [30, 330]) rect(ctx, FILM, x - 6, ty + th / 2 - 6, 12, 12, 6);
    const ph = th - 20, pw = ph / 1.5, x = 46 + pw + 14;
    cover(ctx, art.poster(take.film), 46, ty + 10, pw, ph);
    write(ctx, 'My hottest take', x, ty + th * 0.12, 10, { color: SOFT });
    let size = fit(ctx, [take.film.title], pick(24, 19, 15), 318 - x), parts = [take.film.title];
    if (size < 13) { size = pick(15, 13, 10.5); parts = lines(ctx, take.film.title, size, 318 - x); }
    parts.forEach((part, k) => disp(ctx, part, x, ty + th * 0.27 + k * (size + 2), size, { max: 318 - x }));
    const vy = ty + th * (parts.length > 1 && f.sq ? 0.62 : 0.55);
    const values = [['Me', take.film.rating, HI, x], ['TMDB users', take.d.score, CREAM, x + pick(76, 74, 80)]];
    const rs = fit(ctx, values.map(v => `${v[1].toFixed(1)}★`), pick(28, 22, 17), 64);
    values.forEach(([who, value, color, at]) => {
      write(ctx, who, at, vy, 10, { color: SOFT });
      disp(ctx, `${value.toFixed(1)}★`, at, vy + (f.sq ? 11 : 14), rs, { color });
    });
  };
}

// won: the awards picked on the awards page, best film first, as [label, name, film it was for, picture].
function awardsCard({ data, won }) {
  return (ctx, f) => {
    const { pick, story, start, bottom } = f;
    head(ctx, f, `My ${data.year} awards`, 'My picks of the year');
    const list = won();
    if (!list.length) {
      write(ctx, 'Tap Edit to pick your winners', 180, (start + bottom) / 2 - 8, 14, { color: SOFT, align: 'center' });
      return;
    }
    const space = bottom - start;
    const words = ([label, name, film], x, at, w, most, ls) => {
      write(ctx, label.replace(/ \w/g, c => c.toUpperCase()), x, at, ls, { color: GOLD, weight: 700, max: w });
      const [size, parts] = whole(ctx, name, most, w, most - 4), lh = size * 1.2;
      parts.forEach((part, k) => disp(ctx, part, x, at + ls + 4 + k * lh, size, { max: w }));
      if (film) write(ctx, lines(ctx, film, 8, w, 1, SANS, 600)[0], x, at + ls + 7 + parts.length * lh, 8, { color: SOFT, max: w });
    };
    const under = (award, x, y, w, size, k = 1) => {
      cover(ctx, award[3], x + w * (1 - k) / 2, y, w * k, w * k * 1.5); // 2 by 3, nothing cut off and nothing on top
      words(award, x, y + w * k * 1.5 + 5, w, size, w > 120 ? 10 : 9);
    };
    // How tall the words under a poster come out.
    const tallness = ([, name, film], w, most, ls) => {
      const [size, parts] = whole(ctx, name, most, w, most - 4);
      return 5 + ls + 4 + parts.length * size * 1.2 + (film ? 16 : 4);
    };
    if (story) { // two large, the rest along the bottom
      const upper = list.length > 1 ? [list[0], list[list.length > 2 ? 2 : 1]] : list;
      const lower = list.filter(a => !upper.includes(a));
      const capU = Math.max(...upper.map(a => tallness(a, 147, 15, 10)));
      const capL = lower.length ? Math.max(...lower.map(a => tallness(a, 96, 12, 9))) + 8 : 0;
      const posters = 220 + (lower.length ? 144 : 0), k = Math.min(1, (space - capU - capL) / posters);
      const y = start + (space - posters * k - capU - capL) / 2;
      upper.forEach((a, i) => under(a, upper.length === 1 ? 107 : 30 + i * 153, y, 147, 15, k));
      const left = 180 - (lower.length * 102 - 6) / 2;
      lower.forEach((a, i) => under(a, left + i * 102, y + 220 * k + capU + 8, 96, 12, k));
      return;
    }
    // Shorter shapes: the first large on the left, the others as rows beside it.
    const [first, ...rest] = list;
    let w = Math.min(150, (space - 52) / 1.5);
    const cap = tallness(first, w, pick(0, 14, 13), w > 120 ? 10 : 9);
    w = Math.min(150, (space - cap) / 1.5);
    const block = w * 1.5 + cap, top = start + (space - block) / 2;
    const row = (block + 6) / 4, ph = row - 6, pw = ph / 1.5, x = rest.length ? 30 : 180 - w / 2, tx = 30 + w + 10 + pw + 7;
    under(first, x, top, w, pick(0, 14, 13));
    const size = pick(0, 12, 11);
    rest.forEach((a, i) => {
      const y = top + i * row, [fs, parts] = whole(ctx, a[1], size, 330 - tx, size - 4), n = parts.length;
      cover(ctx, a[3], 30 + w + 10, y, pw, ph);
      words(a, tx, y + Math.max(0, (ph - (12 + n * fs * 1.2 + (a[2] ? 13 : 0))) / 2), 330 - tx, size, pick(0, 9, 8.5));
    });
  };
}

const CARDS = [
  ['year', 'The year', yearCard], ['top-four', 'Top four', topCard], ['people', 'Favorite faces', peopleCard],
  ['months', 'Month by month', monthCard], ['ratings', 'How I rated', tasteCard], ['awards', 'My awards', awardsCard],
];

export const byRating = (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.watches.length - a.watches.length;

/**
 * data, details and out as for the Rewind's pages. takes: the biggest disagreements with TMDB users.
 * topKeys(): the person's Top 10 order. won(): their awards. poster(film) and face(url) give loaded images.
 */
export function shareCards({ data, details, out, takes, yearKeys, topKeys, picked = () => {}, faves = () => ({ cast: [], directors: [] }), won, poster, face }) {
  const films = [...data.films].sort(byRating);
  // The Top 10's order when there is one, so the two never disagree.
  const releases = () => {
    const all = out.map(r => r.film).sort(byRating);
    const picked = (topKeys() ?? []).map(key => all.find(film => film.key === key)).filter(Boolean);
    return [...picked, ...all.filter(film => !picked.includes(film))];
  };
  // Ranked again on each draw: who holds a tied place may have been changed since.
  const ranked = role => rankPeople(data.films, details, role, picked(role)).most;
  const people = () => ({ cast: ranked('cast'), directors: ranked('directors') });
  const facts = yearFacts(data, details);
  const art = { poster, face };
  const base = { data, facts, films, takes, won, art, yearKeys, faves };
  const now = () => ({ ...base, people: people(), releases: releases() });
  return {
    cards: CARDS.flatMap(([id, label, make]) => {
      const draw = make(now());
      if (!draw) return [];
      return [{
        id, label: id === 'top-four' && out.length < 4 ? `${topName(out.length)[0].toUpperCase()}${topName(out.length).slice(1)}` : label,
        // Made again each time: the Top 10 may have been reordered since.
        draw(ctx, size, username) {
          const f = frame(size);
          ctx.save();
          reel(ctx, f, username);
          make(now())(ctx, f);
          ctx.restore();
        },
      }];
    }),
    photos: Object.values(people()).flat().map(p => p.photo).filter(Boolean),
  };
}
