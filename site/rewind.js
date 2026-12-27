// 2026 Rewind (docs/YEAR-RECAP.md): the card on the results page, the viewer and its pages.
// Hidden until it is finished: the card only shows with ?rewind in the address.
import { rewindYear, yearData, rankPeople } from './lib/rewind.js';
import { filmKey } from './lib/films.js';
import { poster, place, wrap, SCALE } from './lib/grid.js';

const enabled = new URLSearchParams(location.search).has('rewind');
const YEAR = rewindYear();
const SANS = "'Libre Franklin', system-ui, sans-serif", DISPLAY = "'Anton', Impact, sans-serif";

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
    const res = await fetch(`api/film?${new URLSearchParams({ ...query, details: 2 })}`);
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

const FILM = '#0b0b0c', CREAM = '#f1ead8', SOFT = '#b9b29f', MARK = '#e9e27a', HI = '#35d17c';

function rect(ctx, color, x, y, w, h, radius = 0) {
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
function write(ctx, text, x, y, size, { color = CREAM, family = SANS, weight = 600, align = 'left', max = 300 } = {}) {
  do ctx.font = `${weight} ${size}px ${family}`; while (ctx.measureText(text).width > max && --size > 7);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y + size * 1.03, max);
}
const disp = (ctx, text, x, y, size, style) => write(ctx, text.toUpperCase(), x, y, size, { family: DISPLAY, weight: 400, ...style });

// A sentence over as many lines as it needs.
function say(ctx, text, y, size = 13, { x = 30, width = 300, color = CREAM, weight = 600, align = 'left' } = {}) {
  ctx.font = `${weight} ${size}px ${SANS}`;
  wrap(t => ctx.measureText(t).width, text, width, 4).forEach((line, i) =>
    write(ctx, line, align === 'center' ? x + width / 2 : x, y + i * size * 1.35, size, { color, weight, align, max: width }));
}

// Every page is drawn for a moment in time: m.p(start, length) is how far one part has arrived, from 0 to 1.
const progress = time => (start, length = 0.3) => time === Infinity ? 1 : 1 - (1 - Math.min(1, Math.max(0, (time - start) / length))) ** 3;

// Black film with holes down both edges. The footer goes on with it.
function film(ctx, m) {
  rect(ctx, FILM, 0, 0, 360, 640);
  for (let y = 8; y < 640; y += 32) { rect(ctx, CREAM, 7, y, 11, 12); rect(ctx, CREAM, 342, y, 11, 12); }
  rect(ctx, '#f1ead840', 28, 8, 304, 1);
  rect(ctx, '#f1ead840', 28, 633, 304, 1);
  if (m.username) write(ctx, `@${m.username}`, 30, 612, 10, { weight: 800, max: 150 });
  write(ctx, 'filmrolld.pages.dev', 330, 612, 10, { weight: 800, align: 'right', max: 150 });
}

const title = (ctx, text) => disp(ctx, text, 30, 22, 36);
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

function star(ctx, color, x, y, size) {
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
  const most = Math.max(...data.weekdays), top = data.weekdays.indexOf(most);
  const watched = new Set(data.watches.map(w => w.watchedDate));
  const run = new Set(data.streak.map(s => s.day)), busy = data.busiest;
  const long = date => new Date(date).toLocaleDateString('en', { month: 'long', day: 'numeric', timeZone: 'UTC' });
  const thumb = watch => ({ key: filmKey(watch), title: watch.title });
  return {
    name: 'numbers',
    length: 3.8,
    alt: `You watched a film on ${plural(data.days, 'day')}. Your longest run was ${plural(data.streak.length, 'day')} in a row. Your film night was ${names[top]}.`,
    draw(ctx, m) {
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
      disp(ctx, plural(Math.round(data.days * m.p(0, 1.4)), 'day'), 30, 68, 52, { color: HI });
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
      disp(ctx, `${plural(data.streak.length, 'day')} in a row`, 30, 276, 30, { color: HI });
      if (data.streak.length > 1) write(ctx, `${long(data.streak[0].day)} to ${long(data.streak.at(-1).day)}.`, 30, 313, 11, { color: SOFT });
      posters(data.streak.slice(-7).map(s => s.watch), 332, 1.4);
      heading(`Your busiest day was ${long(busy.day)}, with`, 408);
      disp(ctx, plural(busy.watches.length, 'film'), 30, 426, 30, { color: HI });
      posters(busy.watches, 464, 2.3);
      heading('Your film night was', 538);
      disp(ctx, names[top], 30, 556, 30, { color: HI, max: 150 });
      [1, 2, 3, 4, 5, 6, 0].forEach((weekday, i) => {
        const height = data.weekdays[weekday] / most * 30 * m.p(2.8 + i * 0.08, 0.45), x = 190 + i * 20;
        rect(ctx, weekday === top ? HI : '#f1ead855', x, 584 - height, 16, height);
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
    alt: `You spent ${plural(hours, 'hour')} watching films`,
    draw(ctx, m) {
      film(ctx, m);
      say(ctx, 'You spent', 22);
      disp(ctx, plural(Math.round(hours * m.p(0, reels * apart)), 'hour'), 30, 40, 52, { color: HI });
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
  const { most, top } = rankPeople(data.films, details, role);
  if (!most.length) return null;
  const cast = role === 'cast';
  const blocks = [
    { y: 84, lead: `You watched the most films ${who}`, list: most, count: p => plural(p.films.length, 'film'), next: p => plural(p.films.length, 'film') },
    ...(top.length ? [{ y: 322, lead: 'Your highest ratings went to', list: top, count: p => `${p.average.toFixed(1)} stars on average, ${p.films.length} films`, next: p => `${p.average.toFixed(1)} stars, ${p.films.length} films` }] : []),
  ];
  return {
    name: cast ? 'actors' : 'directors',
    length: 2.6,
    photos: blocks.map(b => b.list[0].photo),
    alt: `${heading}. ${blocks.map(b => `${b.lead} ${b.list[0].name}`).join('. ')}`,
    draw(ctx, m) {
      film(ctx, m);
      if (cast) { // an actor's dressing room
        bulbs(ctx, 34, 16, 292, 48, 18, m.p(0, 1));
        disp(ctx, heading, 180, 23, 30, { align: 'center' });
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
        disp(ctx, heading, 180, 22, 30, { align: 'center' });
        ctx.letterSpacing = '0px';
      }
      blocks.forEach(({ y, lead, list: [person, ...rest], count, next }, i) => {
        say(ctx, lead, y);
        const photo = cast ? [37, y + 29, 78, 124] : [30, y + 22, 92, 138];
        const start = i * 0.9;
        if (cast) bulbs(ctx, 33, y + 25, 86, 132, 22, m.p(start, 0.9));
        faded(ctx, m.p(start, 0.5), () => poster(ctx, { title: person.name }, m.photos[i], { x: photo[0], y: photo[1], w: photo[2], h: photo[3] }, 0, 0.2));
        disp(ctx, person.name, 134, y + 24, person.name.length > 15 ? 19 : 23, { max: 196 });
        write(ctx, count(person), 134, y + 53, 13, { color: HI, weight: 800, max: 196 });
        person.films.slice(0, 3).forEach((f, k) => lit(ctx, m, start + 0.4 + k * 0.18, f, 134 + k * 50, y + 97, 46, 69));
        if (person.films.length > 3) faded(ctx, m.p(start + 0.95), () => more(ctx, m, person.films[3], person.films.length - 3, 284, y + 97, 46, 69));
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

// F9: the composer you heard most, on a record.
function composerPage(data, details) {
  const person = rankPeople(data.films, details, 'composers').most[0];
  if (!person) return null;
  const count = person.films.length, shown = person.films.slice(0, 3), slots = Math.min(count, 4);
  return {
    name: 'composer',
    length: 4.8,
    photos: [person.photo],
    alt: `Your composer: ${person.name}, in ${count} films`,
    draw(ctx, m) {
      film(ctx, m);
      title(ctx, 'Your composer');
      say(ctx, `You heard music by ${person.name} in ${count} films, more than any other composer.`, 68);
      dot(ctx, '#111', 180, 245, 125);
      ctx.strokeStyle = '#2a2a2d';
      ctx.lineWidth = 2;
      for (let r = 53; r < 124; r += 4) { ctx.beginPath(); ctx.arc(180, 245, r, 0, Math.PI * 2); ctx.stroke(); }
      ctx.strokeStyle = '#f1ead855';
      ctx.beginPath();
      ctx.arc(180, 245, 125, 0, Math.PI * 2);
      ctx.stroke();
      ctx.save();
      ctx.translate(180, 245);
      ctx.rotate(m.p(0, 4.8) * Math.PI * 4); // two turns, ending upright
      ctx.translate(-180, -245);
      ctx.strokeStyle = '#ffffff1f';
      ctx.lineWidth = 70;
      for (const from of [-0.5, Math.PI - 0.5]) { ctx.beginPath(); ctx.arc(180, 245, 88, from, from + 0.35); ctx.stroke(); }
      ctx.beginPath();
      ctx.arc(180, 245, 50, 0, Math.PI * 2);
      ctx.clip();
      poster(ctx, { title: '' }, m.photos[0], { x: 130, y: 195, w: 100, h: 100 }, 0, 0.2);
      ctx.restore();
      dot(ctx, FILM, 180, 245, 4);
      disp(ctx, person.name, 180, 390, 28, { align: 'center' });
      const x = 180 - (slots * 70 - 6) / 2;
      shown.forEach((f, i) => lit(ctx, m, 0.3 + i * 0.2, f, x + i * 70, 438, 64, 96));
      if (count > 3) faded(ctx, m.p(0.9), () => more(ctx, m, person.films[3], count - 3, x + 210, 438, 64, 96));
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
    alt: `${plural(five.length, 'film')} you gave five stars`,
    draw(ctx, m) {
      film(ctx, m);
      bulbs(ctx, 34, 18, 292, 80, 18, m.p(0, 1.2));
      for (let i = 0; i < 5; i++) faded(ctx, m.p(0.3 + i * 0.18), () => star(ctx, MARK, 138 + i * 17, 26, 15));
      const apart = Math.min(0.07, 2 / five.length);
      disp(ctx, 'Five stars', 180, 44, 32, { align: 'center' });
      write(ctx, `You gave ${plural(five.length, 'film')} five stars.`, 180, 81, 11, { align: 'center' });
      if (five.length > 25) {
        place({ x: 30, y: 112, w: 300, h: 478 }, five.length, { gap: 4 }).forEach((c, i) => lit(ctx, m, 0.9 + i * apart, five[i], c.x, c.y, c.w, c.h));
      } else five.forEach((f, i) => {
        const row = Math.floor(i / 5), inRow = Math.min(5, five.length - row * 5);
        lit(ctx, m, 0.9 + i * apart, f, 180 - (inRow * 60 - 4) / 2 + (i % 5) * 60, 112 + row * 88, 56, 84);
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
    alt: `Your ratings: you gave ${top.value} stars more than any other, to ${top.count} films. Average ${mean.toFixed(1)}.`,
    draw(ctx, m) {
      film(ctx, m);
      title(ctx, 'Your ratings');
      say(ctx, `You gave ${top.value} stars more than any other rating, to ${plural(top.count, 'film')}.`, 68);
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
        const best = step === top, middle = y + lines[row] * pitch / 2 - 8;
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
      [[62, HI, 'Most given'], [160, '#8fa6d8', 'A film'], [232, '#222327', 'Empty']].forEach(([x, color, label]) => {
        rect(ctx, color, x, 558, 10, 10, 3);
        if (label === 'Empty') { ctx.strokeStyle = '#6b7989'; ctx.lineWidth = 1; ctx.stroke(); }
        write(ctx, label, x + 15, 556, 10, { max: 70 });
      });
      write(ctx, `Your average was ${mean.toFixed(1)} stars.`, 180, 581, 12, { align: 'center' });
    },
  };
}

// F11: opens the part about this year's releases (D-77's top 10 and the rest follow it).
function openerPage(data, details) {
  const fresh = data.films.filter(f => details.get(f.key)?.released?.startsWith(`${data.year}-`));
  return fresh.length ? {
    name: 'now-showing',
    length: 2.2,
    alt: `Now showing: you watched ${plural(fresh.length, 'film')} released in ${data.year}`,
    draw(ctx, m) {
      film(ctx, m);
      disp(ctx, 'Now showing', 180, 70, 46, { align: 'center' });
      say(ctx, `From here on, only films released in ${data.year}. You watched ${fresh.length}.`, 142, 14, { align: 'center' });
      fresh.slice(0, 9).forEach((f, i) => lit(ctx, m, 0.3 + i * 0.18, f, 58 + (i % 3) * 84, 190 + Math.floor(i / 3) * 122, 76, 114));
    },
  } : null;
}

const buildPages = (data, details) => [
  wallPage(data),
  numbersPage(data),
  timePage(data, details),
  peoplePage(data, details, 'directors', { heading: 'Directors', noun: 'directors', who: 'by' }),
  peoplePage(data, details, 'cast', { heading: 'Actors', noun: 'actors', who: 'with' }),
  composerPage(data, details),
  reviewPage(data),
  fivePage(data),
  ratingsPage(data),
  openerPage(data, details),
].filter(Boolean);

// ---------- the card and the viewer ----------

let state = null;
let pages = [], at = 0, posters = new Map(), opened = 0, month = 0, frame = 0;
let card, dialog, canvas, status, back, next, save, count;

function build() {
  document.head.append(el('style', { textContent: `
    #rewind-card { display: flex; gap: 12px; align-items: center; margin: 4px 12px 8px; padding: 12px; width: calc(100% - 24px); text-align: left; border: 2px solid var(--accent); border-radius: 10px; }
    #rewind-card b { display: block; font-weight: 800; font-size: 1.1rem; }
    #rewind-card small { display: block; color: var(--muted); font-size: .875rem; }
    #rewind-view { width: 100%; max-width: 30rem; height: 100%; max-height: 100%; margin: auto; padding: 12px; border: 0; background: var(--gap); color: var(--text); }
    #rewind-view[open] { display: flex; flex-direction: column; gap: 10px; }
    #rewind-view canvas { flex: 1; min-height: 0; width: 100%; object-fit: contain; }
    #rewind-view .bar { min-height: 44px; padding: 0; }
    #rewind-view .move { display: grid; grid-template-columns: 1fr 2fr 1fr; gap: 8px; }
    #rewind-view button:disabled { opacity: .4; cursor: default; }
    #rewind-view p { margin: 0; text-align: center; color: var(--muted); font-size: .875rem; }
  ` }));
  card = el('button', { type: 'button', id: 'rewind-card' });
  document.querySelector('#results .look .bar').after(card);

  canvas = el('canvas', { width: 360 * SCALE, height: 640 * SCALE });
  canvas.setAttribute('role', 'img');
  canvas.style.touchAction = 'none';
  drag(canvas);
  count = el('span');
  status = el('p');
  status.setAttribute('role', 'status');
  const close = el('button', { type: 'button', textContent: 'Close' });
  back = el('button', { type: 'button', textContent: 'Back' });
  next = el('button', { type: 'button', textContent: 'Next' });
  save = el('button', { type: 'button', textContent: 'Save page' });
  dialog = el('dialog', { id: 'rewind-view' },
    el('div', { className: 'bar' }, count, close), canvas, status, el('div', { className: 'move' }, back, save, next));
  dialog.setAttribute('aria-label', `${YEAR} Rewind`);
  close.onclick = () => dialog.close();
  dialog.onclose = () => { opened++; cancelAnimationFrame(frame); };
  back.onclick = () => move(-1);
  next.onclick = () => move(1);
  save.onclick = saveImage;
  dialog.onkeydown = event => {
    const by = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[event.key];
    if (by) { event.preventDefault(); move(by); }
  };
  let wheeled = 0;
  dialog.onwheel = event => {
    event.preventDefault();
    if (Math.abs(event.deltaY) < 10 || event.timeStamp - wheeled < 700) return;
    wheeled = event.timeStamp;
    move(Math.sign(event.deltaY));
  };
  document.body.append(dialog);
}

export function showRewind(current) {
  if (!enabled) return;
  if (!card) build();
  state = current;
  const zip = state.source === 'zip';
  card.hidden = zip && !yearData(state.films, state.latest, YEAR).films.length;
  card.replaceChildren(el('span', {},
    el('b', { textContent: zip ? `Your ${YEAR} Rewind is ready` : `Want your whole ${YEAR}?` }),
    el('small', { textContent: zip ? 'See your year in film' : 'A username only gives your latest 10 films. Upload your export ZIP.' })));
  card.onclick = zip ? open : () => document.getElementById('zip').click();
}

async function open() {
  const mine = ++opened;
  dialog.showModal();
  pages = [];
  at = 0;
  rolling = false;
  for (const button of [back, next, save]) button.disabled = true;
  canvas.hidden = true;
  count.textContent = `${YEAR} Rewind`;
  const data = yearData(state.films, state.latest, YEAR);
  const failed = await findAll(data.films, (done, all) => {
    if (mine === opened) status.textContent = `Finding your films: ${done} of ${all}`;
  });
  if (mine !== opened) return;

  posters = new Map(await Promise.all(data.films.map(async f => {
    // A poster picked on the month page wins over the lookup's.
    const chosen = f.watches.findLast(w => w.posterUrl)?.posterUrl ?? found.get(f.key)?.posterUrl;
    return [f.key, await image(chosen)];
  })));
  await Promise.all([`400 20px 'Anton'`, `400 13px 'Libre Franklin'`, `600 13px 'Libre Franklin'`, `800 13px 'Libre Franklin'`].map(f => document.fonts.load(f))).catch(() => {});
  if (mine !== opened) return;
  const details = new Map([...found].map(([key, film]) => [key, film?.details]));
  pages = buildPages(data, details);
  // Ready before the first swipe, so a neighbouring page can follow a finger at once.
  await Promise.all(pages.map(async page => { page.loaded = await Promise.all((page.photos ?? []).map(image)); }));
  if (mine !== opened) return;
  status.textContent = failed ? `${plural(failed, 'film')} couldn't be looked up. Close and open again to retry.` : '';
  canvas.hidden = false;
  go(0);
}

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
  animate(stillness() ? 0 : 900, t => { month = from + (to - from) * t; paint(canvas); });
}

function paint(target, time = Infinity, page = pages[at]) {
  const ctx = target.getContext('2d');
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.textBaseline = 'alphabetic';
  const username = document.getElementById('showName').checked ? state.username : null;
  page.draw(ctx, { art: posters, photos: page.loaded, username, time, p: progress(time) }, page === pages[at] ? month : 0);
}

const still = (page, time) => {
  const shot = el('canvas', { width: 360 * SCALE, height: 640 * SCALE });
  paint(shot, time, page);
  return shot;
};

// Plays the page's own animation, once.
function play() {
  cancelAnimationFrame(frame);
  if (stillness()) return paint(canvas);
  const page = pages[at], began = performance.now();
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
  canvas.setAttribute('aria-label', page.alt);
  count.textContent = `${at + 1} of ${pages.length}`;
  back.disabled = at === 0;
  next.disabled = at === pages.length - 1 && !page.months;
  save.disabled = false;
}

// Moves to another frame, up or down like a strip of film. "from" is how far a finger already took it.
function go(to, from = 0) {
  if (to < 0 || to >= pages.length || rolling) return;
  const by = Math.sign(to - at);
  cancelAnimationFrame(frame);
  if (!by) { label(); return play(); }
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

// A finger (or mouse) pulls the reel up and down; letting go finishes the move or drops back. A tap goes on,
// or back on the left third.
function drag(target) {
  let start = null, pull = null;
  target.onpointerdown = event => {
    if (rolling) return;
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
    const neighbour = pages[at + by];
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
      else {
        rolling = true;
        animate(250, t => roll(held.before, held.after, held.by, held.p * (1 - t)), () => { rolling = false; paint(canvas); });
      }
    } else if (Math.abs(dy) > 30) move(Math.sign(dy));
    else if (Math.abs(dy) < 8) move(event.offsetX < target.clientWidth / 3 ? -1 : 1);
  };
  target.onpointercancel = () => {
    if (pull) paint(canvas);
    start = pull = null;
  };
}

function saveImage() {
  // The finished page, even if it is still animating on screen.
  still(pages[at]).toBlob(blob => {
    if (!blob) { status.textContent = "Couldn't save the page. Try again."; return; }
    const link = el('a', { href: URL.createObjectURL(blob), download: `filmrolld-${YEAR}-${pages[at].name}.png` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    status.textContent = 'Your browser is saving it. Look in your Downloads folder.';
  }, 'image/png');
}
