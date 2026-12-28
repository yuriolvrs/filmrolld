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

// ---------- the six cards: each returns a draw function, or null when the year has too little for it ----------

function yearCard({ data, facts, films, people, art, yearKeys }) {
  if (films.length < 5) return null;
  return (ctx, f) => {
    const { pick, story, bottom } = f;
    // The five the person picked, or their highest rated.
    const chosen = yearKeys().map(key => films.find(film => film.key === key)).filter(Boolean);
    const five = chosen.length === 5 ? chosen : films.slice(0, 5);
    titled(ctx, `My ${data.year}`, 30, pick(20, 14, 10), pick(46, 34, 26), { color: SOFT });
    const count = String(data.films.length), words = data.films.length === 1 ? 'film' : 'films';
    const about = [facts.hours && plural(facts.hours, 'hour'), facts.genre && `mostly ${facts.genre.toLowerCase()}`].filter(Boolean).join(', ');
    let big = pick(108, 82, 62);
    const by = pick(70, 50, 36);
    big = Math.min(big, big * (story ? 300 : 145) / wide(ctx, count, big));
    disp(ctx, count, 30, by, big, { color: HI });
    let under;
    if (story) { // the height to give the count its own line
      const y = by + big * 1.12 + 6;
      disp(ctx, words, 30, y, 34);
      const x = 30 + wide(ctx, words, 34) + 12;
      write(ctx, about, x, y + 14, 12, { max: 330 - x });
      under = y + 62;
    } else {
      const x = 30 + wide(ctx, count, big) + 14;
      disp(ctx, words, x, by + big * 0.24, big * 0.36, { max: 330 - x });
      write(ctx, about, x, by + big * 0.72, pick(0, 12, 10.5), { max: 330 - x });
      under = by + big * 1.2 + pick(0, 6, 4);
    }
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
    const x = 30 + pw + 14, row = ph / 5;
    let ls = pick(13, 11.5, 10);
    const titles = five.map(film => film.title);
    ctx.font = `600 ${ls}px ${SANS}`;
    while (ls > 9 && titles.some(t => ctx.measureText(t).width > 330 - x - 18)) ctx.font = `600 ${ls -= 0.5}px ${SANS}`;
    titles.forEach((title, i) => {
      const mid = top + i * row + row / 2, num = pick(18, 16, 13);
      disp(ctx, `${i + 1}`, x, mid - num * 0.62, num, { color: GOLD });
      write(ctx, lines(ctx, title, ls, 330 - x - 18, 1, SANS, 600)[0], x + 18, mid - ls * 0.65, ls, { max: 330 - x - 18 });
    });
  };
}

function topCard({ data, releases, art }) {
  if (releases.length < 4) return null;
  const list = releases.slice(0, 4);
  return (ctx, f) => {
    const { pick, sq, start, bottom } = f;
    head(ctx, f, `My top four of ${data.year}`, 'From the films released this year');
    const space = bottom - start;
    const rating = (film, x, y, size) => { if (film.rating) stars(ctx, x, y, film.rating, size, HI); };
    if (sq) { // number one large, the other three down the side: a 2 by 2 grid is too small here
      const h = Math.min(space - 16, 240), w = h / 1.5, y = start + (space - h - 16) / 2, row = (h + 4) / 3;
      cover(ctx, art.poster(list[0]), 30, y, w, h);
      write(ctx, list[0].title, 30 + w / 2, y + h + 5, 9.5, { align: 'center', max: w });
      list.slice(1).forEach((film, i) => {
        const ry = y + i * (row + 6), rw = row / 1.5, rx = 30 + w + 10, tx = rx + rw + 8;
        cover(ctx, art.poster(film), rx, ry, rw, row);
        const parts = lines(ctx, film.title, 10, 330 - tx, 3, SANS, 600);
        const ty = ry + (row - (parts.length * 12 + 13)) / 2;
        parts.forEach((part, k) => write(ctx, part, tx, ty + k * 12, 10, { max: 330 - tx }));
        rating(film, tx, ty + parts.length * 12 + 3, 9);
      });
      return;
    }
    const cap = pick(36, 29), gap = 6, y = start - pick(0, 4), room = space + pick(0, 6);
    const w = Math.min((300 - gap) / 2, ((room - gap) / 2 - cap) / 1.5), h = w * 1.5;
    const top = y + (room - 2 * (h + cap) - gap) / 2;
    list.forEach((film, i) => {
      const x = 180 - w - gap / 2 + (i % 2) * (w + gap), at = top + Math.floor(i / 2) * (h + cap + gap);
      cover(ctx, art.poster(film), x, at, w, h);
      write(ctx, film.title, x + w / 2, at + h + 5, pick(11, 10), { align: 'center', max: w });
      const size = pick(12, 10);
      rating(film, x + w / 2 - (5 * size + 4) / 2, at + h + pick(21, 18), size);
    });
  };
}

function peopleCard({ people, art }) {
  const sides = [['Actor', people.cast], ['Director', people.directors]].filter(([, list]) => list.length);
  if (!sides.length) return null;
  return (ctx, f) => {
    const { pick, story, start, bottom } = f;
    head(ctx, f, 'Who I watched', 'By number of films this year');
    const big = pick(205, 144, 111), small = pick(105, 90, 69), gap = pick(20, 8, 4);
    const two = story ? 23 : 0, tall = two + big + pick(64, 48, 42) + gap + small + pick(46, 40, 37);
    const y0 = start + (bottom - start - tall) / 2;
    const size = fit(ctx, sides.map(s => s[1][0].name), pick(19, 16, 13), 140);
    sides.forEach(([role, [first, ...rest]], c) => {
      const x = sides.length === 1 ? 107 : 30 + c * 154, w = big / 1.5;
      cover(ctx, art.face(first.photo), x + (146 - w) / 2, y0, w, big);
      let y = y0 + big + pick(8, 5, 4);
      write(ctx, `${role} · ${plural(first.films.length, 'film')}`, x + 73, y, pick(11, 10, 9), { color: HI, weight: 700, align: 'center', max: 146 });
      const name = story ? lines(ctx, first.name, 19, 130) : [first.name];
      name.forEach((part, k) => disp(ctx, part, x + 73, y + pick(18, 14, 12) + k * 23, story ? 19 : size, { align: 'center', max: 146 }));
      y = y0 + big + pick(64, 48, 42) + gap + two;
      rest.forEach((p, i) => {
        const fw = small / 1.5, cx = x + 36 + i * 74, fs = pick(10.5, 9.5, 9), lh = fs + 2;
        cover(ctx, art.face(p.photo), cx - fw / 2, y, fw, small);
        const [a, ...b] = p.name.split(' ');
        write(ctx, `${i + 2}. ${a}`, cx, y + small + 4, fs, { align: 'center', max: 72 });
        if (b.length) write(ctx, b.join(' '), cx, y + small + 4 + lh, fs, { align: 'center', max: 72 });
        write(ctx, plural(p.films.length, 'film'), cx, y + small + 5 + lh * 2, fs - 0.5, { color: SOFT, align: 'center' });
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
    for (measure(); vs > 10 && (story ? Math.max(...widths) > 150 : widths.reduce((a, b) => a + b) > 272); vs -= 0.5, measure());
    const spare = (300 - widths.reduce((a, b) => a + b)) / 2;
    items.forEach(([label, value, note], i) => {
      if (story) { // a row each: what it is on the left, the number on the right
        const y = fy + 4 + i * 49;
        if (i) rule(ctx, y - 6);
        write(ctx, label, 30, y + 4, 13, { weight: 700 });
        write(ctx, note, 30, y + 23, 11, { color: SOFT, max: 140 });
        disp(ctx, value, 330, y + 20 - vs * 0.66, vs, { color: HI, align: 'right' });
        return;
      }
      const x = 30 + widths.slice(0, i).reduce((a, b) => a + b, 0) + i * spare + widths[i] / 2;
      write(ctx, label, x, fy + 2, pick(0, 10.5, 9), { align: 'center', weight: 700, max: 96 });
      disp(ctx, value, x, fy + pick(0, 20, 16), vs, { color: HI, align: 'center' });
      write(ctx, note, x, fy + pick(0, 20, 16) + vs * 1.3 + pick(0, 8, 6), pick(0, 9.5, 9), { color: SOFT, align: 'center', max: 98 });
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
    const size = fit(ctx, [take.film.title], pick(24, 19, 15), 318 - x);
    disp(ctx, take.film.title, x, ty + th * 0.27, Math.max(size, 11), { max: 318 - x });
    const values = [['Me', take.film.rating, HI, x], ['TMDB users', take.d.score, CREAM, x + pick(76, 74, 80)]];
    const rs = fit(ctx, values.map(v => `${v[1].toFixed(1)}★`), pick(28, 22, 17), 64);
    values.forEach(([who, value, color, at]) => {
      write(ctx, who, at, ty + th * 0.55, 10, { color: SOFT });
      disp(ctx, `${value.toFixed(1)}★`, at, ty + th * 0.55 + 14, rs, { color });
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
    const words = ([label, name, film], x, at, w, size, ls) => {
      write(ctx, label.replace(/ \w/g, c => c.toUpperCase()), x, at, ls, { color: GOLD, weight: 700, max: w });
      const parts = lines(ctx, name, size, w), lh = size * 1.2;
      parts.forEach((part, k) => disp(ctx, part, x, at + ls + 4 + k * lh, size, { max: w }));
      if (film) write(ctx, film, x, at + ls + 7 + parts.length * lh, 9, { color: SOFT, max: w });
    };
    const under = (award, x, y, w, size) => {
      cover(ctx, award[3], x, y, w, w * 1.5); // 2 by 3, nothing cut off and nothing on top
      words(award, x, y + w * 1.5 + 5, w, size, w > 120 ? 10 : 9);
    };
    if (story) { // two large, the rest along the bottom
      const cap = 58, upper = list.length > 1 ? [list[0], list[list.length > 2 ? 2 : 1]] : list;
      const lower = list.filter(a => !upper.includes(a));
      const tall = 220 + cap + (lower.length ? 10 + 144 + cap : 0), y = start + (space - tall) / 2;
      upper.forEach((a, i) => under(a, upper.length === 1 ? 107 : 30 + i * 153, y, 147, 15));
      const left = 180 - (lower.length * 102 - 6) / 2;
      lower.forEach((a, i) => under(a, left + i * 102, y + 220 + cap + 10, 96, 12));
      return;
    }
    // Shorter shapes: the first large on the left, the others as rows beside it.
    const [first, ...rest] = list;
    const w = Math.min(150, (space - 52) / 1.5), block = w * 1.5 + 52, top = start + (space - block) / 2;
    const row = (block + 6) / 4, ph = row - 6, pw = ph / 1.5, x = rest.length ? 30 : 180 - w / 2, tx = 30 + w + 10 + pw + 7;
    under(first, x, top, w, pick(0, 14, 13));
    const size = pick(0, 12, 11);
    rest.forEach((a, i) => {
      const y = top + i * row, n = lines(ctx, a[1], size, 330 - tx).length;
      cover(ctx, a[3], 30 + w + 10, y, pw, ph);
      words(a, tx, y + Math.max(0, (ph - (12 + n * size * 1.2 + (a[2] ? 13 : 0))) / 2), 330 - tx, size, pick(0, 9, 8.5));
    });
  };
}

const CARDS = [
  ['year', 'The year', yearCard], ['top-four', 'Top four', topCard], ['people', 'Who I watched', peopleCard],
  ['months', 'Month by month', monthCard], ['ratings', 'How I rated', tasteCard], ['awards', 'My awards', awardsCard],
];

export const byRating = (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.watches.length - a.watches.length;

/**
 * data, details and out as for the Rewind's pages. takes: the biggest disagreements with TMDB users.
 * topKeys(): the person's Top 10 order. won(): their awards. poster(film) and face(url) give loaded images.
 */
export function shareCards({ data, details, out, takes, yearKeys, topKeys, picked = () => {}, won, poster, face }) {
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
  const base = { data, facts, films, takes, won, art, yearKeys };
  const now = () => ({ ...base, people: people(), releases: releases() });
  return {
    cards: CARDS.flatMap(([id, label, make]) => {
      const draw = make(now());
      if (!draw) return [];
      return [{
        id, label,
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
