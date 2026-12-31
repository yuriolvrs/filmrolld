// 2026 Rewind (docs/YEAR-RECAP.md): the card on the results page, the viewer and its pages.
import { rewindYear, yearData, rankPeople, order, releases, BINGO } from './lib/rewind.js';
import { byName, filmKey } from './lib/films.js';
import * as sound from './lib/sound.js';
import { poster, place, wrap, starText, SCALE, SIZES } from './lib/grid.js';
import { shareCards, byRating } from './share.js';

const YEAR = rewindYear();
// A run of the same sound, one every "gap" seconds, numbered so it can climb.
const series = (count, from, gap, name) => Array.from({ length: count }, (_, i) => [from + i * gap, name, i]);
// Page titles are in the site's own lettering; numbers and names in a wide bold, the rest in a plain sans (D-93).
export const SANS = "'Instrument Sans', system-ui, sans-serif", DISPLAY = "'Archivo', system-ui, sans-serif", TITLE = "'Limelight', serif";

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const MONTH_NAMES = 'January February March April May June July August September October November December'.split(' ');
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// ---------- film lookups ----------

const found = new Map(); // film key -> TMDB film with details, or null if there is no match
const images = new Map(); // URL -> promise of an image, or null

function image(url) {
  if (!url) return null;
  if (!images.has(url)) images.set(url, new Promise(done => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => done(img);
    img.onerror = () => { images.delete(url); done(null); };
    img.src = url;
  }));
  return images.get(url);
}

async function ask(watch) {
  const query = watch.tmdbId ? { id: watch.tmdbId, tv: watch.tv ? 1 : 0 } : { title: watch.title, year: watch.year ?? '' };
  for (;;) {
    const res = await fetch(`api/film?${new URLSearchParams({ ...query, details: 3 })}`);
    // A big year passes the 200 a minute limit (D-48), so wait it out.
    if (res.status === 429) { await new Promise(go => setTimeout(go, 1000 * (Number(res.headers.get('retry-after')) || 30))); continue; }
    if (!res.ok) throw new Error('lookup');
    return (await res.json()).film;
  }
}

// Looks every film up once, six at a time. Returns how many could not be reached.
async function findAll(films, progress) {
  const todo = films.filter(f => !found.has(f.key));
  let done = films.length - todo.length, failed = 0;
  const next = async () => {
    for (let film = todo.pop(); film; film = todo.pop()) {
      try {
        const match = await ask(film.watches.at(-1));
        found.set(film.key, match);
      } catch { failed++; }
      progress(++done, films.length);
    }
  };
  await Promise.all(Array.from({ length: 6 }, next));
  return failed;
}

// ---------- drawing: each page is one 360 x 640 frame of film, as approved in the reel mockup (D-79) ----------

export const FILM = '#0b0b0c', CREAM = '#f1ead8', SOFT = '#b9b29f', MARK = '#e9e27a', HI = '#35d17c';

export function rect(ctx, color, x, y, w, h, radius = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}
const dot = (ctx, color, x, y, r) => rect(ctx, color, x - r, y - r, r * 2, r * 2, r);

function faded(ctx, alpha, draw) {
  const before = ctx.globalAlpha;
  ctx.globalAlpha = before * alpha;
  draw();
  ctx.globalAlpha = before;
}

// Text is placed by its top edge, as in the mockup.
export function write(ctx, text, x, y, size, { color = CREAM, family = SANS, weight = 600, align = 'left', max = 300 } = {}) {
  do ctx.font = `${weight} ${size}px ${family}`; while (ctx.measureText(text).width > max && --size > 7);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y + size * 1.03, max);
}
export const disp = (ctx, text, x, y, size, style) => write(ctx, text.toUpperCase(), x, y, size, { family: DISPLAY, weight: 800, ...style });

// A sentence over as many lines as it needs.
function say(ctx, text, y, size = 13, { x = 30, width = 300, color = CREAM, weight = 600, align = 'left' } = {}) {
  ctx.font = `${weight} ${size}px ${SANS}`;
  wrap(t => ctx.measureText(t).width, text, width, 4).forEach((line, i) =>
    write(ctx, line, align === 'center' ? x + width / 2 : x, y + i * size * 1.35, size, { color, weight, align, max: width }));
}

// Every page is drawn for a moment in time: m.p(start, length) is how far one part has arrived, from 0 to 1.
const progress = time => (start, length = 0.3) => time === Infinity ? 1 : 1 - (1 - Math.min(1, Math.max(0, (time - start) / length))) ** 3;

// Black film with holes down both edges. The footer goes on with it.
function film(ctx, m, foot = true, holes = true) {
  rect(ctx, FILM, 0, 0, 360, 640);
  for (let y = 8; holes && y < 640; y += 32) { rect(ctx, CREAM, 7, y, 11, 12); rect(ctx, CREAM, 342, y, 11, 12); }
  // Everything but the film and its holes is drawn a little smaller, clear of Instagram's top and bottom (D-36).
  ctx.translate(180, 320);
  ctx.scale(0.9, 0.9);
  ctx.translate(-180, -321);
  rect(ctx, '#f1ead840', 28, 8, 304, 1);
  rect(ctx, '#f1ead840', 28, 633, 304, 1);
  if (foot) footer(ctx, m);
}
function footer(ctx, m) {
  if (m.username) write(ctx, `@${m.username}`, 30, 612, 10, { weight: 800, max: 150 });
  write(ctx, 'filmrolld.pages.dev', 330, 612, 10, { weight: 800, align: 'right', max: 150 });
}

// The site's name in its own lettering, green F first, centred on x.
function logo(ctx, x, y, size, color = CREAM, first = HI) {
  ctx.font = `400 ${size}px 'Limelight', serif`;
  const left = x - ctx.measureText('Filmrolld').width / 2;
  write(ctx, 'F', left, y, size, { family: "'Limelight', serif", weight: 400, color: first });
  write(ctx, 'ilmrolld', left + ctx.measureText('F').width, y, size, { family: "'Limelight', serif", weight: 400, color });
}

const titled = (ctx, text, x, y, size, style) => disp(ctx, text, x, y, size, { family: TITLE, weight: 400, ...style });
const title = (ctx, text) => titled(ctx, text, 30, 22, 34);
const art = (ctx, m, f, x, y, w, h) => poster(ctx, { title: f.title }, m.art.get(f.key) ?? null, { x, y, w, h }, 0);
// A poster lighting up out of the black.
const lit = (ctx, m, start, f, ...box) => faded(ctx, m.p(start), () => art(ctx, m, f, ...box));

// The darkened poster that stands for the films there is no room for.
function more(ctx, m, f, extra, x, y, w, h) {
  art(ctx, m, f, x, y, w, h);
  rect(ctx, '#000000b8', x, y, w, h);
  [`+${extra}`, 'more'].forEach((line, i) => write(ctx, line, x + w / 2, y + h / 2 - 14 + i * 13, 11, { weight: 800, align: 'center', max: w }));
}

// Bulbs come on one after another, going round the sign.
function bulbs(ctx, x, y, w, h, gap = 18, on = 1) {
  const across = Math.round(w / gap), down = Math.round(h / gap), points = [];
  for (let i = 0; i <= across; i++) for (const at of [y, y + h]) points.push([x + i * w / across, at]);
  for (let i = 1; i < down; i++) for (const at of [x, x + w]) points.push([at, y + i * h / down]);
  const angle = ([a, b]) => Math.atan2((b - y - h / 2) / h, (a - x - w / 2) / w);
  points.sort((a, b) => angle(a) - angle(b)).forEach(([a, b], i) => {
    ctx.save();
    const glow = i < on * points.length;
    if (glow) { ctx.shadowColor = '#e9e27a99'; ctx.shadowBlur = 5 * SCALE; }
    dot(ctx, glow ? '#fff6b0' : '#3a3822', a, b, 3);
    ctx.restore();
  });
}

export function star(ctx, color, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.fillStyle = color;
  ctx.fill(new Path2D('M12 1l3.2 7.1 7.8.8-5.8 5.3 1.6 7.7L12 18l-6.8 3.9 1.6-7.7L1 8.9l7.8-.8z'));
  ctx.restore();
}

// ---------- pages: each returns { name, draw, alt } or null when there is too little to show ----------

// F1 and F2: every film once, then (on Next) every watch sorted into month strips.
function wallPage(data) {
  const monthOfWatch = w => Number(w.watchedDate.slice(5, 7)) - 1;
  const months = Array.from({ length: 12 }, (_, i) => data.watches.filter(w => monthOfWatch(w) === i));
  const busiest = months.reduce((best, list, i) => list.length > months[best].length ? i : best, 0);
  const busyFilms = new Set(months[busiest].map(filmKey)).size;
  const n = data.films.length, left = n % 9 || 9;
  const first = n <= 126
    ? data.films.map((f, i) => ({ x: 30 + (i % 9) * 33.6 + (i >= n - left ? (9 - left) * 16.8 : 0), y: 100 + Math.floor(i / 9) * 33, w: 31, h: 31 }))
    : place({ x: 30, y: 100, w: 300, h: 490 }, n, { gap: 2 });
  const lines = months.map(list => Math.max(1, Math.ceil(list.length / 13)));
  const step = Math.min(24, 476 / lines.reduce((a, b) => a + b));
  const byMonth = new Map(), strips = [];
  let y = 100;
  months.forEach((list, i) => {
    strips.push({ y, h: lines[i] * step });
    list.forEach((w, j) => byMonth.set(w, { x: 58 + (j % 13) * 21, y: y + Math.floor(j / 13) * step, w: 19, h: step - 2 }));
    y += lines[i] * step + 2;
  });
  const watches = data.films.flatMap((f, i) => f.watches.map((watch, k) => ({ f, watch, from: first[i], extra: k > 0 })));
  return {
    name: 'wall',
    months: true,
    length: 1.6,
    cues: () => series(16, 0, 1.3 / 16, 'tick'),
    alt: `Your ${data.year}: ${plural(n, 'film')}`,
    // t: 0 is each film once, 1 is by month.
    draw(ctx, m, t = 0) {
      film(ctx, m);
      title(ctx, `Your ${data.year}`);
      if (t > 0.5) say(ctx, `${MONTH_NAMES[busiest]} was your busiest month, with ${busyFilms === months[busiest].length ? plural(busyFilms, 'film') : `${months[busiest].length} watches`}.`, 70, 11.5);
      else say(ctx, `You watched ${plural(n, 'film')}, ${data.watches.length} ${data.watches.length === 1 ? 'time' : 'times'} in all.`, 70);
      faded(ctx, t, () => strips.forEach((strip, i) => {
        rect(ctx, '#1a1b1e', 56, strip.y - 1, 276, strip.h);
        ctx.strokeStyle = '#f1ead866';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        for (const at of [strip.y - 1, strip.y + strip.h - 1]) { ctx.beginPath(); ctx.moveTo(56, at); ctx.lineTo(332, at); ctx.stroke(); }
        ctx.setLineDash([]);
        write(ctx, MONTH_NAMES[i].slice(0, 3), 30, strip.y + 5, 10, { weight: 800 });
      }));
      for (const { f, watch, from, extra } of watches) {
        const to = byMonth.get(watch), mix = key => from[key] + (to[key] - from[key]) * t;
        faded(ctx, (extra ? t : 1) * m.p(data.films.indexOf(f) * 1.3 / n), () => art(ctx, m, f, mix('x'), mix('y'), mix('w'), mix('h')));
      }
    },
  };
}

// F3: four sentences on a clapperboard, each ending in its number.
function numbersPage(data) {
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const most = Math.max(...data.weekdays);
  // Every night that ties for the most, Monday first like the bars. Past three there is no one film night.
  const tops = [1, 2, 3, 4, 5, 6, 0].filter(day => data.weekdays[day] === most);
  const short = tops.map(day => names[day].slice(0, 3));
  const nights = tops.length === 1 ? names[tops[0]] : tops.length > 3 ? 'It varies' : `${short.slice(0, -1).join(', ')} & ${short.at(-1)}`;
  const watched = new Set(data.watches.map(w => w.watchedDate));
  // Ties: the pick goes into the year's data, so the share images follow it.
  const mine = chosen('numbers', []);
  data.streak = data.streaks.find(s => s[0].day === mine[0]) ?? data.streak;
  data.busiest = data.busiestDays.find(d => d.day === mine[1]) ?? data.busiest;
  const long = date => new Date(date).toLocaleDateString('en', { month: 'long', day: 'numeric', timeZone: 'UTC' });
  const thumb = watch => ({ key: filmKey(watch), title: watch.title });
  const span = s => s.length > 1 ? `${long(s[0].day)} to ${long(s.at(-1).day)}` : long(s[0].day);
  // A run of one day, or a busiest day of one film, is every day: nothing to choose.
  const runs = data.streak.length > 1 ? data.streaks : [], days = data.busiest.watches.length > 1 ? data.busiestDays : [];
  return {
    shared() { return this.picks(); },
    name: 'numbers',
    hits: () => [runs.length > 1 ? [30, 273, 300, 55] : null, days.length > 1 ? [30, 408, 300, 50] : null],
    picks: () => [
      ...runs.length > 1 ? [{ slot: 0, label: 'Longest run (Tied)', value: data.streak[0].day, options: runs.map(s => [s[0].day, span(s)]), set: v => { mine[0] = v; data.streak = runs.find(s => s[0].day === v); } }] : [],
      ...days.length > 1 ? [{ slot: 1, label: 'Busiest day (Tied)', value: data.busiest.day, options: days.map(d => [d.day, long(d.day)]), set: v => { mine[1] = v; data.busiest = days.find(d => d.day === v); } }] : [],
    ],
    length: 3.8,
    cues: () => [...series(16, 0, 1.4 / 16, 'tick'), ...series(data.streak.slice(-7).length, 1.4, 0.12, 'glow'),
      ...series(data.busiest.watches.slice(0, 7).length, 2.3, 0.12, 'glow'), ...series(7, 2.8, 0.08, 'note')],
    get alt() { return `You watched a film on ${plural(data.days, 'day')}. Your longest run was ${plural(data.streak.length, 'day')} in a row. ${tops.length > 1 && tops.length < 4 ? 'Your film nights were' : 'Your film night was'} ${nights}.`; },
    draw(ctx, m) {
      const run = new Set(data.streak.map(s => s.day)), busy = data.busiest;
      film(ctx, m);
      const clapper = (y, h, lean) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(30, y, 300, h);
        ctx.clip();
        rect(ctx, FILM, 30, y, 300, h);
        for (let x = -10; x < 360; x += 44) {
          ctx.fillStyle = CREAM;
          ctx.beginPath();
          [[x + lean, y], [x + lean + 22, y], [x + 22 - lean, y + h], [x - lean, y + h]].forEach(([a, b]) => ctx.lineTo(a, b));
          ctx.fill();
        }
        ctx.restore();
      };
      clapper(16, 18, 5);
      clapper(36, 6, -2);
      const heading = (text, y) => say(ctx, text, y, 13);
      const posters = (watches, y, start) => watches.slice(0, 7).forEach((w, i) => lit(ctx, m, start + i * 0.12, thumb(w), 30 + i * 43, y, 39, 58));
      heading('You watched a film on', 50);
      disp(ctx, plural(Math.round(data.days * m.p(0, 1.4)), 'day'), 30, 62, 52, { color: HI });
      'JFMAMJJASOND'.split('').forEach((letter, month) => {
        write(ctx, letter, 30, 130 + month * 9, 8, { color: SOFT });
        for (let d = 1; d <= new Date(Date.UTC(data.year, month + 1, 0)).getUTCDate(); d++) {
          const iso = `${data.year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          const x = 46 + (d - 1) * 9.2, y = 131 + month * 9;
          rect(ctx, '#f1ead81c', x, y, 7, 7);
          // January 1 first, December 31 last.
          if (watched.has(iso)) faded(ctx, m.p((month * 31 + d) / 372 * 1.4, 0.15), () => rect(ctx, run.has(iso) || iso === busy.day ? MARK : CREAM, x, y, 7, 7));
        }
      });
      heading('Your longest run was', 258);
      disp(ctx, `${plural(data.streak.length, 'day')} in a row`, 30, 273, 30, { color: HI });
      if (data.streak.length > 1) write(ctx, `${long(data.streak[0].day)} to ${long(data.streak.at(-1).day)}.`, 30, 313, 11, { color: SOFT });
      posters(data.streak.slice(-7).map(s => s.watch), 332, 1.4);
      heading(`Your busiest day was ${long(busy.day)}, with`, 408);
      disp(ctx, plural(busy.watches.length, 'film'), 30, 423, 30, { color: HI });
      posters(busy.watches, 464, 2.3);
      heading(tops.length > 1 && tops.length < 4 ? 'Your film nights were' : 'Your film night was', 538);
      disp(ctx, nights, 30, 553, 30, { color: HI, max: 150 });
      [1, 2, 3, 4, 5, 6, 0].forEach((weekday, i) => {
        const height = data.weekdays[weekday] / most * 30 * m.p(2.8 + i * 0.08, 0.45), x = 190 + i * 20;
        rect(ctx, tops.includes(weekday) ? HI : '#f1ead855', x, 584 - height, 16, height);
        write(ctx, names[weekday][0], x + 8, 587, 9, { color: SOFT, align: 'center' });
      });
    },
  };
}

// F8: the hours, as one film reel for each full day.
function timePage(data, details) {
  const minutes = data.watches.reduce((sum, w) => sum + (details.get(filmKey(w))?.runtime ?? 0), 0);
  const hours = Math.round(minutes / 60), days = minutes / 1440, reels = Math.ceil(days);
  if (!hours) return null;
  let columns = 3;
  while (columns < 8 && Math.ceil(reels / columns) * (318 / columns) > 430) columns++;
  const cell = 288 / columns, size = cell * 5 / 6, apart = Math.min(0.12, 2.4 / reels);
  return {
    name: 'time',
    length: 0.5 + reels * apart,
    cues: () => series(reels, 0.1, apart, 'tick'),
    alt: `You spent ${plural(hours, 'hour')} watching films`,
    draw(ctx, m) {
      film(ctx, m);
      say(ctx, 'You spent', 22);
      disp(ctx, plural(Math.round(hours * m.p(0, reels * apart)), 'hour'), 30, 34, 52, { color: HI });
      say(ctx, `watching films. Back to back, that would take ${days < 1 ? 'less than a day' : `almost ${plural(reels, 'day')}`}.`, 98);
      say(ctx, 'Each reel below is one full day.', 140, 11, { color: SOFT });
      for (let i = 0; i < reels; i++) {
        const x = 36 + (i % columns) * cell + cell / 2, y = 170 + Math.floor(i / columns) * cell * 1.06 + size / 2;
        const here = m.p(0.1 + i * apart), r = size / 2 * (0.6 + 0.4 * here);
        if (!here) continue;
        dot(ctx, '#f1ead81f', x, y, r);
        ctx.fillStyle = CREAM;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.min(1, days - i) * Math.PI * 2);
        ctx.fill();
        for (let k = 0; k < 5; k++) dot(ctx, FILM, x + Math.sin(k * Math.PI * 0.4) * r * 0.58, y - Math.cos(k * Math.PI * 0.4) * r * 0.58, r * 0.22);
        dot(ctx, FILM, x, y, r * 0.12);
      }
    },
  };
}

// F4 and F5: most watched and highest rated, laid out the same way.
function peoplePage(data, details, role, { heading, noun, who }) {
  const mine = chosen(role, { most: [], top: [] });
  const ranked = () => rankPeople(data.films, details, role, mine);
  const { most, top } = ranked();
  if (!most.length) return null;
  const cast = role === 'cast';
  const sections = () => {
    const { most, top } = ranked();
    return [
      { y: 84, lead: `You watched the most films ${who}`, list: most, count: p => plural(p.films.length, 'film'), next: p => plural(p.films.length, 'film') },
      ...(top.length ? [{ y: 322, lead: 'Your highest ratings went to', list: top, count: p => `${p.average.toFixed(1)} stars on average, ${p.films.length} films`, next: p => `${p.average.toFixed(1)} stars, ${p.films.length} films` }] : []),
    ];
  };
  // A place can be changed only when someone else ties for it. Slots 0 to 2 are most films, 3 to 5 highest rated.
  const places = () => {
    const now = ranked();
    return [['most', now.most, now.allMost, p => p.count, 'Most films', 84], ['top', now.top, now.allTop, p => p.average, 'Highest rated', 322]]
      .flatMap(([key, shown, all, score, label, y], block) => shown.map((person, i) => ({
        slot: block * 3 + i, group: `tied ${key}`, key, shown, i, label: `${label}, number ${i + 1} (Tied)`, value: person.name,
        tied: all.filter(p => score(p) === score(person)),
        box: i ? [30, y + 152 + i * 19, 300, 19] : [130, y + 15, 200, 52],
      }))).filter(place => place.tied.length > 1);
  };
  const placeSlot = ({ slot, group, key, shown, i, label, value, tied, box }) => ({
    slot, group, label, value, box, person: value,
    options: tied.map(p => [p.name, `${p.name} (${plural(p.films.length, 'film')}, ${p.average.toFixed(1)} stars)`]),
    set: v => {
      const names = shown.map(p => p.name), other = names.indexOf(v); // already shown, so the two trade places
      if (other >= 0) names[other] = names[i];
      names[i] = v;
      mine[key] = names;
    },
  });
  const posters = () => sections().flatMap(({ y, list: [person] }, b) => {
    const under = y + (cast ? 84 : 91); // as drawn below
    return posterSlots(person, 3, 6 + b * 3, k => [134 + k * 50, under, 46, 69]);
  });
  const slots = () => [...places().map(placeSlot), ...posters()];
  return {
    // The share images show who holds the most-films places.
    shared: () => places().filter(p => p.key === 'most').map(p => ({ ...placeSlot(p), label: `${heading}, number ${p.i + 1} (Tied)` })),
    name: cast ? 'actors' : 'directors',
    length: 2.6,
    cues: () => series(2, 0, 0.9, 'reveal'),
    needs: () => sections().flatMap(b => b.list.map(p => p.photo)), // all three, for the share images
    get alt() { return `${heading}. ${sections().map(b => `${b.lead} ${b.list[0].name}`).join('. ')}`; },
    hits: () => boxes(slots()),
    picks: slots,
    draw(ctx, m) {
      film(ctx, m);
      if (cast) { // an actor's dressing room
        bulbs(ctx, 34, 16, 292, 48, 18, m.p(0, 1));
        titled(ctx, heading, 180, 23, 30, { align: 'center' });
      } else { // the back of a director's chair
        rect(ctx, CREAM, 30, 10, 9, 66, 4);
        rect(ctx, CREAM, 321, 10, 9, 66, 4);
        rect(ctx, '#1f4d3a', 36, 18, 288, 44);
        ctx.strokeStyle = '#f1ead880';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        for (const at of [19, 61]) { ctx.beginPath(); ctx.moveTo(36, at); ctx.lineTo(324, at); ctx.stroke(); }
        ctx.setLineDash([]);
        ctx.letterSpacing = '2px';
        titled(ctx, heading, 180, 22, 30, { align: 'center' });
        ctx.letterSpacing = '0px';
      }
      sections().forEach(({ y, lead, list: [person, ...rest], count, next }, i) => {
        say(ctx, lead, y);
        const photo = cast ? [37, y + 29, 78, 124] : [30, y + 22, 92, 138];
        const start = i * 0.9;
        if (cast) bulbs(ctx, 33, y + 25, 86, 132, 22, m.p(start, 0.9));
        faded(ctx, m.p(start, 0.5), () => picture(ctx, person.photo, person.name, ...photo));
        const top = photo[1], under = photo[1] + photo[3] - 69, big = person.name.length > 15 ? 19 : 23;
        disp(ctx, person.name, 134, top - big * 0.31, big, { max: 196 }); // capitals level with the photo's top
        write(ctx, count(person), 134, top + 25, 13, { color: HI, weight: 800, max: 196 });
        const films = featured(person);
        films.slice(0, 3).forEach((f, k) => lit(ctx, m, start + 0.4 + k * 0.18, f, 134 + k * 50, under, 46, 69));
        if (films.length > 3) faded(ctx, m.p(start + 0.95), () => more(ctx, m, films[3], films.length - 3, 284, under, 46, 69));
        rest.forEach((p, k) => {
          write(ctx, p.name, 30, y + 171 + k * 19, 12, { max: 170 });
          write(ctx, next(p), 330, y + 171 + k * 19, 12, { color: SOFT, align: 'right', max: 120 });
        });
      });
      if (top.length) {
        rect(ctx, '#f1ead840', 30, 310, 300, 1);
        say(ctx, `Highest ratings counts ${noun} with 3 films or more.`, 576, 11, { color: SOFT });
      }
    },
  };
}

// F6: the longest review, word for word, typed out on a phone.
function reviewPage(data) {
  if (!data.longest) return null;
  const { watch, words } = data.longest, f = data.films.find(x => x.key === filmKey(watch));
  return {
    name: 'review',
    length: 4.8,
    cues: () => [[0.6, 'typing', 3.8]],
    alt: `Your longest review, ${words} words about ${watch.title}: ${watch.reviewText.replace(/<[^>]+>/g, '')}`,
    draw(ctx, m) {
      film(ctx, m);
      title(ctx, 'Your longest review');
      say(ctx, `${words} of the ${data.words.toLocaleString('en')} words you wrote this year are about this film.`, 66, 12);
      art(ctx, m, f, 30, 104, 40, 60);
      disp(ctx, watch.title, 80, 116, 20, { max: 250 });
      if (f.rating) for (let i = 0; i < 5; i++) star(ctx, i < Math.round(f.rating) ? MARK : '#4a4a45', 80 + i * 16, 142, 14);
      ctx.save();
      ctx.globalAlpha = m.p(0, 0.6); // the phone comes up into view
      ctx.translate(0, (1 - m.p(0, 0.6)) * 8);
      rect(ctx, '#34363c', 41, 176, 278, 426, 34);
      rect(ctx, '#14181c', 47, 182, 266, 414, 28);
      rect(ctx, '#34363c', 150, 188, 60, 13, 7);
      write(ctx, 'Your review', 62, 204, 10, { color: SOFT });
      rect(ctx, '#f1ead826', 62, 219, 236, 1);
      ctx.font = `400 12px ${SANS}`;
      const measure = t => ctx.measureText(t).width;
      const lines = watch.reviewText.replace(/<[^>]+>/g, '').split(/\n+/).filter(p => p.trim())
        .flatMap((p, i) => [...(i ? [''] : []), ...wrap(measure, p, 236, 99)]);
      const fits = lines.slice(0, 21);
      if (lines.length > 21) {
        while (!fits.at(-1)) fits.pop();
        fits[fits.length - 1] += '…';
      }
      const typing = m.p(0.6, 4.2) < 1;
      // Steady typing speed, unlike the eased parts.
      let left = m.time === Infinity ? Infinity : Math.max(0, (m.time - 0.6) / 3.8) * fits.join('').length;
      for (let i = 0; i < fits.length && left > 0; i++) {
        const shown = fits[i].slice(0, Math.ceil(left));
        write(ctx, shown, 62, 224 + i * 17, 12, { weight: 400, max: 236 });
        left -= fits[i].length;
        if (left <= 0 && typing) rect(ctx, HI, 64 + measure(shown), 225 + i * 17, 2, 13);
      }
      ctx.restore();
    },
  };
}

// F7: every five star film under a cinema marquee.
function fivePage(data) {
  const five = data.films.filter(f => f.rating === 5);
  return five.length ? {
    name: 'five-stars',
    length: 1.3 + Math.min(five.length, 30) * 0.07,
    cues: () => [...series(5, 0.3, 0.18, 'sparkle'), ...series(Math.min(five.length, 20), 0.9, Math.min(five.length, 30) * 0.07 / Math.min(five.length, 20), 'tick')],
    alt: `${plural(five.length, 'film')} you gave five stars`,
    draw(ctx, m) {
      film(ctx, m);
      bulbs(ctx, 34, 14, 292, 96, 18, m.p(0, 1.2));
      for (let i = 0; i < 5; i++) faded(ctx, m.p(0.3 + i * 0.18), () => star(ctx, MARK, 138 + i * 17, 30, 15));
      const apart = Math.min(0.07, 2 / five.length);
      titled(ctx, 'Five stars', 180, 49, 32, { align: 'center' });
      write(ctx, `You gave ${plural(five.length, 'film')} five stars.`, 180, 86, 11, { align: 'center' });
      if (five.length > 25) {
        place({ x: 30, y: 122, w: 300, h: 468 }, five.length, { gap: 4 }).forEach((c, i) => lit(ctx, m, 0.9 + i * apart, five[i], c.x, c.y, c.w, c.h));
      } else five.forEach((f, i) => {
        const row = Math.floor(i / 5), inRow = Math.min(5, five.length - row * 5);
        const down = five.length > 10 ? 0 : (440 - Math.ceil(five.length / 5) * 88) / 2; // a few sit mid-page
        lit(ctx, m, 0.9 + i * apart, f, 180 - (inRow * 60 - 4) / 2 + (i % 5) * 60, 122 + down + row * 88, 56, 84);
      });
    },
  } : null;
}

// F12: a cinema with one booked seat per rated film.
function ratingsPage(data) {
  const rated = data.films.filter(f => f.rating);
  if (!rated.length) return null;
  const steps = [5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5].map(value => ({ value, count: rated.filter(f => f.rating === value).length }));
  const top = steps.reduce((best, s) => s.count > best.count ? s : best);
  const alone = steps.filter(s => s.count === top.count).length === 1; // a few films often tie
  const said = rated.length === 1 ? `You rated one film, ${top.value} stars.` : alone ? `You gave ${top.value} stars more than any other rating, to ${plural(top.count, 'film')}.` : 'No single rating came out on top.';
  const mean = rated.reduce((sum, f) => sum + f.rating, 0) / rated.length;
  const rows = per => steps.map(s => Math.max(1, Math.ceil(s.count / per)));
  const sum = list => list.reduce((a, b) => a + b);
  const per = [15, 20, 30, 40].find(p => sum(rows(p)) <= 18) ?? 60;
  const lines = rows(per), pitch = (396 - 9 * 6) / sum(lines), width = 240 / per;
  const scale = Math.min(width / 16, pitch / 21, 1);
  // Cinemas sell the middle seats first.
  const order = Array.from({ length: per }, (_, i) => i).sort((a, b) => Math.abs(a - (per - 1) / 2) - Math.abs(b - (per - 1) / 2) || b % 2 - a % 2);
  const rank = [];
  order.forEach((seat, i) => { rank[seat] = i; });
  const chair = (ctx, x, y, seat, arm) => {
    rect(ctx, seat, x + 1.5 * scale, y + 6 * scale, 11 * scale, 12 * scale, 3 * scale);
    rect(ctx, arm, x, y + 11 * scale, 2.5 * scale, 9 * scale, scale);
    rect(ctx, arm, x + 11.5 * scale, y + 11 * scale, 2.5 * scale, 9 * scale, scale);
  };
  return {
    name: 'ratings',
    length: 3,
    cues: () => series(10, 0, 0.22, 'tick'),
    alt: `Your ratings. ${said} Average ${mean.toFixed(1)}.`,
    draw(ctx, m) {
      film(ctx, m);
      title(ctx, 'Your ratings');
      say(ctx, said, 68);
      ctx.save();
      ctx.shadowColor = '#f1ead855';
      ctx.shadowBlur = 16 * SCALE;
      ctx.shadowOffsetY = 8 * SCALE;
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.ellipse(180, 115, 122, 7, 0, Math.PI, 0);
      ctx.fill();
      ctx.restore();
      ctx.letterSpacing = '4px';
      write(ctx, 'SCREEN', 182, 123, 9, { color: SOFT, align: 'center' });
      ctx.letterSpacing = '0px';
      let y = 146;
      steps.forEach((step, row) => {
        const best = alone && step === top, middle = y + lines[row] * pitch / 2 - 8;
        write(ctx, `${step.value} ★`, 30, middle, 11, { weight: 800, color: best ? HI : step.count ? CREAM : SOFT });
        write(ctx, String(step.count), 330, middle, 11, { weight: 800, align: 'right', color: best ? HI : SOFT });
        for (let i = 0; i < lines[row] * per; i++) {
          const line = Math.floor(i / per), taken = line * per + rank[i % per] < step.count;
          const x = 62 + (i % per) * width, seatY = y + line * pitch;
          chair(ctx, x, seatY, '#222327', '#2c2d32');
          if (taken) faded(ctx, m.p(row * 0.22 + rank[i % per] * 0.03, 0.2), () => chair(ctx, x, seatY, best ? HI : '#8fa6d8', best ? HI : '#8fa6d8'));
        }
        y += lines[row] * pitch + 6;
      });
      [...alone ? [[62, HI, 'Most given']] : [], [160, '#8fa6d8', 'A film'], [232, '#222327', 'Empty']].forEach(([x, color, label]) => {
        rect(ctx, color, x, 558, 10, 10, 3);
        if (label === 'Empty') { ctx.strokeStyle = '#6b7989'; ctx.lineWidth = 1; ctx.stroke(); }
        write(ctx, label, x + 15, 556, 10, { max: 70 });
      });
      write(ctx, `Your average was ${mean.toFixed(1)} stars.`, 180, 581, 12, { align: 'center' });
    },
  };
}

// Red stage curtains and the drape above them, pulled apart by "open", from 0 to 1.
function curtains(ctx, open) {
  for (const side of [0, 1]) {
    ctx.save();
    if (side) { ctx.translate(360, 0); ctx.scale(-1, 1); }
    ctx.translate(-180 * 0.88 * open, 0);
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 30;
    rect(ctx, '#5e0f16', 0, 0, 180, 640);
    ctx.shadowBlur = 0;
    for (let x = 0; x < 180; x += 36) {
      const fold = ctx.createLinearGradient(x, 0, x + 36, 0);
      [[0, '#5e0f16'], [0.5, '#9b1c27'], [1, '#5e0f16']].forEach(stop => fold.addColorStop(...stop));
      rect(ctx, fold, x, 0, 36, 640);
    }
    ctx.restore();
  }
  const drape = ctx.createLinearGradient(0, 0, 0, 40);
  drape.addColorStop(0, '#5e0f16');
  drape.addColorStop(1, '#9b1c27');
  rect(ctx, drape, 0, 0, 360, 40);
  ctx.fillStyle = '#9b1c27';
  for (let x = 30; x < 360; x += 60) {
    ctx.beginPath();
    ctx.ellipse(x, 40, 30, 14, 0, 0, Math.PI);
    ctx.fill();
  }
}

// F11: opens the part about this year's releases (D-77's top 10 and the rest follow it). Curtains, no film holes (D-106).
function openerPage(data, details) {
  const fresh = data.films.filter(f => details.get(f.key)?.released?.startsWith(`${data.year}-`));
  return fresh.length ? {
    name: 'now-showing',
    length: 1.3,
    cues: () => [[0.1, 'reveal']],
    alt: `Part two. Now showing ${data.year}: only films released this year. You watched ${fresh.length}.`,
    draw(ctx, m) {
      const full = ctx.getTransform();
      film(ctx, m, false, false);
      const arrive = (start, draw) => {
        const p = m.p(start, 0.45);
        faded(ctx, p, () => { ctx.save(); ctx.translate(0, 14 * (1 - p)); draw(); ctx.restore(); });
      };
      const middle = { align: 'center' };
      arrive(0.3, () => { ctx.letterSpacing = '3px'; disp(ctx, 'Part two', 180, 188, 13, { color: GOLD, ...middle }); ctx.letterSpacing = '0px'; });
      arrive(0.4, () => ['Now', 'showing'].forEach((word, i) => titled(ctx, word, 180, 216 + i * 46, 44, middle)));
      arrive(0.55, () => disp(ctx, `${data.year}`, 180, 320, 66, middle));
      arrive(0.7, () => ['Only films released this year.', `You watched ${fresh.length}.`].forEach((line, i) => write(ctx, line, 180, 408 + i * 22, 15, { weight: 700, ...middle })));
      const shrunk = ctx.getTransform();
      ctx.setTransform(full);
      curtains(ctx, m.p(0.1, 0.8));
      ctx.setTransform(shrunk);
      footer(ctx, m);
    },
  } : null;
}

// ---------- F13 to F22 (D-81). Some ask for the person's own choices. ----------

// Choices are kept with the upload, until the tab is closed (D-72). Another upload starts afresh.
const PICKS = 'filmrolld-picks', SEEN = 'filmrolld-saved';
const picks = new Map();
const chosen = (name, start) => picks.get(name) ?? picks.set(name, start).get(name);
// A short fingerprint of what was uploaded: it says "the same films again" and nothing about them.
let upload = '';
function recall(data) {
  let hash = 5381;
  for (const c of JSON.stringify([state.username, data.watches.map(w => [w.title, w.year, w.watchedDate, w.rating])])) hash = (hash * 33 ^ c.charCodeAt(0)) >>> 0;
  upload = hash.toString(36);
  picks.clear();
  try {
    const kept = JSON.parse(sessionStorage.getItem(PICKS));
    if (kept?.upload === upload) for (const [name, pick] of kept.picks) picks.set(name, pick);
  } catch { /* nothing kept */ }
}
function keepPicks() {
  try { sessionStorage.setItem(PICKS, JSON.stringify({ upload, picks: [...picks] })); } catch { /* not kept */ }
}
// Whether this upload has reached the images before, so it opens on them.
const reached = () => { try { return JSON.parse(localStorage.getItem(SEEN)) ?? []; } catch { return []; } };
function reach() {
  try { localStorage.setItem(SEEN, JSON.stringify([upload, ...reached().filter(x => x !== upload)].slice(0, 10))); } catch { /* not remembered */ }
}
// Picking a film that is already on the list trades their places.
const trade = (list, i, key) => { const other = list.indexOf(key); if (other >= 0) list[other] = list[i]; list[i] = key; };

// The posters shown under a highlighted person: the ones picked first, then the rest of what was watched.
const featured = person => {
  const first = (chosen('featured', {})[person.name] ?? []).map(key => person.films.find(f => f.key === key)).filter(Boolean);
  return [...first, ...person.films.filter(f => !first.includes(f))];
};
// A slot for each poster, only when some of the person's films are left out.
const posterSlots = (person, n, from, box) => person.films.length <= n ? [] : featured(person).slice(0, n).map((f, k, shown) => ({
  slot: from + k, label: `${person.name}, poster ${k + 1}`, value: f.key, box: box(k),
  group: `posters ${person.name}`, of: person.name, short: n > 1 ? `Film ${k + 1}` : 'Film', // listed under the person in the picker
  options: [...person.films].sort((a, b) => byName(a.title, b.title)).map(x => [x.key, named(x)]),
  set: v => {
    const keys = shown.map(x => x.key);
    trade(keys, k, v);
    chosen('featured', {})[person.name] = keys;
  },
}));
const boxes = slots => {
  const list = [];
  for (const one of slots) list[one.slot] = one.box;
  return Array.from(list, box => box ?? null);
};

const faces = new Map(); // URL -> image already loaded, for pictures that follow a choice
const want = urls => Promise.all(urls.filter(Boolean).map(async url => faces.set(url, await image(url))));

const theirs = new Map(); // actor id -> promise of the titles they were in this year
const actorFilms = id => {
  if (!theirs.has(id)) theirs.set(id, fetch(`api/film?person=${id}&year=${YEAR}`).then(r => r.ok ? r.json() : Promise.reject())
    .then(r => r.titles).catch(() => { theirs.delete(id); return null; }));
  return theirs.get(id);
};

const named = (f, year = f.year) => year ? `${f.title} (${year})` : f.title;
const day = date => new Date(date).toLocaleDateString('en', { month: 'long', day: 'numeric', timeZone: 'UTC' });
export const GOLD = '#d9b65a';

// One part arriving: from an offset (x, y) or a size (s) around (cx, cy).
function arrive(ctx, m, start, draw, { x = 0, y = 0, s = 1, cx = 180, cy = 320 } = {}) {
  const p = m.p(start, 0.42);
  if (!p) return;
  const k = s + (1 - s) * p;
  ctx.save();
  ctx.globalAlpha *= p;
  ctx.translate(cx + x * (1 - p), cy + y * (1 - p));
  ctx.scale(k, k);
  ctx.translate(-cx, -cy);
  draw();
  ctx.restore();
}

// Wrapped to some lines, ending in "…" when it doesn't fit.
function lines(ctx, text, x, y, size, width, most, { family = SANS, weight = 600, color = CREAM, align = 'left' } = {}) {
  ctx.font = `${weight} ${size}px ${family}`;
  const out = wrap(t => ctx.measureText(t).width, text, width, most);
  out.forEach((line, i) => write(ctx, line, align === 'center' ? x + width / 2 : x, y + i * size * 1.18, size, { family, weight, color, align, max: width }));
  return out.length;
}
// A wide face cuts long titles short, so a heading gets smaller (to 60%) before it gives up words.
function heading(ctx, text, x, y, size, width, most, style) {
  const full = text.toUpperCase(), least = size * 0.6;
  const cut = () => { ctx.font = `800 ${size}px ${DISPLAY}`; return wrap(t => ctx.measureText(t).width, full, width, most).at(-1).endsWith('…'); };
  while (size > least && cut()) size -= 0.5;
  return lines(ctx, full, x, y, size, width, most, { family: DISPLAY, weight: 800, ...style });
}

export function stars(ctx, x, y, value, size, color, empty = '#4a4a45') {
  for (let i = 0; i < 5; i++) {
    const part = Math.max(0, Math.min(1, value - i)), left = x + i * (size + 1);
    star(ctx, empty, left, y, size);
    if (!part) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, y, size * part, size);
    ctx.clip();
    star(ctx, color, left, y, size);
    ctx.restore();
  }
}

const picture = (ctx, url, name, x, y, w, h) => poster(ctx, { title: name }, faces.get(url) ?? null, { x, y, w, h }, 0, 0.2);

function header(ctx, text, line) {
  title(ctx, text);
  say(ctx, line, 68, 12);
}

// F13: a tear-off calendar with each month's film.
function monthlyPage(data) {
  const months = MONTH_NAMES.map((_, i) => data.films.filter(f => f.watches.some(w => Number(w.watchedDate.slice(5, 7)) === i + 1))
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)));
  if (months.filter(list => list.length).length < 2) return null;
  // Among equally rated films, one not already on an earlier month.
  const used = new Set();
  const pick = chosen('monthly', months.map(list => {
    const film = list.find(f => f.rating === list[0].rating && !used.has(f.key)) ?? list[0];
    if (film) used.add(film.key);
    return film?.key;
  }));
  const box = i => [30 + (i % 4) * 77, 108 + Math.floor(i / 4) * 154, 69, 144];
  return {
    name: 'monthly',
    length: 2.3,
    cues: () => series(12, 0, 0.15, 'tick'),
    alt: `A film a month: ${months.map((list, i) => list.length ? `${MONTH_NAMES[i]}, ${list.find(f => f.key === pick[i])?.title}` : '').filter(Boolean).join('. ')}`,
    hits: () => months.map((list, i) => list.length > 1 ? box(i) : null),
    picks: () => months.flatMap((list, i) => list.length > 1 ? [{ slot: i, label: MONTH_NAMES[i], value: pick[i], options: list.map(f => [f.key, named(f)]), set: v => { pick[i] = v; } }] : []),
    draw(ctx, m) {
      film(ctx, m);
      header(ctx, 'A film a month', 'Your highest rated film from each month.');
      months.forEach((list, i) => {
        const [x, y] = box(i), f = list.find(f => f.key === pick[i]);
        arrive(ctx, m, i * 0.15, () => {
          rect(ctx, '#efe9da', x, y, 69, 144, 3);
          rect(ctx, '#1f4d3a', x, y, 69, 22, 3);
          disp(ctx, MONTH_NAMES[i].slice(0, 3), x + 34.5, y + 3, 13, { align: 'center' });
          for (const dx of [14, 49]) rect(ctx, SOFT, x + dx, y - 5, 6, 11, 3);
          if (!f) return write(ctx, 'No films', x + 34.5, y + 66, 10, { color: '#6b6458', align: 'center', max: 65 });
          art(ctx, m, f, x + 4, y + 26, 61, 92);
          if (!f.rating) return;
          write(ctx, String(f.rating), x + 36, y + 125, 12, { color: '#17130c', weight: 800, align: 'right' });
          star(ctx, '#17130c', x + 39, y + 126, 11);
        }, { y: -14 });
      });
    },
  };
}

// F14: four lit poster cases, filled by the person.
function favoritesPage(data) {
  const n = Math.min(4, data.films.length);
  if (!n) return null;
  const pick = chosen('favorites', [null, null, null, null]), shown = () => pick.slice(0, n);
  const heading = n === 1 ? 'Your favorite' : 'Your favorites';
  const line = n === 1 ? 'Your favorite film that you watched this year.' : `Your ${['two', 'three', 'four'][n - 2]} favorite films that you watched this year.`;
  // One row sits mid-page; a case on its own in a row is centred.
  const box = i => [i === n - 1 && i % 2 === 0 ? 109 : 34 + (i % 2) * 150, (n < 3 ? 222 : 104) + Math.floor(i / 2) * 236, 142, 226];
  const options = [['', 'Pick a film'], ...[...data.films].sort((a, b) => byName(a.title, b.title)).map(f => [f.key, named(f), f.rating ?? 0])];
  const find = key => data.films.find(f => f.key === key);
  return {
    name: 'favorites',
    label: heading,
    length: 2.3,
    cues: () => series(n, 0.2, 0.45, 'glow').filter(([, , i]) => find(pick[i])),
    blank: () => !shown().some(find),
    get alt() { return `${heading}: ${shown().map(find).filter(Boolean).map(f => f.title).join(', ') || 'none picked yet'}`; },
    missing: () => shown().every(find) ? null : n === 1 ? 'Pick a film to save this page.' : `Pick all ${['two', 'three', 'four'][n - 2]} to save this page.`,
    hits: () => shown().map((_, i) => box(i)),
    picks: () => shown().map((value, i) => ({ slot: i, label: n === 1 ? 'Favorite' : `Favorite ${i + 1}`, value: value ?? '', options, group: 'favorites', set: v => { if (v) trade(pick, i, v); else pick[i] = null; } })),
    draw(ctx, m) {
      film(ctx, m);
      header(ctx, heading, line);
      shown().forEach((key, i) => {
        const [x, y] = box(i), f = find(key);
        arrive(ctx, m, 0.2 + i * 0.45, () => {
          rect(ctx, '#3a3b40', x, y, 142, 226);
          rect(ctx, '#17181a', x + 4, y + 4, 134, 218);
          bulbs(ctx, x + 6, y + 6, 130, 214, 19);
          if (f) {
            art(ctx, m, f, x + 17, y + 14, 108, 162);
            lines(ctx, f.title, x + 14, y + 188, 10, 114, 2, { align: 'center' });
          } else if (!m.saving) write(ctx, '+ Add a film', x + 71, y + 90, 11, { align: 'center' });
        });
      });
    },
  };
}

// F20: a ticket for each film seen the day it came out.
function dayOnePage(data, out) {
  const list = out.filter(r => r.after === 0).sort((a, b) => (b.film.rating ?? 0) - (a.film.rating ?? 0));
  if (!list.length) return null;
  const waited = out.filter(r => r.after > 0).sort((a, b) => b.after - a.after)[0];
  const slim = list.length > 3, step = slim ? 68 : 136, h = slim ? 60 : 124, pw = slim ? 40 : 83;
  const shown = list.slice(0, list.length > 6 ? 5 : 6), apart = slim ? 0.35 : 0.7;
  // The tickets sit in the middle of the room above the longest wait.
  const used = shown.length * step - (step - h) + (list.length > shown.length ? 32 : 0);
  const top = 100 + Math.max(0, ((waited ? 510 : 600) - 100 - used) / 2);
  return {
    name: 'day-one',
    length: 0.8 + shown.length * apart + 0.5,
    cues: () => series(shown.length, 0.2, apart, 'tear'),
    alt: `Day one: you saw ${plural(list.length, 'film')} the day they came out: ${shown.map(r => r.film.title).join(', ')}`,
    draw(ctx, m) {
      film(ctx, m);
      header(ctx, 'Day one', `You saw ${plural(list.length, 'film')} the day ${list.length === 1 ? 'it' : 'they'} came out.`);
      shown.forEach(({ film: f, seen }, i) => {
        const y = top + i * step, cut = 250, p = m.p(0.2 + i * apart, 0.6);
        if (!p) return;
        ctx.save();
        ctx.beginPath();
        ctx.rect(30, y - 8, 300 * p, h + 16); // printed from the left
        ctx.clip();
        ctx.beginPath();
        ctx.roundRect(30, y, 300, h, 8);
        ctx.clip();
        rect(ctx, '#efe9da', 30, y, 300, h);
        rect(ctx, '#1f4d3a', cut, y, 330 - cut, h); // the stub that tears off holds the rating
        art(ctx, m, f, 30, y, pw, h);
        for (const at of [y, y + h]) dot(ctx, FILM, cut, at, 8);
        for (let at = y + 14; at < y + h - 10; at += 9) dot(ctx, FILM, cut, at, 1.5);
        const x = 30 + pw + 12, width = cut - x - 10, ink = '#17130c', size = slim ? 13 : 17, most = slim ? 1 : 3;
        ctx.font = `800 ${size}px ${DISPLAY}`;
        const n = wrap(t => ctx.measureText(t).width, f.title.toUpperCase(), width, most).length;
        const from = y + (h - n * size * 1.18 - (slim ? 15 : 22)) / 2;
        heading(ctx, f.title, x, from, size, width, most, { color: ink });
        write(ctx, day(seen), x, from + n * size * 1.18 + (slim ? 3 : 8), slim ? 10 : 11, { color: '#1f4d3a', weight: 800, max: width });
        const mid = (cut + 330) / 2;
        if (!f.rating) write(ctx, 'No rating', mid, y + h / 2 - 7, 11, { align: 'center', color: SOFT, max: 66 });
        else if (slim) {
          write(ctx, String(f.rating), mid + 4, y + 18, 20, { family: DISPLAY, weight: 800, align: 'right' });
          star(ctx, GOLD, mid + 8, y + 22, 15);
        } else {
          write(ctx, String(f.rating), mid, y + 24, 46, { family: DISPLAY, weight: 800, align: 'center', max: 66 });
          stars(ctx, mid - 32, y + 88, f.rating, 12, GOLD, '#f1ead833');
        }
        ctx.restore();
      });
      if (list.length > shown.length) write(ctx, `+${list.length - shown.length} more`, 180, top + shown.length * step + 2, 13, { align: 'center' });
      if (waited) faded(ctx, m.p(0.6 + shown.length * apart), () => {
        rect(ctx, '#f1ead840', 30, 514, 300, 1);
        art(ctx, m, waited.film, 30, 526, 47, 70);
        write(ctx, 'Your longest wait', 89, 532, 11, { color: MARK });
        heading(ctx, waited.film.title, 89, 549, 18, 241, 1);
        write(ctx, `${plural(waited.after, 'day')} after it came out.`, 89, 576, 12, { max: 241 });
      });
    },
  };
}

// F19: the year's most popular releases, stamped if seen.
function bingoPage(data) {
  const list = BINGO[data.year];
  if (!list) return null;
  const ids = new Set(data.films.map(f => found.get(f.key)?.tmdbId));
  const seen = list.filter(([id]) => ids.has(id)).length;
  const done = 0.5 + seen * 0.4 + 0.3; // the last stamp has landed
  const url = path => `https://image.tmdb.org/t/p/w185/${path}.jpg`;
  return {
    name: 'bingo',
    length: done + 0.6,
    cues: () => series(seen, 0.55, 0.4, 'stamp'),
    needs: () => list.map(f => url(f[2])),
    alt: `Sweet ${list.length}: you've seen ${seen} of ${list.length} popular ${data.year} films`,
    draw(ctx, m) {
      film(ctx, m);
      header(ctx, `${seen} out of ${list.length}`, seen ? `You watched ${seen} of ${data.year}’s ${list.length} most popular films.` : `You haven’t watched any of ${data.year}’s ${list.length} most popular films yet.`);
      rect(ctx, '#1f4d3a', 30, 100, 300, 30);
      ctx.letterSpacing = '8px';
      disp(ctx, `Sweet ${list.length}`, 184, 104, 20, { align: 'center' });
      ctx.letterSpacing = '0px';
      rect(ctx, '#efe9da', 30, 130, 300, 458);
      let stamp = 0;
      list.forEach(([id, name, path], i) => {
        const x = 35 + (i % 4) * 73, y = 135 + Math.floor(i / 4) * 113, mine = ids.has(id);
        ctx.save();
        const grey = mine ? 0 : m.p(done, 0.6);
        if (grey) { ctx.filter = `grayscale(${grey})`; ctx.globalAlpha = 1 - 0.3 * grey; } // older iPhones skip the grey, the fade still shows it
        picture(ctx, url(path), name, x, y, 69, 108);
        ctx.restore();
        if (mine) arrive(ctx, m, 0.5 + stamp++ * 0.4, () => {
          ctx.translate(x + 34.5, y + 81);
          ctx.rotate(((i % 3 - 1) * 9 - 4) * Math.PI / 180);
          rect(ctx, '#35d17c', -31, -13, 62, 26, 4);
          rect(ctx, '#08130d', -28, -10, 56, 20, 2);
          disp(ctx, 'Seen', 0, -8, 14, { align: 'center', color: HI });
        }, { s: 2.4, cx: x + 34.5, cy: y + 81 });
      });
    },
  };
}

// Everyone in the casts of the year's releases, most films first.
function releaseCast(out) {
  const people = new Map();
  for (const { film: f, d } of out) for (const c of d.cast ?? []) {
    const one = people.get(c.name) ?? { ...c, films: [] };
    if (!one.films.includes(f)) one.films.push(f);
    people.set(c.name, one);
  }
  const mean = p => p.films.reduce((s, f) => s + (f.rating ?? 0), 0) / p.films.length;
  return [...people.values()].sort((a, b) => b.films.length - a.films.length || mean(b) - mean(a));
}

// F22: the actor in most of the year's releases, as a headshot.
function mostSeenPage(data, out) {
  const all = releaseCast(out);
  if (!all.length || all[0].films.length < 2) return null;
  const tied = all.filter(p => p.films.length === all[0].films.length), mine = chosen('actor', []);
  const current = () => order(tied, p => p.films.length, mine, 1)[0];
  const best = p => [...p.films].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  const count = all[0].films.length;
  return {
    name: 'most-seen-actor',
    length: 3,
    cues: () => [[0.35, 'flash'], ...series(Math.min(count, 4), 1.5, 0.3, 'tick')],
    needs: () => [current().photo],
    get alt() { return `Most seen actor: ${current().name}, in ${count} of the ${out.length} ${data.year} releases you watched`; },
    hits() { return boxes(this.picks()); },
    picks: () => {
      const films = best(current()), across = Math.min(count, 4);
      return [
        ...tied.length > 1 ? [{ slot: 0, label: 'Most seen actor (Tied)', value: current().name, person: current().name, box: [92, 350, 176, 34], options: tied.map(p => [p.name, p.name]), set: v => { mine[0] = v; } }] : [],
        ...posterSlots({ name: current().name, films }, 4, 1, k => [180 - (across * 66 - 6) / 2 + k * 66, 486, 60, 90]),
      ];
    },
    draw(ctx, m) {
      const top = current(), films = featured({ name: top.name, films: best(top) }), shown = films.slice(0, 4);
      film(ctx, m);
      header(ctx, 'Most seen actor', `In the ${data.year} releases you watched.`);
      faded(ctx, m.p(0.5), () => {
        ctx.save();
        ctx.translate(180, 242);
        ctx.rotate(-0.035);
        ctx.translate(-180, -242);
        rect(ctx, '#efe9da', 88, 96, 184, 292);
        picture(ctx, top.photo, top.name, 98, 106, 164, 238);
        heading(ctx, top.name, 92, 352, 20, 176, 1, { color: '#17130c', align: 'center' });
        ctx.restore();
      });
      disp(ctx, plural(Math.round(films.length * m.p(1.2, 0.8)), 'film'), 180, 400, 44, { align: 'center', color: HI });
      write(ctx, `out of the ${out.length} you watched`, 180, 456, 13, { align: 'center' });
      shown.forEach((f, i) => {
        const x = 180 - (shown.length * 66 - 6) / 2 + i * 66;
        arrive(ctx, m, 1.5 + i * 0.3, () => art(ctx, m, f, x, 486, 60, 90), { s: 0.5, cx: x + 30, cy: 531 });
      });
      // A camera flash before the photo.
      const flash = m.time < 0.9 ? Math.max(0, 1 - Math.abs(m.time - 0.35) / 0.3) : 0;
      if (flash) faded(ctx, flash * 0.8, () => rect(ctx, '#ffffff', 30, 8, 300, 626));
    },
  };
}

// F21: the least known five star release, hung like an exhibit.
function gemPage(data, out) {
  const known = out.filter(r => r.d.votes);
  const gem = known.filter(r => r.film.rating === 5).sort((a, b) => a.d.votes - b.d.votes)[0];
  if (!gem) return null;
  const most = [...known].sort((a, b) => b.d.votes - a.d.votes)[0];
  const votes = n => n.toLocaleString('en');
  return {
    name: 'hidden-gem',
    length: 3.3,
    cues: () => [[0.2, 'switch'], ...series(14, 2.1, 1.1 / 14, 'tick')], // the lamp, then the count going up
    alt: `Your hidden gem: ${gem.film.title}. ${votes(gem.d.votes)} people on TMDB have rated it.`,
    draw(ctx, m) {
      film(ctx, m);
      const on = m.time < 0.9 ? [0, 1, 0.15, 1, 0.4, 1][Math.max(0, Math.floor((m.time - 0.2) / 0.12))] ?? 1 : 1; // the lamp flickers on
      faded(ctx, on, () => {
        const beam = ctx.createLinearGradient(0, 94, 0, 440);
        beam.addColorStop(0, '#fff6b055');
        beam.addColorStop(1, '#fff6b000');
        ctx.fillStyle = beam;
        ctx.beginPath();
        [[158, 94], [202, 94], [324, 440], [36, 440]].forEach(([x, y]) => ctx.lineTo(x, y));
        ctx.fill();
        rect(ctx, '#fff6b0', 160, 100, 40, 4, 2);
      });
      header(ctx, 'Your hidden gem', 'The least known of your five-star-rated films.');
      rect(ctx, '#3a3b40', 148, 88, 64, 12, 3);
      arrive(ctx, m, 0.9, () => {
        rect(ctx, GOLD, 92, 142, 176, 256);
        rect(ctx, '#efe9da', 98, 148, 164, 244);
        art(ctx, m, gem.film, 104, 154, 152, 232);
      });
      arrive(ctx, m, 1.8, () => {
        const ink = '#17130c';
        rect(ctx, '#efe9da', 40, 414, 280, 144, 3);
        heading(ctx, gem.film.title, 48, 423, 18, 264, 1, { color: ink, align: 'center' });
        stars(ctx, 140, 449, 5, 15, '#1f4d3a');
        rect(ctx, '#17130c33', 110, 472, 140, 1);
        disp(ctx, votes(Math.round(gem.d.votes * m.p(2.1, 1.1))), 180, 477, 40, { align: 'center', color: '#1f4d3a' });
        write(ctx, gem.d.votes === 1 ? 'person on TMDB has rated it' : 'people on TMDB have rated it', 180, 529, 12, { align: 'center', color: ink });
      }, { y: 30 });
      if (most !== gem) lines(ctx, `${most.film.title} has ${votes(most.d.votes)}.`, 30, 576, 11, 300, 1, { color: SOFT, align: 'center' });
    },
  };
}

// F17: the three releases where the person and TMDB users disagreed most.
const disagreements = out => out.filter(r => r.film.rating && r.d.score && r.d.votes >= 10)
  .sort((a, b) => Math.abs(b.film.rating - b.d.score) - Math.abs(a.film.rating - a.d.score)).slice(0, 3);

function takesPage(data, out) {
  const list = disagreements(out);
  if (!list.length) return null;
  return {
    name: 'hot-takes',
    length: 0.8 * list.length + 1.4,
    cues: () => series(list.length, 0.3, 0.8, 'whoosh'),
    alt: `Hot takes. ${list.map(r => `${r.film.title}: you ${r.film.rating}, TMDB users ${r.d.score.toFixed(1)}`).join('. ')}`,
    draw(ctx, m) {
      film(ctx, m);
      header(ctx, 'Hot takes', `Your biggest disagreement${list.length > 1 ? 's' : ''} with TMDB users.`);
      ctx.translate(0, (3 - list.length) * 83);
      list.forEach(({ film: f, d }, i) => {
        const y = 100 + i * 166;
        arrive(ctx, m, i * 0.8, () => {
          if (i) rect(ctx, '#f1ead833', 30, y - 9, 300, 1);
          art(ctx, m, f, 30, y, 100, 150);
          heading(ctx, f.title, 144, y + 4, 19, 186, 1);
          [[44, 'You', f.rating, HI], [98, 'TMDB users', d.score, CREAM]].forEach(([dy, who, value, color], k) => {
            const p = m.p(i * 0.8 + 0.3 + k * 0.4, 0.7);
            write(ctx, who, 144, y + dy, 11, { color: SOFT });
            stars(ctx, 144, y + dy + 19, value * p, 17, color);
            write(ctx, (value * p).toFixed(1), 330, y + dy + 8, 28, { family: DISPLAY, weight: 800, color, align: 'right' });
          });
        }, { y: -14 });
      });
    },
  };
}

// F16: a tier list of the releases, in TierMaker's usual colours.
function tiersPage(data, out) {
  const rows = [5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5].map(value => ({ value, list: out.filter(r => r.film.rating === value).map(r => r.film) })).filter(r => r.list.length);
  const total = rows.reduce((n, r) => n + r.list.length, 0);
  if (total < 2) return null;
  const colours = ['#ff7f7f', '#ffbf7f', '#ffdf7f', '#ffff7f', '#bfff7f', '#7fff7f', '#7fffff', '#7fbfff', '#7f7fff', '#ff7fff'];
  const h = Math.min(80, 484 / rows.length);
  return {
    name: 'tier-list',
    length: 0.8 + rows.length * 0.35 + 1,
    cues: () => rows.flatMap((r, i) => r.list.map((_, j) => [0.3 + i * 0.35 + j * 0.08, 'card'])), // one for each poster
    alt: `Tier list. ${rows.map(r => `${r.value} stars: ${r.list.map(f => f.title).join(', ')}`).join('. ')}`,
    draw(ctx, m) {
      film(ctx, m);
      header(ctx, 'Tier list', `The ${total} films from ${data.year} you watched.`);
      rect(ctx, '#000000', 30, 100, 300, h * rows.length + 2);
      rows.forEach((row, i) => {
        const y = 102 + i * h;
        rect(ctx, colours[i], 32, y, 58, h - 2);
        write(ctx, `${row.value}★`, 61, y + h / 2 - 12, 19, { family: DISPLAY, weight: 800, color: '#111111', align: 'center', max: 54 });
        rect(ctx, '#1a1a17', 92, y, 236, h - 2);
        // Posters as large as the row allows: a full row wraps into two or more lines.
        let across = row.list.length, w;
        for (let deep = 1; ; deep++) {
          across = Math.ceil(row.list.length / deep);
          w = Math.min((h - 4 - deep * 2) / deep / 1.5, (230 - (across - 1) * 2) / across);
          const next = Math.min((h - 4 - (deep + 1) * 2) / (deep + 1) / 1.5, (230 - (Math.ceil(row.list.length / (deep + 1)) - 1) * 2) / Math.ceil(row.list.length / (deep + 1)));
          if (next <= w) break;
        }
        const top = y + (h - 2 - Math.ceil(row.list.length / across) * (w * 1.5 + 2) + 2) / 2;
        row.list.forEach((f, j) => {
          const x = 95 + (j % across) * (w + 2), yy = top + Math.floor(j / across) * (w * 1.5 + 2);
          arrive(ctx, m, 0.3 + i * 0.35 + j * 0.08, () => art(ctx, m, f, x, yy, w, w * 1.5), { s: 0.5, cx: x + w / 2, cy: yy + w * 0.75 });
        });
      });
    },
  };
}

// F15: number one in a lit case, two to four on a strip of film, the rest rolling like end credits.
// The person can reorder and swap.
function topPage(data, out) {
  if (!out.length) return null;
  const films = out.map(r => r.film).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  const size = Math.min(10, films.length);
  const start = films.slice(0, size).map(f => f.key);
  const pick = chosen('top', [...start]);
  const find = key => films.find(f => f.key === key);
  if (pick.length !== size || !pick.every(find)) pick.splice(0, Infinity, ...start); // a lookup failed this time
  const options = films.map(f => [f.key, named(f, data.year), f.rating ?? 0]);
  const framed = Math.min(3, size - 1), listed = size - 1 - framed; // on the strip, in the credits
  const heading = size === 1 ? 'Your number one' : `Your top ${size}`;
  const drop = listed ? (6 - listed) * 8.75 : framed ? 55 : 125; // a short list sits mid-page
  const left = i => 180 - (framed * 98 - 24) / 2 + i * 98;
  // Counted down: the credits from the bottom, then the strip, then number one.
  const credit = i => (listed - 1 - i) * 0.18, onStrip = i => 1.2 + (framed - 1 - i) * 0.3;
  const keyline = (ctx, x, y, w, h) => {
    ctx.strokeStyle = '#ffffff33';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  };
  const shadowed = (ctx, y, blur, draw) => {
    ctx.save();
    ctx.shadowColor = '#000';
    ctx.shadowOffsetY = y * SCALE * 0.9;
    ctx.shadowBlur = blur * SCALE * 0.9;
    draw();
    ctx.restore();
  };
  const lime = (ctx, text, x, y, size) => write(ctx, text, x, y, size, { family: "'Limelight', serif", weight: 400, color: GOLD, align: 'center' });
  return {
    name: 'top-10',
    label: size === 1 ? 'Number one' : `Top ${size}`,
    length: 3.2,
    cues: () => [
      ...Array.from({ length: listed }, (_, i) => [credit(i), 'tick', listed - 1 - i]),
      ...Array.from({ length: framed }, (_, i) => [onStrip(i), 'glow', framed - 1 - i]),
      [2.4, 'chime']],
    get alt() { return `${heading}: ${pick.map((k, i) => `${i + 1}, ${find(k)?.title}`).join('. ')}`; },
    hits: () => pick.map((_, i) => i === 0 ? [101, 94 + drop, 158, 247] : i <= framed ? [left(i - 1), 363 + drop, 74, 111] : [30, 497 + drop + (i - 1 - framed) * 17.5, 300, 17.5]),
    picks: () => pick.map((value, i) => ({ slot: i, label: `Number ${i + 1}`, value, options, group: 'top', set: v => trade(pick, i, v) })),
    draw(ctx, m) {
      film(ctx, m);
      ctx.letterSpacing = '1px';
      titled(ctx, heading, 180, 20, size === 1 ? 34 : 42, { align: 'center' });
      ctx.letterSpacing = '0px';
      write(ctx, size === 1 ? `The one film released in ${data.year} you watched.` : `Your favorite films released in ${data.year}.`, 180, 70, 11, { color: SOFT, align: 'center' });
      ctx.translate(0, drop);

      // Number one's case, waiting unlit.
      shadowed(ctx, 18, 34, () => rect(ctx, '#17140d', 101, 94, 158, 223, 4));
      ctx.strokeStyle = '#d9b65a88';
      ctx.lineWidth = 1;
      ctx.strokeRect(101.5, 94.5, 157, 222);
      bulbs(ctx, 107, 100, 146, 211, 18.5, m.p(2.5, 0.7));
      arrive(ctx, m, 2.4, () => {
        art(ctx, m, find(pick[0]), 115, 108, 130, 195);
        keyline(ctx, 115, 108, 130, 195);
      }, { s: 1.2, cx: 180, cy: 205 });
      rect(ctx, '#17140d', 160, 311, 40, 30, 3);
      ctx.strokeStyle = '#d9b65a88';
      ctx.strokeRect(160.5, 311.5, 39, 29);
      lime(ctx, '1', 180, 313, 22);

      if (!framed) return; // one film: no strip, no credits
      ctx.save(); // the strip's shadow stays off the reel's holes on either side
      ctx.beginPath();
      ctx.rect(0, 320, 360, 200);
      ctx.clip();
      shadowed(ctx, 10, 22, () => rect(ctx, '#17140f', 0, 348, 360, 138));
      ctx.restore();
      for (let x = 22; x < 336; x += 16) for (const y of [353, 475]) rect(ctx, FILM, x, y, 8, 6);
      pick.slice(1, framed + 1).forEach((key, i) => {
        const x = left(i);
        arrive(ctx, m, onStrip(i), () => {
          shadowed(ctx, 8, 14, () => rect(ctx, '#222', x, 363, 74, 111));
          art(ctx, m, find(key), x, 363, 74, 111);
          keyline(ctx, x, 363, 74, 111);
          lime(ctx, String(i + 2), x + 83, 457, 14);
        }, { y: 14 });
      });

      pick.slice(framed + 1).forEach((key, i) => {
        const y = 497 + i * 17.5, rank = String(i + framed + 2), name = find(key).title.toUpperCase();
        arrive(ctx, m, credit(i), () => {
          let size = 14;
          const measure = () => { ctx.font = `800 ${size}px ${DISPLAY}`; return ctx.measureText(name).width; };
          ctx.letterSpacing = '1.6px';
          if (measure() > 270) ctx.letterSpacing = '0.4px'; // a long title gives up its spacing before its size
          while (size > 8 && measure() > 270) size -= 0.5;
          const wide = Math.min(270, measure()), line = y + 15.4; // the line both of them stand on
          ctx.font = "400 10px 'Limelight', serif";
          const numbered = ctx.measureText(rank).width + 9;
          const x = 180 - (numbered + wide) / 2;
          write(ctx, rank, x, line - 10.3, 10, { family: "'Limelight', serif", weight: 400, color: GOLD });
          write(ctx, name, x + numbered, line - size * 1.03, size, { family: DISPLAY, weight: 800, max: 270 });
          ctx.letterSpacing = '0px';
        }, { y: 8 });
      });
    },
  };
}

// F18: the person's own winners. Actor of the year covers all their releases; the others go to one film each.
function awardsPage(data, out) {
  if (out.length < 2) return null;
  const pick = chosen('awards', {});
  const byTitle = [...out].sort((a, b) => byName(a.film.title, b.film.title));
  const filmOptions = byTitle.map(r => ({ id: r.film.key, text: named(r.film, data.year), name: r.film.title, film: r.film }));
  const byPerson = (a, b) => a.name.localeCompare(b.name);
  const directors = byTitle.flatMap(r => (r.d.directors ?? []).map(p => ({ id: `${p.name}|${r.film.key}`, text: `${p.name}, ${named(r.film, data.year)}`, name: p.name, photo: p.photo, sub: r.film.title }))).sort(byPerson);
  const roles = byTitle.flatMap(r => (r.d.cast ?? []).map(p => ({ id: `${p.name}|${r.film.key}`, text: `${p.name}, ${named(r.film, data.year)}`, name: p.name, photo: p.photo, sub: r.film.title }))).sort(byPerson);
  const actors = releaseCast(out).sort((a, b) => a.name.localeCompare(b.name)).map(p => ({ id: p.name, text: p.name, name: p.name, photo: p.photo, tmdb: p.id, seen: p.films.map(f => f.title) }));
  const slots = [['film', 'Best film', filmOptions], ['director', 'Best director', directors], ['performance', 'Best performance', roles],
    ['screenplay', 'Best screenplay', filmOptions], ['camera', 'Best cinematography', filmOptions], ['actor', 'Actor of the year', actors]];
  const won = key => slots.find(s => s[0] === key)[2].find(o => o.id === pick[key]);
  const box = i => i === 5 ? [40, 494, 280, 108] : [i < 3 ? 36 + i * 99 : 85 + (i - 3) * 100, i < 3 ? 132 : 322, 90, 170]; // room for a name and a film's name on two lines each
  let listed = null; // the actor's films this year
  return {
    name: 'awards',
    length: 3.4,
    cues: () => [[0.75, 'drum'], [2.85, 'applause']], // the last drum hit lands as the actor arrives
    blank: () => !Object.values(pick).some(Boolean), // nothing picked: no motion, no sound
    get alt() { return `Your ${data.year} awards. ${slots.map(([key, label]) => won(key) ? `${label}: ${won(key).name}` : '').filter(Boolean).join('. ') || 'Nothing picked yet'}`; },
    missing: () => slots.some(([key]) => won(key)) ? null : 'Pick at least one award to save this page.',
    hits: () => slots.map((_, i) => box(i)),
    picks: () => slots.map(([key, label, options], i) => ({ slot: i, label, value: pick[key] ?? '', options: [['', 'Pick a winner'], ...options.map(o => [o.id, o.text, key === 'film' ? o.film.rating ?? 0 : undefined])], set: v => { pick[key] = v; } })),
    needs: () => slots.map(([key]) => won(key)?.photo),
    winners: art => slots.slice(0, 5).flatMap(([key, label]) => {
      const w = won(key);
      return w ? [[label, w.name, w.sub ?? '', w.film ? art.get(w.film.key) : faces.get(w.photo)]] : [];
    }),
    async prepare() {
      const actor = won('actor');
      listed = actor?.tmdb ? await actorFilms(actor.tmdb) : null;
    },
    draw(ctx, m) {
      film(ctx, m);
      const glow = ctx.createRadialGradient(180, 90, 0, 180, 90, 140);
      glow.addColorStop(0, '#6b121a');
      glow.addColorStop(1, '#6b121a00');
      ctx.fillStyle = glow;
      ctx.fillRect(30, 8, 300, 250);
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 1;
      ctx.strokeRect(26, 8, 308, 622);
      arrive(ctx, m, 0.1, () => { // our own trophy: a star on a stepped base
        star(ctx, GOLD, 156, 14, 48);
        for (const [x, y, w, h] of [[177, 58, 6, 12], [169, 70, 22, 5], [164, 76, 32, 7]]) rect(ctx, GOLD, x, y, w, h);
      }, { y: -14 });
      titled(ctx, `Your ${data.year} awards`, 180, 90, 27, { align: 'center', color: GOLD });
      slots.slice(0, 5).forEach(([key, label], i) => {
        const [x, y] = box(i), winner = won(key);
        arrive(ctx, m, 0.6 + i * 0.4, () => {
          rect(ctx, GOLD, x + 9, y, 72, 106);
          rect(ctx, FILM, x + 10, y + 1, 70, 104);
          if (winner?.film) art(ctx, m, winner.film, x + 13, y + 3, 64, 100);
          else if (winner) picture(ctx, winner.photo, winner.name, x + 13, y + 3, 64, 100);
          else if (!m.saving) write(ctx, '+', x + 45, y + 36, 26, { color: GOLD, align: 'center' });
          write(ctx, label.toUpperCase(), x + 45, y + 113, 9, { color: GOLD, align: 'center', max: 98 });
          if (!winner) { if (!m.saving) write(ctx, 'Add a winner', x + 45, y + 130, 10, { color: SOFT, align: 'center', max: 88 }); return; }
          const n = heading(ctx, winner.name, x, y + 128, 13, 90, 2, { align: 'center' });
          if (winner.sub) lines(ctx, winner.sub, x - 3, y + 131 + n * 15, 9, 96, 2, { color: SOFT, align: 'center' });
        });
      });
      const actor = won('actor');
      arrive(ctx, m, 2.8, () => {
        rect(ctx, GOLD, 40, 494, 280, 108);
        rect(ctx, '#1c1609', 42, 496, 276, 104);
        if (actor) picture(ctx, actor.photo, actor.name, 50, 502, 64, 96);
        else if (!m.saving) write(ctx, '+', 82, 532, 26, { color: GOLD, align: 'center' });
        write(ctx, 'ACTOR OF THE YEAR', 128, 512, 10, { color: GOLD });
        if (!actor) { if (!m.saving) write(ctx, 'Add a winner', 128, 538, 13, { color: SOFT }); return; }
        heading(ctx, actor.name, 128, 530, 22, 186, 1);
        lines(ctx, (listed?.length ? listed : actor.seen).join(', '), 128, 563, 10, 184, 2, { color: SOFT });
      }, { y: 30 });
    },
  };
}

// The first page: the countdown before a film starts, then the title.
function startPage() {
  return {
    name: 'start',
    length: 3.9,
    cues: () => [[0, 'beep'], [1, 'beep'], [2, 'beep'], [3.2, 'chime']],
    alt: `Filmrolld ${YEAR} Rewind`,
    draw(ctx, m) {
      film(ctx, m, false);
      faded(ctx, 1 - m.p(3, 0.4), () => {
        rect(ctx, '#f1ead859', 10, 320, 340, 1);
        rect(ctx, '#f1ead859', 180, 150, 1, 340);
        ctx.strokeStyle = CREAM;
        ctx.lineWidth = 3;
        for (const r of [128, 104]) { ctx.beginPath(); ctx.arc(180, 320, r, 0, Math.PI * 2); ctx.stroke(); }
        if (m.time >= 3) return;
        const turn = (m.time % 1) * Math.PI * 2;
        ctx.strokeStyle = HI;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(180, 320);
        ctx.lineTo(180 + 128 * Math.sin(turn), 320 - 128 * Math.cos(turn));
        ctx.stroke();
        // Centred on the digit as inked: the font's own box sits it low and off to one side.
        const digit = String(3 - Math.floor(m.time));
        ctx.font = `800 120px ${DISPLAY}`;
        ctx.textAlign = 'center';
        const ink = ctx.measureText(digit);
        disp(ctx, digit, 180 + (ink.actualBoundingBoxLeft - ink.actualBoundingBoxRight) / 2,
          320 + (ink.actualBoundingBoxAscent - ink.actualBoundingBoxDescent) / 2 - 120 * 1.03, 120, { align: 'center' });
      });
      const shown = m.p(3.2, 0.7);
      faded(ctx, shown, () => {
        const y = 14 * (1 - shown);
        logo(ctx, 180, 190 + y, 46);
        titled(ctx, String(YEAR), 180, 260 + y, 96, { align: 'center' });
        titled(ctx, 'Rewind', 180, 356 + y, 96, { align: 'center' });
        write(ctx, m.username ? `Your year in film, @${m.username}.` : 'Your year in film.', 180, 478 + y, 14, { align: 'center', color: SOFT });
      });
    },
  };
}

// The last page: a ticket to post, with the four favorites, or four five-star films picked at random.
function ticketPage(data) {
  const favorites = chosen('favorites', [null, null, null, null]);
  // Shuffled once, so the ticket stays the same while it is on screen and when saved.
  const spare = data.films.map(f => [f, Math.random()])
    .sort(([a, x], [b, y]) => ((b.rating === 5) - (a.rating === 5)) || (a.rating === 5 ? x - y : (b.rating ?? 0) - (a.rating ?? 0)))
    .slice(0, 4).map(([f]) => f);
  const own = chosen('ticket', [null, null, null, null]); // filled in once the person changes one
  const find = key => data.films.find(f => f.key === key);
  const four = () => {
    for (const keys of [own, favorites]) {
      const picked = keys.slice(0, Math.min(4, data.films.length)).map(find);
      if (picked.every(Boolean)) return picked;
    }
    return spare;
  };
  const options = [...data.films].sort((a, b) => byName(a.title, b.title)).map(f => [f.key, named(f), f.rating ?? 0]);
  const stats = [[data.films.length, 'film'], [data.watches.length, 'watch'], [data.days, 'day']]
    .map(([n, word]) => [n, n === 1 ? word : word === 'watch' ? 'watches' : `${word}s`]);
  const at = i => 180 - (four().length * 62 - 4) / 2 + i * 62; // the posters stay centred
  return {
    name: 'ticket',
    length: 1.8,
    cues: () => [[0.3, 'tear'], [1.6, 'stamp']],
    hits: () => four().map((_, i) => [at(i), 206, 58, 87]),
    picks: () => four().map((f, i) => ({ slot: i, label: `Film ${i + 1}`, value: f.key, options, group: 'ticket', set: v => {
      const keys = four().map(x => x.key), other = keys.indexOf(v); // already on the ticket, so the two trade places
      if (other >= 0) keys[other] = keys[i];
      keys[i] = v;
      own.splice(0, keys.length, ...keys);
    } })),
    get alt() { return `Thanks for watching! Your ${YEAR} ticket: ${stats.map(([n, t]) => `${n} ${t}`).join(', ')}, with ${four().map(f => f.title).join(', ')}`; },
    draw(ctx, m) {
      film(ctx, m, false);
      const ink = '#17130c';
      ctx.translate(0, -470 * (1 - m.p(0.3, 1.4)));
      rect(ctx, '#efe9da', 40, 44, 280, 520, 4);
      logo(ctx, 180, 66, 34, ink, '#1f7a4a');
      titled(ctx, `${YEAR} Rewind`, 180, 116, 44, { align: 'center', color: ink, max: 260 });
      write(ctx, m.username ? `Admit one: @${m.username}` : 'Admit one', 180, 174, 12, { align: 'center', color: ink, max: 260 });
      four().forEach((f, i) => art(ctx, m, f, at(i), 206, 58, 87));
      stats.forEach(([n, t], i) => {
        disp(ctx, String(n), 87 + i * 93, 320, 30, { align: 'center', color: ink });
        write(ctx, t, 87 + i * 93, 354, 10, { align: 'center', color: ink });
      });
      for (let x = 30; x < 330; x += 12) rect(ctx, FILM, x, 410, 8, 3);
      for (const x of [40, 320]) dot(ctx, FILM, x, 411, 11);
      write(ctx, 'Thanks for watching!', 180, 430, 18, { align: 'center', color: ink, max: 250 });
      for (let x = 70; x < 290; x += 11) { rect(ctx, ink, x, 470, 2, 44); rect(ctx, ink, x + 5, 470, 4, 44); }
      write(ctx, 'filmrolld.pages.dev', 180, 530, 12, { align: 'center', color: ink, weight: 800 });
    },
  };
}

// F23: the six share images. Not a page of the reel: the viewer shows them on their own screen, side by side.
function sharePage(data, details, out, awards, top, { numbers, directors, actors }) {
  let art = new Map(), at = 0, size = 'story';
  const five = chosen('year', [...data.films].sort(byRating).slice(0, 5).map(f => f.key));
  const films = [...data.films].sort((a, b) => byName(a.title, b.title)).map(f => [f.key, named(f), f.rating ?? 0]);
  // What can be changed on each image. The top four is the top of the Top 10, the awards are the awards page's,
  // and tied people, runs and days are the same choices as on their own pages.
  const people = () => [...actors?.shared() ?? [], ...directors?.shared() ?? []];
  // Favorite faces: up to three of each, from anyone in a film watched this year. Starts with the most watched.
  const roles = [['cast', 'Favorite actor'], ['directors', 'Favorite director']].map(([role, title]) => {
    const everyone = rankPeople(data.films, details, role).everyone;
    const names = chosen(`faves ${role}`, [0, 1, 2].map(i => everyone[i]?.name ?? ''));
    return { role, title, everyone, names, shown: () => names.map(name => everyone.find(p => p.name === name)).filter(Boolean) };
  });
  const faves = () => Object.fromEntries(roles.map(r => [r.role, r.shown().map(p => ({ ...p, films: featured(p) }))]));
  const facePicks = () => [
    ...roles.flatMap(({ title, everyone, names }) => {
      const options = [...everyone].sort((a, b) => a.name.localeCompare(b.name)).map(p => [p.name, `${p.name} (${plural(p.films.length, 'film')})`]);
      return names.slice(0, Math.min(3, everyone.length)).map((value, i) => ({
        label: `${title} ${i + 1}`, value, person: value, group: title, optional: i > 0, set: v => { if (v) trade(names, i, v); else names[i] = ''; }, // trade() would swap one empty slot with another
        options: i ? [['', 'Nobody'], ...options] : options,
      }));
    }),
    ...roles.flatMap(r => r.shown().flatMap((person, i) => posterSlots(person, i ? 1 : 3, 0, () => null))),
  ];
  const editable = {
    year: () => [...five.map((value, i) => ({ label: i ? `Film ${i + 1}` : 'Film 1, with the poster', value, options: films, group: 'year', set: v => trade(five, i, v) })), ...people()],
    people: facePicks,
    months: () => numbers.shared(),
    'top-four': () => top?.picks().slice(0, 4) ?? [],
    awards: () => awards?.picks().slice(0, 5) ?? [],
  };
  const { cards, photos } = shareCards({
    data, details, out, takes: disagreements(out), faves,
    yearKeys: () => five,
    topKeys: () => picks.get('top'),
    picked: role => picks.get(role),
    won: () => awards?.winners(art) ?? [],
    poster: film => art.get(film.key), face: url => faces.get(url),
  });
  const list = cards.filter(card => card.id !== 'awards' || awards);
  if (!list.length) return null;
  const onAwards = () => list[at].id === 'awards';
  return {
    name: 'share',
    length: 0,
    cards: list.map(card => card.label),
    card: () => at,
    size: () => size,
    set(card, shape) { at = card; size = shape; },
    get alt() { return `Share image: ${list[at].label}, ${size}`; },
    missing: () => onAwards() && !awards.winners(art).length ? 'Pick at least one award to save this image.' : null,
    picks: () => (editable[list[at].id]?.() ?? []).map((one, slot) => ({ ...one, slot })),
    needs: () => [...photos, ...Object.values(faves()).flat().map(p => p.photo), ...[actors, directors, awards].flatMap(page => page?.needs() ?? [])],
    fileName: () => `${list[at].id}-${size}`,
    // The image as saved, at its own height.
    shot(m, i = at, scale = SCALE) {
      const shot = el('canvas', { width: 360 * scale, height: SIZES[size] * scale }), ctx = shot.getContext('2d');
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.textBaseline = 'alphabetic';
      art = m.art;
      list[i].draw(ctx, size, m.username);
      return shot;
    },
    draw(ctx) { rect(ctx, '#000000', 0, 0, 360, 640); }, // never on screen
  };
}

// For the page menu.
const NAMES = {
  start: 'Start', ticket: 'Your ticket',
  wall: 'Film wall', numbers: 'Your numbers', time: 'Time watched', directors: 'Directors', actors: 'Actors',
  review: 'Longest review', 'five-stars': 'Five stars', ratings: 'Your ratings', monthly: 'A film a month', favorites: 'Favorites',
  'now-showing': 'Now showing', 'day-one': 'Day one', bingo: 'Sweet 16', 'most-seen-actor': 'Most seen actor', 'hidden-gem': 'Hidden gem',
  'hot-takes': 'Hot takes', 'tier-list': 'Tier list', 'top-10': 'Top 10', awards: 'Awards', share: 'Save images',
};

function buildPages(data, details, out = releases(data.films, details, data.year)) {
  const awards = awardsPage(data, out), top = topPage(data, out), numbers = numbersPage(data);
  const directors = peoplePage(data, details, 'directors', { heading: 'Directors', noun: 'directors', who: 'by' });
  const actors = peoplePage(data, details, 'cast', { heading: 'Actors', noun: 'actors', who: 'with' });
  return [
  startPage(),
  wallPage(data),
  monthlyPage(data),
  numbers,
  timePage(data, details),
  actors,
  directors,
  ratingsPage(data),
  fivePage(data),
  reviewPage(data),
  favoritesPage(data),
  openerPage(data, details),
  // The releases part, in the owner's order.
  dayOnePage(data, out),
  bingoPage(data),
  mostSeenPage(data, out),
  gemPage(data, out),
  takesPage(data, out),
  tiersPage(data, out),
  top,
  awards,
  ticketPage(data),
  sharePage(data, details, out, awards, top, { numbers, directors, actors }),
].filter(Boolean);
}

// ---------- the card and the viewer ----------

let state = null;
let pages = [], at = 0, posters = new Map(), opened = 0, month = 0, frame = 0;
let saveScreen, gallery, stage, replay, share, card, dialog, canvas, status, back, next, save, count, change, picker, strip, position, note = '';

const icon = path => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;

function build() {
  document.head.append(el('style', { textContent: `
    #rewind-card { display: flex; gap: 12px; align-items: center; margin: 4px 12px 8px; padding: 12px; width: calc(100% - 24px); text-align: left; border: 2px solid var(--accent); border-radius: 10px; }
    #rewind-card b { display: block; font-weight: 800; font-size: 1.1rem; }
    #rewind-card mark { background: none; color: var(--accent); }
    #rewind-card small { display: block; color: var(--text); font-size: .875rem; }
    #rewind-view { width: 100%; max-width: 30rem; height: 100%; height: 100dvh; max-height: 100%; max-height: 100dvh; margin: auto; padding: 8px 4px; border: 0; background: var(--gap); color: var(--text); }
    #rewind-view[open] { display: flex; flex-direction: column; gap: 4px; }
    /* The canvas sits out of the layout, so its 1080 x 1920 size can never push the buttons off a phone. */
    #rewind-view .stage { flex: 1; min-height: 0; position: relative; }
    #rewind-taps { position: absolute; inset: 0; display: grid; grid-template: auto 1fr / 1fr 2fr; touch-action: none; user-select: none; background: #000e; color: #f1ead8; text-align: center; line-height: 1.4; }
    #rewind-taps[hidden] { display: none; }
    #rewind-taps div { grid-column: 1 / -1; margin: 0; padding: 100px 8px 6%; display: flex; flex-direction: column; gap: 6px; font-size: 1.05rem; }
    #rewind-taps div b { font-size: 3.5rem; line-height: 1; color: #35d17c; }
    #rewind-taps strong { font-size: 1.6rem; }
    /* Sits under the ⋮ button: the 44px arrow box lines up with it, placed the same way as .head. */
    #rewind-taps small { position: absolute; top: 60px; right: calc((100% - var(--wide)) / 2 + var(--wide) * .06); max-width: 13rem; font-size: .95rem; text-align: right; text-wrap: balance; }
    #rewind-taps small::before { content: '↑'; display: block; width: 44px; margin-left: auto; text-align: center; font-size: 2.5rem; line-height: 1; color: #35d17c; }
    #rewind-taps span { display: flex; flex-direction: column; justify-content: center; gap: 8px; padding: 8px 12px; font-size: .95rem; border-top: 2px dashed #f1ead866; background: #35d17c14; }
    #rewind-taps span b { font-size: 3rem; line-height: 1; }
    #rewind-taps span + span { border-left: 2px dashed #f1ead866; background: #f1ead812; }
    #rewind-view canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; }
    html:has(#rewind-view[open]) { overflow: hidden; }
    #rewind-view .strip { display: flex; gap: 2px; height: 3px; flex: none; margin: 0 4px; }
    #rewind-view .strip i { flex: 1; border-radius: 2px; background: var(--line); }
    #rewind-view .strip i.on { background: var(--text); }
    #rewind-menu { position: fixed; inset: auto; margin: 0; padding: 4px; min-width: 15rem; background: var(--hover); color: var(--text); border: 1px solid var(--edge); border-radius: 12px; box-shadow: 0 16px 32px #000c; }
    #rewind-menu button { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 48px; padding: 0 12px; background: none; border: 0; font-weight: 600; text-align: left; }
    #rewind-menu button[hidden] { display: none; }
    #rewind-menu span { flex: 1; }
    #rewind-menu b { color: var(--muted); font-size: .875rem; }
    #rewind-menu [aria-pressed=true] b { color: #35d17c; }
    #rewind-view .head { display: flex; align-items: center; gap: 2px; }
    #rewind-view .head span { margin-left: 6px; }
    @media (max-width: 420px) { #rewind-view .head span:nth-of-type(1) { font-size: 0; margin-left: 0; } } /* the strip on top shows it; the page name needs the room */
    #rewind-view .head select { field-sizing: content; flex: 0 1 auto; min-width: 0; padding: 0 4px; background: none; border-color: transparent; font-weight: 800; font-size: 1.05rem; }
    #rewind-view .head select:hover:not(:disabled) { border-color: var(--edge); }
    #rewind-view .head span { margin-right: auto; color: var(--muted); font-size: .875rem; font-variant-numeric: tabular-nums; white-space: nowrap; }
    #rewind-view .icon { display: grid; place-items: center; flex: none; width: 48px; min-height: 48px; padding: 0; }
    #rewind-view .icon.close { width: 44px; min-height: 44px; background: none; border-color: transparent; }
    /* Controls: a round button with its name over it, and one white pill for the main thing. */
    #rewind-view .move { display: flex; align-items: flex-end; justify-content: center; gap: 8px; padding: 0 4px; }
    #rewind-view .move button { flex: none; }
    #rewind-view .move .round { display: flex; flex-direction: column; align-items: center; gap: 2px; min-width: 52px; padding: 0; background: none; border: 0; font-size: .75rem; }
    #rewind-view .move .round svg { box-sizing: content-box; width: 22px; height: 22px; padding: 13px; border-radius: 50%; background: var(--control); }
    #rewind-view .move .save { flex: 1; min-width: 0; min-height: 52px; padding: 0 .5rem; border-radius: 999px; font-weight: 800; white-space: nowrap; }
    #rewind-view .move .save { background: #fff; border-color: #fff; color: #000; }
    /* Edit is the one green button, so anything that can be changed shows at a glance. */
    #rewind-view .move .change { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 52px; padding: 0 16px; border-radius: 999px; background: var(--accent); border-color: var(--accent); color: var(--on-accent); font-weight: 800; }
    #rewind-view .move .change svg { width: 1.15em; height: 1.15em; }
    #rewind-view .move [hidden], #rewind-view .stage[hidden] { display: none; }
    /* The images to keep: the app's own page rather than the reel, going sideways. */
    #rewind-view.saving { background: var(--panel); }
    #rewind-view.saving .strip, #rewind-view.saving .head select, #rewind-view.saving .head span { display: none; }
    #rewind-view .head strong { display: none; flex: 1; text-align: center; font: 400 1.5rem/1.2 'Limelight', serif; } /* as on the rest of the site */
    #rewind-view .head strong b { font-weight: 400; color: var(--accent); }
    #rewind-view.saving .head strong { display: block; }
    .save-screen { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 10px; }
    .save-screen[hidden] { display: none; }
    .save-screen h2 { margin: 0; padding: 0 12px; text-align: center; font-size: 1.05rem; }
    .save-screen h2 mark { background: none; color: var(--accent); }
    .save-screen .wrap { position: relative; flex: 1; min-height: 0; display: flex; }
    .save-screen .gallery { flex: 1; min-width: 0; display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory; padding: 2px 11% 0; scrollbar-width: none; }
    .save-screen figure { flex: 0 0 100%; min-height: 0; margin: 0; display: flex; flex-direction: column; gap: 6px; scroll-snap-align: center; }
    .save-screen figure div { position: relative; flex: 1; min-height: 0; }
    /* The image itself, whole, with no tile around it. */
    #rewind-view .save-screen canvas { inset: 0; margin: auto; width: auto; height: auto; max-width: 100%; max-height: 100%; border-radius: 10px; box-shadow: 0 0 0 1px var(--line), 0 10px 24px #000c; }
    .save-screen figcaption { color: var(--muted); text-align: center; font-weight: 700; font-size: .875rem; }
    .save-screen .wrap > button { position: absolute; top: calc(50% - 34px); background: var(--hover); border-radius: 50%; }
    .save-screen .wrap > .before { left: 0; }
    .save-screen .wrap > .after { right: 0; }
    #rewind-view .save-screen .wrap > button:disabled { visibility: hidden; } /* nothing further that way */
    @media (pointer: coarse) { .save-screen .wrap > button { opacity: 0; pointer-events: none; } } /* swiped there */
    .save-screen .tiles { margin: 0; padding: 0 4px; }
    #rewind-view .save-screen .tiles span { flex-direction: row; justify-content: center; align-items: center; gap: 8px; min-height: 44px; padding: 6px 4px; }
    .save-screen .tiles i { width: auto; height: 20px; margin: 0; }
    .save-screen .tiles b { margin: 0; }
    #rewind-view button:disabled { opacity: .4; cursor: default; }
    /* The reel fills the screen, and the controls lie on the bands Instagram would cover (D-36): 5.5% of the height
       is empty at each end of a page, so the page only gives way by what the controls need beyond that. */
    #rewind-view:not(.saving) { --over: max(0px, 62px - 5.5dvh); --under: max(0px, 88px - 5.5dvh); --wide: min(100%, (100dvh - var(--over) - var(--under)) * 9 / 16); max-width: max(30rem, 58dvh); padding: 0; }
    #rewind-view:not(.saving) .stage { position: absolute; inset: 0; }
    #rewind-view:not(.saving) canvas { top: var(--over); height: calc(100% - var(--over) - var(--under)); }
    #rewind-view:not(.saving) :is(.strip, .head, .move) { position: absolute; z-index: 1; left: 0; right: 0; width: var(--wide); margin: 0 auto; box-sizing: border-box; }
    #rewind-view:not(.saving) .strip { top: 6px; padding: 0 8px; }
    #rewind-view:not(.saving) .head { top: 12px; padding: 0 calc(var(--wide) * .06); } /* between the sprocket holes */
    #rewind-view:not(.saving) .move { bottom: 8px; padding: 0 calc(var(--wide) * .06); }
    #rewind-view:not(.saving) p { bottom: 90px; }
    #rewind-view:not(.saving) #rewind-taps { padding: 56px 0 84px; }
    #rewind-view .head select:disabled { opacity: 1; }
    #rewind-picker[open] { display: flex; flex-direction: column; gap: 8px; }
    #rewind-picker.searching { height: 85vh; }
    #rewind-picker h2 { margin: 0; outline: 0; }
    #rewind-picker input { flex: none; min-height: 44px; font-size: 1rem; }
    #rewind-picker .results { flex: 1; min-height: 0; overflow-y: auto; }
    #rewind-picker button { flex: none; min-height: 44px; }
    #rewind-picker .how { margin: 0; padding: 0; position: static; background: none; text-align: left; color: var(--muted); font-size: .875rem; }
    #rewind-picker .slot, #rewind-picker .option { display: flex; align-items: center; gap: 12px; width: 100%; margin: 0 0 8px; padding: 10px 14px; text-align: left; background: var(--hover); border: 1px solid var(--edge); border-radius: 12px; overflow-wrap: anywhere; }
    #rewind-picker .slot span { flex: 1; min-width: 0; }
    #rewind-picker .slot small { display: block; color: var(--accent); font-size: .75rem; font-weight: 800; letter-spacing: .05em; text-transform: uppercase; }
    #rewind-picker .slot b { display: block; font-size: 1rem; }
    #rewind-picker .slot i { flex: none; color: var(--muted); font-style: normal; font-size: .875rem; font-weight: 600; }
    #rewind-picker .slot.empty { border-style: dashed; }
    #rewind-picker .owned { margin-bottom: 18px; }
    #rewind-picker .owned h3 { margin: 0 0 8px; font-size: 1rem; }
    #rewind-picker .under { margin-left: 8px; padding-left: 12px; border-left: 2px solid var(--accent); }
    #rewind-picker .under .slot { padding-block: 7px; background: none; }
    #rewind-picker .under .slot small { color: var(--muted); }
    #rewind-picker .slot.empty b { color: var(--muted); font-weight: 600; }
    #rewind-picker .results h3:not(:first-child) { margin-top: 16px; }
    #rewind-picker .option[data-rank] { border-color: var(--accent); }
    #rewind-picker .option[data-rank]::before { content: attr(data-rank); flex: none; width: 1.6em; border-radius: 50%; background: var(--accent); color: #000; font-weight: 800; line-height: 1.6em; text-align: center; }
    #rewind-picker .option[aria-current] { border-color: var(--accent); font-weight: 800; }
    #rewind-picker .option[aria-current]::after { content: '✓'; margin-left: auto; color: var(--accent); }
    #rewind-view.loading .move, #rewind-view.loading .strip { visibility: hidden; }
    #rewind-view.loading p { opacity: 0; } /* the page itself says it; this is for screen readers */
    /* Messages lie over the frame, so they never make it smaller. */
    #rewind-view p { position: absolute; left: 8px; right: 8px; bottom: 2px; margin: 0; padding: 4px 8px; border-radius: 6px; background: var(--panel); text-align: center; font-size: .8rem; }
    #rewind-view p:empty, #rewind-view p.unseen { clip-path: inset(50%); }
    #rewind-view .save svg { width: 1.3em; height: 1.3em; vertical-align: -5px; margin-right: 6px; }
  ` }));
  card = el('button', { type: 'button', id: 'rewind-card' });
  document.querySelector('#results .look .bar').after(card);

  canvas = el('canvas', { width: 360 * SCALE, height: 640 * SCALE });
  canvas.setAttribute('role', 'img');
  canvas.style.touchAction = 'none';
  drag(canvas);
  count = el('select');
  count.setAttribute('aria-label', 'Go to page');
  count.onchange = () => { go(Number(count.value)); count.value = at; }; // stays put while the reel is moving
  status = el('p');
  status.setAttribute('role', 'status');
  // Up and down, the way the reel moves.
  const button = (label, path, className) => {
    const node = el('button', { type: 'button', className: `icon ${className}`, innerHTML: icon(path), title: label });
    node.setAttribute('aria-label', label);
    return node;
  };
  const close = button('Close', 'M19 12H5M11 6l-6 6 6 6', 'close'); // a back arrow, top left
  close.autofocus = true; // not the page menu, which would take the arrow keys
  // The switches, behind a three-dot button: each with its icon, its name and whether it is on.
  const option = (name, drawing, isOn, flip) => {
    const node = el('button', { type: 'button' });
    node.show = () => {
      const on = isOn();
      node.innerHTML = `${icon(drawing + (on ? '' : 'M3 3l18 18'))}<span>${name}</span><b>${on ? 'On' : 'Off'}</b>`;
      node.setAttribute('aria-pressed', on);
    };
    node.onclick = () => { flip(); node.show(); };
    return node;
  };
  const sounds = kind => [() => !sound.off[kind], () => sound.setOff(kind, !sound.off[kind])];
  // The same switch as "Show username" on the results page, so the two always agree.
  const shown = () => document.getElementById('showName');
  byline = option('Username', 'M16 12a4 4 0 11-8 0 4 4 0 018 0zM16 8v5a3 3 0 006 0v-1a10 10 0 10-4 8', () => shown().checked, () => {
    shown().checked = !shown().checked;
    shown().dispatchEvent(new Event('change'));
    if (!pages.length || rolling) return; // still loading: the pages will be drawn with it
    cancelAnimationFrame(frame);
    paint(canvas);
    if (pages[at].shot) label(); // the images carry it too
  });
  menu = el('div', { id: 'rewind-menu' }, byline,
    option('Music', 'M9 18V5l11-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zM20 16a3 3 0 11-6 0 3 3 0 016 0z', ...sounds('music')),
    option('Sound effects', 'M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11', ...sounds('effects')));
  menu.popover = 'auto';
  const more = button('Username and sound', 'M12 5h.01M12 12h.01M12 19h.01', 'close');
  more.setAttribute('aria-haspopup', 'true');
  more.popoverTargetElement = menu;
  menu.addEventListener('beforetoggle', event => {
    if (event.newState !== 'open') return;
    const at = more.getBoundingClientRect();
    menu.style.top = `${at.bottom + 4}px`;
    menu.style.right = `${document.documentElement.clientWidth - at.right}px`;
  });
  const round = (name, label, path) => {
    const node = el('button', { type: 'button', className: 'round', innerHTML: `<span>${name}</span>${icon(path)}` });
    node.setAttribute('aria-label', label);
    return node;
  };
  back = round('Back', 'Previous page', 'M12 19V5M6 11l6-6 6 6');
  next = round('Next', 'Next page', 'M12 5v14M6 13l6 6 6-6');
  save = el('button', { type: 'button', className: 'save', textContent: 'Save page' });
  replay = round('Replay', 'Replay the Rewind', 'M4 12a8 8 0 108-8H7M10 1L7 4l3 3');
  replay.classList.add('replay');
  replay.hidden = true;
  share = round('Share', 'Share this image', 'M12 15V3M7 8l5-5 5 5M5 13v7h14v-7');
  share.onclick = shareImage;
  share.hidden = true;
  replay.onclick = () => go(0);
  strip = el('div', { className: 'strip' });
  strip.setAttribute('aria-hidden', 'true');
  position = el('span');
  change = el('button', { type: 'button', className: 'change', hidden: true, innerHTML: `${icon('M4 20l1-4L16.5 4.5a2.1 2.1 0 013 3L8 19z')}Edit` });
  change.setAttribute('aria-label', 'Edit picks');
  change.onclick = () => choose();
  // The save screen: the images side by side, and their shape (D-91).
  gallery = el('div', { className: 'gallery' });
  gallery.onscroll = () => {
    const page = pages[at], seen = centred();
    if (!page?.shot || seen === page.card()) return;
    page.set(seen, page.size());
    controls();
  };
  const arrow = (label, path, by, className) => {
    const node = button(label, path, className);
    node.onclick = () => slide(by);
    return node;
  };
  const tiles = el('fieldset', { className: 'tiles', innerHTML: [['story', 'Story', '9:16'], ['post', 'Post', '4:5'], ['square', 'Square', '1:1']]
    .map(([value, name, ratio]) => `<label><input type="radio" name="share-size" value="${value}"><span><i aria-hidden="true"></i><b>${name}</b><small>${ratio}</small></span></label>`).join('') });
  tiles.setAttribute('aria-label', 'Size');
  tiles.onchange = () => {
    pages[at].set(pages[at].card(), tiles.querySelector('input:checked').value);
    label();
  };
  saveScreen = el('section', { className: 'save-screen', hidden: true }, el('h2', { innerHTML: `Save your <mark>${YEAR} Rewind</mark> images` }),
    el('div', { className: 'wrap' }, gallery, arrow('Previous image', 'M15 6l-6 6 6 6', -1, 'before'), arrow('Next image', 'M9 6l6 6-6 6', 1, 'after')), tiles);
  stage = el('div', { className: 'stage' }, canvas, status, tapHint);
  dialog = el('dialog', { id: 'rewind-view' }, menu,
    strip, el('div', { className: 'head' }, close, count, position, el('strong', { innerHTML: '<b>F</b>ilmrolld' }), more), stage, saveScreen,
    el('div', { className: 'move' }, back, replay, change, save, share, next));
  picker = el('dialog', { id: 'rewind-picker' });
  picker.setAttribute('aria-label', 'Your picks');
  picker.onclose = () => { if (changed && dialog.open) { changed = false; play(); } }; // the page arrives again with the new picks
  document.body.append(picker);
  dialog.setAttribute('aria-label', `${YEAR} Rewind`);
  close.onclick = () => dialog.close();
  dialog.onclose = () => { opened++; cancelAnimationFrame(frame); picker.close(); if (menu.matches(':popover-open')) menu.hidePopover(); sound.stop(); };
  back.onclick = () => move(-1);
  next.onclick = () => move(1);
  save.onclick = saveImage;
  // A button or key press takes the hint away too, and does what it would have done.
  for (const type of ['pointerdown', 'keydown']) dialog.addEventListener(type, event => { if (!dialog.classList.contains('loading') && !tapHint.contains(event.target)) seeTaps(); }, true);
  dialog.onkeydown = event => {
    if (event.target === count || event.target.type === 'radio') return; // the arrows choose from the menu
    const side = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (side && pages[at]?.shot) { event.preventDefault(); return slide(side); }
    const by = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[event.key];
    if (by) { event.preventDefault(); move(by); }
  };
  let wheeled = 0;
  dialog.onwheel = event => {
    if (pages[at]?.shot && Math.abs(event.deltaX) > Math.abs(event.deltaY)) return; // a trackpad scrolls the images itself
    event.preventDefault();
    if (Math.abs(event.deltaY) < 10 || event.timeStamp - wheeled < 700) return;
    wheeled = event.timeStamp;
    (pages[at]?.shot ? slide : move)(Math.sign(event.deltaY));
  };
  document.body.append(dialog);
}

export function showRewind(current) {
  if (!card) build();
  state = current;
  const zip = state.source === 'zip';
  // The year recap needs a diary, so a hand-made list does not offer it.
  card.hidden = state.source === 'manual' || (zip && !yearData(state.films, state.latest, YEAR).films.length);
  card.replaceChildren(el('span', {},
    el('b', {}, ...(zip ? ['Your ', el('mark', { textContent: `${YEAR} Rewind` }), ' is ready!'] : [`Want your whole ${YEAR}?`])),
    el('small', { textContent: zip ? 'See your year in film.' : 'A username only gives your latest 10 films. Upload your export ZIP.' })));
  card.onclick = zip ? open : () => document.getElementById('zip').click();
}

// Shown while the films are looked up: a film reel winding, with how far it has got.
function loading(mine) {
  const wait = { done: 0, all: 0, text: 'Finding your films' };
  dialog.classList.add('loading');
  canvas.setAttribute('aria-label', 'Loading your Rewind');
  const ctx = canvas.getContext('2d'), began = performance.now();
  const step = now => {
    if (mine !== opened) return;
    const turn = stillness() ? 0 : (now - began) / 1000 * Math.PI;
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.textBaseline = 'alphabetic';
    film(ctx, {}, false);
    logo(ctx, 180, 96, 34);
    titled(ctx, `${YEAR} Rewind`, 180, 140, 44, { align: 'center' });
    dot(ctx, CREAM, 180, 310, 72);
    for (let i = 0; i < 5; i++) {
      const a = turn + i * Math.PI * 2 / 5;
      dot(ctx, FILM, 180 + 42 * Math.sin(a), 310 - 42 * Math.cos(a), 20);
    }
    dot(ctx, FILM, 180, 310, 10);
    write(ctx, wait.text, 180, 430, 16, { align: 'center', weight: 800 });
    rect(ctx, '#f1ead826', 60, 466, 240, 8, 4);
    if (wait.done) {
      rect(ctx, HI, 60, 466, Math.max(8, 240 * wait.done / wait.all), 8, 4);
      write(ctx, `${wait.done} of ${wait.all}`, 180, 486, 12, { align: 'center', color: SOFT });
    }
    frame = requestAnimationFrame(step);
  };
  cancelAnimationFrame(frame);
  step(began);
  return wait;
}

async function open() {
  const mine = ++opened;
  dialog.showModal();
  for (const item of menu.children) item.show();
  byline.hidden = !state.username;
  tapHint.hidden = true;
  sound.start();
  change.hidden = true;
  screen(false);
  pages = [];
  at = 0;
  rolling = false;
  for (const button of [back, next, save]) button.disabled = true;
  const wait = loading(mine);
  status.textContent = wait.text;
  count.replaceChildren(el('option', { textContent: `${YEAR} Rewind` }));
  count.disabled = true;
  strip.replaceChildren();
  position.textContent = '';
  const data = yearData(state.films, state.latest, YEAR);
  recall(data);
  const failed = await findAll(data.films, (done, all) => {
    if (mine !== opened) return;
    Object.assign(wait, { done, all });
    status.textContent = `${wait.text}: ${done} of ${all}`;
  });
  if (mine !== opened) return;
  wait.text = 'Getting your posters';

  posters = new Map(await Promise.all(data.films.map(async f => {
    // A poster picked on the month page wins over the lookup's.
    const chosen = f.watches.findLast(w => w.posterUrl)?.posterUrl ?? found.get(f.key)?.posterUrl;
    return [f.key, await image(chosen)];
  })));
  await Promise.all([`800 20px 'Archivo'`, `400 20px 'Limelight'`, `400 13px 'Instrument Sans'`, `600 13px 'Instrument Sans'`, `700 13px 'Instrument Sans'`].map(f => document.fonts.load(f))).catch(() => {});
  if (mine !== opened) return;
  const details = new Map([...found].map(([key, film]) => [key, film?.details]));
  pages = buildPages(data, details);
  // Ready before the first swipe, so a neighbouring page can follow a finger at once.
  await Promise.all(pages.map(async page => {
    page.loaded = await Promise.all((page.photos ?? []).map(image));
    await page.prepare?.();
    await want(page.needs?.() ?? []);
  }));
  if (mine !== opened) return;
  note = failed ? `${plural(failed, 'film')} couldn't be looked up. Close and open again to retry.` : '';
  dialog.classList.remove('loading');
  count.replaceChildren(...pages.map((page, i) => el('option', { value: i, textContent: page.label ?? NAMES[page.name] })));
  strip.replaceChildren(...pages.filter(page => !page.shot).map(() => el('i')));
  count.disabled = false;
  tapHint.hidden = tapsKnown;
  const images = pages.findIndex(page => page.shot);
  go(images >= 0 && reached().includes(upload) ? images : 0);
}

let menu, byline;

// How to move, shown over the first page until the person touches something (once a visit).
let tapsKnown = false;
const tapHint = document.createElement('div');
tapHint.id = 'rewind-taps';
tapHint.hidden = true;
tapHint.setAttribute('aria-hidden', 'true'); // the arrow buttons say the same to a screen reader
tapHint.innerHTML = '<div><b>↕</b><strong>Swipe up for next</strong>Swipe down to go back<small>Mute sounds or hide your username here</small></div><span><b>‹</b>Or tap anywhere on this side to go back</span><span><b>›</b>Or tap anywhere on this side for next</span>';
// Not "seen" while the save screen covers it, or pressing Replay there would use it up.
const seeTaps = () => { if (tapHint.checkVisibility()) { tapHint.hidden = true; tapsKnown = true; } };
// A tap or swipe on the hint only closes it, so the first page is still there to watch.
tapHint.onpointerup = () => { seeTaps(); play(); };
tapHint.ontouchend = event => event.preventDefault();

const stillness = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let rolling = false;

// Runs draw(0..1) over some milliseconds, easing out.
function animate(length, draw, done) {
  cancelAnimationFrame(frame);
  const began = performance.now();
  const step = now => {
    const t = length ? Math.min(1, Math.max(0, (now - began) / length)) : 1;
    draw(1 - (1 - t) ** 4);
    if (t < 1) frame = requestAnimationFrame(step);
    else done?.();
  };
  step(began);
}

// The film wall has a second view (by month), which Next shows before the reel moves on.
function move(by) {
  if (rolling) return;
  const page = pages[at];
  if (!page?.months || (by > 0 ? month === 1 : month === 0)) return go(at + by);
  const from = month, to = by > 0 ? 1 : 0;
  if (to && !stillness()) sound.cue(series(12, 0, 0.9 / 12, 'flick')); // the films dropping into their months
  animate(stillness() ? 0 : 900, t => { month = from + (to - from) * t; paint(canvas); });
}

function paint(target, time = Infinity, page = pages[at], saving = false) {
  const ctx = target.getContext('2d');
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.textBaseline = 'alphabetic';
  const username = document.getElementById('showName').checked ? state.username : null;
  page.draw(ctx, { art: posters, photos: page.loaded, username, time, p: progress(time), saving }, page === pages[at] ? month : 0);
}

const still = (page, time, saving) => {
  const shot = el('canvas', { width: 360 * SCALE, height: 640 * SCALE });
  paint(shot, time === 0 && page.blank?.() ? Infinity : time, page, saving);
  return shot;
};

// Plays the page's own animation, once.
function play() {
  cancelAnimationFrame(frame);
  if (stillness() || !tapHint.hidden || pages[at].blank?.()) { sound.silence(); return paint(canvas); }
  const page = pages[at], began = performance.now();
  sound.cue(page.cues?.() ?? []);
  const step = now => {
    const seconds = (now - began) / 1000;
    paint(canvas, seconds < page.length ? seconds : Infinity);
    if (seconds < page.length) frame = requestAnimationFrame(step);
  };
  step(began);
}

// Two frames on the strip, "p" of the way from one to the next, upwards or downwards.
function roll(before, after, by, p) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b0b0c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(before, 0, -by * p * canvas.height);
  if (after) ctx.drawImage(after, 0, by * (1 - p) * canvas.height);
}

function label() {
  const page = pages[at];
  if (page.shot) reach();
  canvas.setAttribute('aria-label', page.alt);
  count.value = at;
  position.textContent = `${at + 1} of ${strip.children.length}`;
  [...strip.children].forEach((part, i) => part.classList.toggle('on', i <= at));
  back.disabled = at === 0;
  next.disabled = at === pages.length - 1 && !page.months;
  screen(Boolean(page.shot));
  if (page.shot) drawGallery(page);
  controls();
}

// The reel, or the save screen in its place.
function screen(saving) {
  // The save screen is silent; going back to the reel starts the music again.
  if (saving) sound.stop();
  else if (dialog.open) sound.start();
  dialog.classList.toggle('saving', saving);
  saveScreen.hidden = !saving;
  stage.hidden = saving;
  replay.hidden = !saving;
  // Only where the phone or browser can share a picture, as on the month page (D-25).
  share.hidden = !saving || !navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] });
  back.hidden = next.hidden = saving;
  (saving ? saveScreen.querySelector('.wrap') : stage).append(status);
}

// What depends on the page, or on the image in the middle.
function controls() {
  const page = pages[at];
  if (page.shot) {
    const [before, after] = saveScreen.querySelectorAll('.wrap > button');
    before.disabled = page.card() === 0;
    after.disabled = page.card() === page.cards.length - 1;
  }
  const missing = page.missing?.();
  save.disabled = share.disabled = Boolean(missing);
  status.textContent = missing ?? note;
  status.className = '';
  saved(false);
  const choices = page.picks?.() ?? [];
  change.hidden = !choices.length;
}

function drawGallery(page) {
  const username = document.getElementById('showName').checked ? state.username : null;
  gallery.replaceChildren(...page.cards.map((name, i) => {
    const image = page.shot({ art: posters, username }, i, 2);
    image.setAttribute('role', 'img');
    image.setAttribute('aria-label', `${name}, ${page.size()}`);
    return el('figure', {}, el('div', {}, image), el('figcaption', { textContent: `${name} · ${i + 1} of ${page.cards.length}` }));
  }));
  saveScreen.querySelector(`[value=${page.size()}]`).checked = true;
  const shown = gallery.children[page.card()];
  gallery.scrollLeft = shown.offsetLeft - gallery.firstChild.offsetLeft;
}

// Which image is in the middle, and moving one along.
const centred = () => Math.max(0, Math.min(gallery.children.length - 1, Math.round(gallery.scrollLeft / (gallery.firstChild?.offsetWidth + 12 || 1))));
const slide = by => gallery.children[centred() + by]?.scrollIntoView({ behavior: stillness() ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });

// The person's own choices: a list of the page's slots, and a search for one of them.
// Tapping a slot on the page goes straight to its search.
let changed = false;
const plain = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function choose(slot) {
  const page = pages[at];
  if (!page.picks) return;
  sound.silence();
  cancelAnimationFrame(frame);
  paint(canvas);
  changed = false;
  const press = (text, onclick, className = '') => el('button', { type: 'button', textContent: text, onclick, className });

  const list = focus => {
    picker.classList.remove('searching');
    const all = page.picks(), rows = [], listed = new Set();
    const row = (one, label = one.label) => {
      const text = one.options.find(([value]) => value === one.value)?.[1] ?? '';
      const open = press('', () => search(one, false), one.value ? 'slot' : 'slot empty');
      open.append(el('span', {}, el('small', { textContent: label }), el('b', { textContent: text })), el('i', { textContent: one.value ? 'Change ›' : 'Choose ›' }));
      open.setAttribute('aria-label', `${one.label}: ${text}`);
      rows.push({ slot: one.slot, open });
      return open;
    };
    // A person's films, once each (the same person can be on a page twice).
    const films = name => all.filter(x => x.of === name && !listed.has(`${name}|${x.short}`) && listed.add(`${name}|${x.short}`)).map(x => row(x, x.short));
    const group = (head, under) => under.length ? el('div', { className: 'owned' }, head, el('div', { className: 'under' }, ...under)) : head;
    const items = all.filter(x => !x.of).map(x => x.person ? group(row(x), films(x.person)) : row(x));
    // Films whose person isn't a choice here get the name as a heading. That is a number one, so it goes first.
    for (const name of [...new Set(all.map(x => x.of).filter(Boolean))].reverse()) {
      const under = films(name);
      if (under.length) items.unshift(group(el('h3', { textContent: name }), under));
    }
    picker.replaceChildren(el('h2', { textContent: 'Your picks' }), el('p', { className: 'how', textContent: 'Tap one to change it.' }),
      el('div', { className: 'results' }, ...items),
      press('Done', () => picker.close()));
    rows.find(x => x.slot === focus)?.open.focus();
  };

  const search = (one, fromPage) => {
    picker.classList.add('searching');
    const input = el('input', { type: 'search', placeholder: 'Search', autocomplete: 'off' });
    input.setAttribute('aria-label', `Search: ${one.label}`);
    const results = el('div', { className: 'results' });
    const take = async value => {
      one.set(value);
      keepPicks();
      changed = true;
      // While slots are still empty, go straight to the next: the page only plays once the picking is over.
      const empty = value && page.picks().filter(x => !x.value && !x.optional);
      const following = empty && (empty.find(x => x.slot > one.slot) ?? empty[0]);
      if (following) search(following, fromPage);
      else if (fromPage) picker.close();
      else list(one.slot);
      await page.prepare?.();
      await want(page.needs?.() ?? []);
      if (pages[at] !== page) return;
      label();
      if (picker.open) paint(canvas);
      else play();
    };
    // Each film or person already in one of this set's slots, with its number, so it isn't picked twice by mistake.
    const taken = new Map();
    const set = one.group ? page.picks().filter(x => x.group === one.group) : [];
    if (set.length > 1) set.forEach((x, i) => { if (x.value && !taken.has(x.value)) taken.set(x.value, i + 1); });
    const filter = () => {
      const typed = plain(input.value.trim());
      const matches = one.options.filter(([value, text]) => value && plain(text).includes(typed));
      // Films someone is choosing a best from come with their stars: highest first, A to Z within each.
      const rated = matches[0]?.[2] !== undefined;
      if (rated) matches.sort((a, b) => b[2] - a[2] || byName(a[1], b[1]));
      const found = matches.flatMap(([value, text, stars], i) => {
        const option = press(text, () => take(value), 'option');
        if (value === one.value) option.setAttribute('aria-current', 'true');
        if (taken.has(value)) {
          option.dataset.rank = taken.get(value);
          option.setAttribute('aria-label', `${text}, picked as number ${taken.get(value)}`);
        }
        return rated && stars !== matches[i - 1]?.[2] ? [el('h3', { textContent: starText(stars) || 'No rating' }), option] : option;
      });
      results.replaceChildren(...found.length ? found : [el('p', { textContent: 'Nothing matches that. Try another spelling.' })]);
    };
    input.oninput = filter;
    const empty = one.value && one.options.some(([value]) => !value);
    // On a phone the heading takes the focus: focusing the search box would raise the keyboard over the list.
    const heading = el('h2', { textContent: one.label, tabIndex: -1, autofocus: true });
    picker.replaceChildren(heading, input, results,
      ...empty ? [press('Remove this pick', () => take(''))] : [],
      press(fromPage ? (changed ? 'Done' : 'Cancel') : 'Back', () => fromPage ? picker.close() : list(one.slot)));
    filter();
    if (!picker.open) picker.showModal();
    (matchMedia('(pointer: fine)').matches ? input : heading).focus();
  };

  const direct = slot === undefined ? null : page.picks().find(x => x.slot === slot);
  if (direct) return search(direct, true);
  list();
  picker.showModal();
}

// Which slot of the page was tapped, if any.
function tapped(event) {
  const hits = pages[at]?.hits?.();
  if (!hits) return -1;
  const scale = Math.min(canvas.clientWidth / 360, canvas.clientHeight / 640);
  // Undo the letterboxing, then the shrink that keeps the page clear of Instagram's margins.
  const x = 180 + ((event.offsetX - (canvas.clientWidth - 360 * scale) / 2) / scale - 180) / 0.9;
  const y = 321 + ((event.offsetY - (canvas.clientHeight - 640 * scale) / 2) / scale - 320) / 0.9;
  return hits.findIndex(box => box && x >= box[0] && x <= box[0] + box[2] && y >= box[1] && y <= box[1] + box[3]);
}

// Moves to another frame, up or down like a strip of film. "from" is how far a finger already took it.
function go(to, from = 0) {
  if (to < 0 || to >= pages.length || rolling) return;
  const by = Math.sign(to - at);
  cancelAnimationFrame(frame);
  if (!by) { label(); return play(); }
  if (pages[to].shot && to === at + 1) return finish(to);
  // The save screen is not on the film: no reel movement in or out.
  if (pages[at].shot || pages[to].shot) { sound.silence(); at = to; month = 0; label(); return play(); }
  sound.silence();
  const before = still(pages[at]);
  at = to;
  month = 0;
  label();
  rolling = true;
  const done = () => { rolling = false; play(); };
  // With animations turned off on the device, a short fade takes the place of the movement.
  if (stillness()) {
    const after = still(pages[at]), ctx = canvas.getContext('2d');
    animate(200, t => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(before, 0, 0);
      faded(ctx, t, () => ctx.drawImage(after, 0, 0));
    }, done);
    return;
  }
  const after = still(pages[at], 0);
  animate(450 * (1 - from), t => roll(before, after, by, from + (1 - from) * t), done);
}

// The reel runs out: "The end" holds for a moment, then the images come up.
function finish(to) {
  sound.silence();
  const before = still(pages[at]), end = el('canvas', { width: 360 * SCALE, height: 640 * SCALE }), ctx = end.getContext('2d');
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  film(ctx, {}, false);
  titled(ctx, 'The end', 180, 268, 56, { align: 'center' });
  write(ctx, 'Now, your images to keep.', 180, 346, 15, { align: 'center', color: SOFT });
  rolling = true;
  // "The end" leaves upwards and the images come up after it. With animations off, the two only fade.
  const shift = y => ({ opacity: 0, transform: stillness() ? 'none' : `translateY(${y})` });
  const rest = { opacity: 1, transform: 'none' }, mine = opened;
  const arriveThere = () => stage.animate([rest, shift('-35%')], { duration: 400, easing: 'ease-in' }).finished.then(() => {
    rolling = false;
    if (mine !== opened) return; // closed meanwhile
    at = to;
    month = 0;
    label();
    play();
    saveScreen.animate([shift('35%'), rest], { duration: 600, easing: 'cubic-bezier(.2, .7, .2, 1)' });
  });
  const hold = () => animate(1300, () => {}, arriveThere);
  if (stillness()) {
    const screen = canvas.getContext('2d');
    screen.setTransform(1, 0, 0, 1, 0, 0);
    screen.drawImage(end, 0, 0);
    return hold();
  }
  animate(500, t => roll(before, end, 1, t), hold);
}

// A finger (or mouse) pulls the reel up and down; letting go finishes the move or drops back. A tap goes on,
// or back on the left third.
function drag(target) {
  let start = null, pull = null;
  // Phones send a "click" after a tap, to whatever is there by then: the picker's list, which picked a film by itself.
  target.ontouchend = event => event.preventDefault();
  target.onpointerdown = event => {
    if (rolling || !pages.length) return; // nothing to pull while it loads
    if (menu.matches(':popover-open')) return; // this tap only closes the menu
    start = { y: event.clientY, time: event.timeStamp };
    pull = null;
    target.setPointerCapture(event.pointerId);
  };
  target.onpointermove = event => {
    if (!start || stillness()) return;
    const dy = start.y - event.clientY;
    if (!pull && Math.abs(dy) < 8) return;
    const by = Math.sign(dy) || 1, page = pages[at];
    if (page?.months && (by > 0 ? month === 0 : month === 1)) return; // the wall sorts itself instead
    cancelAnimationFrame(frame);
    const neighbour = pages[at + by]?.shot ? undefined : pages[at + by];
    if (!pull || pull.by !== by) pull = { by, before: still(page), after: neighbour && still(neighbour, 0) };
    const height = Math.min(target.clientHeight, target.clientWidth * 16 / 9);
    // Past the first or last frame the reel only gives a little.
    pull.p = Math.min(1, Math.abs(dy) / height) * (pull.after ? 1 : 0.25);
    roll(pull.before, pull.after, by, pull.p);
  };
  target.onpointerup = event => {
    if (!start) return;
    const dy = start.y - event.clientY, quick = event.timeStamp - start.time < 300 && Math.abs(dy) > 30;
    const held = pull;
    start = pull = null;
    if (held) {
      if (held.after && (held.p > 0.2 || quick)) go(at + held.by, held.p);
      else if (pages[at + held.by]?.shot && (held.p > 0.05 || quick)) go(at + held.by); // past the last page: the images
      else {
        rolling = true;
        animate(250, t => roll(held.before, held.after, held.by, held.p * (1 - t)), () => { rolling = false; paint(canvas); });
      }
    } else if (Math.abs(dy) > 30) move(Math.sign(dy));
    else if (Math.abs(dy) < 8) {
      const slot = tapped(event);
      if (slot >= 0) choose(slot);
      else move(event.offsetX < target.clientWidth / 3 ? -1 : 1);
    }
  };
  target.onpointercancel = () => {
    if (pull) paint(canvas);
    start = pull = null;
  };
}

// The finished page, even if it is still animating on screen.
function finished() {
  const page = pages[at], username = document.getElementById('showName').checked ? state.username : null;
  const shot = page.shot ? page.shot({ art: posters, username }) : still(page, Infinity, true);
  return { shot, name: `filmrolld-${YEAR}-${page.fileName?.() ?? page.name}.png` };
}

function shareImage() {
  const { shot, name } = finished();
  shot.toBlob(async blob => {
    try {
      await navigator.share({ files: [new File([blob], name, { type: 'image/png' })] });
    } catch (error) {
      if (error.name !== 'AbortError') status.textContent = "Couldn't share. Save the image instead.";
    }
  });
}

function saveImage() {
  const { shot, name } = finished();
  shot.toBlob(blob => {
    if (!blob) { status.textContent = "Couldn't save the page. Try again."; return; }
    const link = el('a', { href: URL.createObjectURL(blob), download: name });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    // A tick on the button; the sentence is only read out.
    status.textContent = 'Saved to your Downloads folder.';
    status.className = 'unseen';
    saved(true);
  }, 'image/png');
}

let untick = 0;
function saved(done) {
  clearTimeout(untick);
  if (done) {
    save.innerHTML = `${icon('M5 13l4 4L19 7')}Saved`;
    untick = setTimeout(() => saved(false), 2000);
  } else save.textContent = pages[at]?.shot ? 'Save image' : 'Save page';
}
