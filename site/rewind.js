// 2026 Rewind (docs/YEAR-RECAP.md): the card on the results page, the viewer and its pages.
// Hidden until it is finished: the card only shows with ?rewind in the address.
import { rewindYear, yearData, rankPeople } from './lib/rewind.js';
import { filmKey } from './lib/films.js';
import { poster, place, wrap, SCALE } from './lib/grid.js';

const enabled = new URLSearchParams(location.search).has('rewind');
const YEAR = rewindYear();
const INK = '#14181c', GREEN = '#35d17c', GOLD = '#f2b632', CORAL = '#ff6b4a';
const SANS = "'Libre Franklin', system-ui, sans-serif", DISPLAY = "'Anton', Impact, sans-serif";

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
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
    const res = await fetch(`api/film?${new URLSearchParams({ ...query, details: 1 })}`);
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

// ---------- drawing, in a 360 x 640 space, following the approved mockups ----------

const CREAM = '#efe9da';

function write(ctx, text, x, y, size, { color = CREAM, family = SANS, weight = 600, align = 'left', max = 324 } = {}) {
  do ctx.font = `${weight} ${size}px ${family}`; while (ctx.measureText(text).width > max && --size > 7);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y, max);
  return Math.min(ctx.measureText(text).width, max);
}
const disp = (ctx, text, x, y, size, style) => write(ctx, text.toUpperCase(), x, y, size, { family: DISPLAY, weight: 400, ...style });

function fill(ctx, color, x = 0, y = 0, w = 360, h = 640) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function faded(ctx, alpha, draw) {
  const before = ctx.globalAlpha;
  ctx.globalAlpha = before * alpha;
  draw();
  ctx.globalAlpha = before;
}

// Heading and the one line that says what the page shows.
function head(ctx, title, line, color = CREAM) {
  disp(ctx, title, 18, 83, 46, { color });
  write(ctx, line, 18, 103, 12, { color });
}

function foot(ctx, m, color = CREAM) {
  if (m.username) write(ctx, `@${m.username}`, 18, 620, 10, { color, weight: 800, max: 160 });
  write(ctx, 'filmrolld.pages.dev', 342, 620, 10, { color, weight: 800, align: 'right', max: 160 });
}

const art = (ctx, m, film, box) => poster(ctx, { title: film.title }, m.art.get(film.key) ?? null, box, 0);

// Posters in centred rows, at the given width.
function rows(ctx, m, films, y, w) {
  const perRow = Math.floor(328 / (w + 4)), h = w * 1.5;
  if (Math.ceil(films.length / perRow) * (h + 4) > 470) {
    place({ x: 18, y, w: 324, h: 470 }, films.length, { gap: 4 }).forEach((cell, i) => art(ctx, m, films[i], cell));
    return;
  }
  films.forEach((film, i) => {
    const row = Math.floor(i / perRow), inRow = Math.min(perRow, films.length - row * perRow);
    art(ctx, m, film, { x: 180 - (inRow * (w + 4) - 4) / 2 + (i % perRow) * (w + 4), y: y + row * (h + 4), w, h });
  });
}

function stars(ctx, rating, x, y, size) {
  if (!rating) return;
  const all = '★★★★★';
  ctx.font = `400 ${size}px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#b8331a';
  faded(ctx, 0.22, () => ctx.fillText(all, x, y));
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y - size, ctx.measureText(all).width * rating / 5, size * 1.4);
  ctx.clip();
  ctx.fillText(all, x, y);
  ctx.restore();
}

// ---------- pages: each returns { name, draw, alt } or null when there is too little to show ----------

// Y1: every film once, then (on Next) every watch sorted into months.
function wallPage(data) {
  const month = watch => Number(watch.watchedDate.slice(5, 7)) - 1;
  const months = Array.from({ length: 12 }, (_, i) => data.watches.filter(w => month(w) === i));
  const busiest = months.reduce((best, list, i) => list.length > months[best].length ? i : best, 0);
  const busyFilms = new Set(months[busiest].map(filmKey)).size;
  const n = data.films.length;
  const first = n <= 126
    ? data.films.map((f, i) => ({ x: 18 + (i % 9) * 36 + (i >= n - (n % 9 || 9) ? (9 - (n % 9 || 9)) * 18 : 0), y: 116 + Math.floor(i / 9) * 33, w: 34, h: 31 }))
    : place({ x: 18, y: 116, w: 324, h: 480 }, n, { gap: 2 });
  const lines = months.reduce((sum, list) => sum + Math.max(1, Math.ceil(list.length / 13)), 0);
  const step = Math.min(26, 480 / lines);
  const byMonth = new Map(), labels = [];
  let y = 116;
  months.forEach(list => {
    labels.push(y);
    list.forEach((watch, i) => byMonth.set(watch, { x: 48 + (i % 13) * 22.6, y: y + Math.floor(i / 13) * step, w: 21, h: step - 3 }));
    y += Math.max(1, Math.ceil(list.length / 13)) * step;
  });
  const films = data.films.flatMap((film, i) => film.watches.map((watch, k) => ({ film, watch, from: first[i], extra: k > 0 })));
  return {
    name: 'wall',
    months: true,
    alt: `Your ${data.year}: ${plural(n, 'film')}`,
    // t: 0 is each film once, 1 is by month.
    draw(ctx, m, t = 0) {
      fill(ctx, INK);
      head(ctx, `Your ${data.year}`, t > 0.5
        ? `${new Date(Date.UTC(2000, busiest)).toLocaleDateString('en', { month: 'long', timeZone: 'UTC' })} was your busiest month, with ${busyFilms === months[busiest].length ? plural(busyFilms, 'film') : `${months[busiest].length} watches`}.`
        : `You watched ${plural(n, 'film')}, ${data.watches.length} ${data.watches.length === 1 ? 'time' : 'times'} in all.`);
      for (const { film, watch, from, extra } of films) {
        const to = byMonth.get(watch), mix = key => from[key] + (to[key] - from[key]) * t;
        faded(ctx, extra ? t : 1, () => art(ctx, m, film, { x: mix('x'), y: mix('y'), w: mix('w'), h: mix('h') }));
      }
      faded(ctx, t, () => labels.forEach((top, i) => write(ctx, MONTHS[i], 18, top + step / 2 + 2, 10, { weight: 800 })));
      foot(ctx, m);
    },
  };
}

// Y3: the four numbers, each drawn.
function numbersPage(data) {
  const film = watch => ({ key: filmKey(watch), title: watch.title });
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const most = Math.max(...data.weekdays), top = data.weekdays.indexOf(most);
  const watched = new Set(data.watches.map(w => w.watchedDate));
  const short = date => new Date(date).toLocaleDateString('en', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return {
    name: 'numbers',
    alt: `Four numbers: ${data.days} days with a film, ${data.streak.length} days in a row, ${data.busiest.watches.length} films on your busiest day, and ${names[top]} was your film night`,
    draw(ctx, m) {
      const color = '#0c0f12';
      const band = (top, height, background, number, lines, baseline) => {
        fill(ctx, background, 0, top, 360, height);
        const width = disp(ctx, String(number), 18, baseline, 82, { color, max: 200 });
        lines.forEach((line, i) => write(ctx, line, 30 + width, baseline - 6 - (lines.length - 1 - i) * 15, 13, { color, max: 312 - width }));
      };
      const posters = (watches, y) => {
        const w = Math.min(42, (324 - 4 * (watches.length - 1)) / watches.length);
        watches.forEach((watch, i) => art(ctx, m, film(watch), { x: 18 + i * (w + 4), y, w, h: w * 1.5 }));
      };
      band(0, 184, GREEN, data.days, [data.days === 1 ? 'day you watched a film' : 'days you watched a film'], 98);
      const date = new Date(Date.UTC(data.year, 0, 1));
      for (let i = 0; date.getUTCFullYear() === data.year; i++, date.setUTCDate(i ? date.getUTCDate() + 1 : 1)) {
        ctx.fillStyle = color;
        faded(ctx, watched.has(date.toISOString().slice(0, 10)) ? 1 : 0.2, () => ctx.fillRect(18 + Math.floor(i / 7) * 6, 110 + (i % 7) * 6, 4, 4));
      }
      const run = data.streak.length;
      band(184, 146, GOLD, run, run > 1
        ? ['days in a row with a film', `${short(data.streak[0].day)} to ${short(data.streak.at(-1).day)}`]
        : ['day in a row with a film'], 264);
      posters(data.streak.slice(-7).map(s => s.watch), 267);
      const busy = data.busiest.watches;
      band(330, 146, CORAL, busy.length, [`${busy.length === 1 ? 'film' : 'films'} on ${short(data.busiest.day)},`, 'your busiest day'], 410);
      posters(busy.slice(0, 7), 413);
      band(476, 164, CREAM, names[top].slice(0, 3), [`${names[top]} was your film night`], 556);
      [1, 2, 3, 4, 5, 6, 0].forEach((weekday, i) => {
        const height = data.weekdays[weekday] / most * 30, x = 18 + i * 47;
        ctx.fillStyle = color;
        faded(ctx, data.weekdays[weekday] === most ? 1 : 0.35, () => ctx.fillRect(x, 592 - height, 42, height));
        write(ctx, names[weekday][0], x + 21, 603, 9, { color, align: 'center' });
      });
      foot(ctx, m, color);
    },
  };
}

// Y4 and Y5: the most watched next to the top rated, then three more.
function peoplePage(data, details, role, { title, sentence, background, color }) {
  const { most, best, rest } = rankPeople(data.films, details, role);
  if (!most) return null;
  const shown = best ? [most, best] : [most];
  return {
    name: role,
    photos: [...shown, ...rest].map(p => p.photo),
    alt: `${title}: ${sentence(most)}`,
    draw(ctx, m) {
      fill(ctx, background);
      head(ctx, title, sentence(most), color);
      shown.forEach((person, i) => {
        const x = best ? 18 + i * 167 : 101.5;
        poster(ctx, { title: person.name }, m.photos[i], { x, y: 127, w: 157, h: 158 }, 0, 0.18);
        faded(ctx, 0.8, () => write(ctx, i ? 'Top rated, 3+ films' : 'Most watched', x, 302, 11, { color, max: 157 }));
        disp(ctx, person.name, x, 321, 19, { color, max: 157 });
        write(ctx, i ? `★ ${person.average.toFixed(1)} average` : `${person.films.length} films`, x, 336, 12, { color, weight: 800, max: 157 });
        person.films.slice(0, 3).forEach((f, k) => art(ctx, m, f, { x: x + k * 53, y: 345, w: 50, h: 75 }));
      });
      if (rest.length) fill(ctx, color, 18, 434, 324, 2);
      rest.forEach((person, i) => {
        const y = 436 + i * 45;
        ctx.save();
        ctx.beginPath();
        ctx.arc(35, y + 22, 17, 0, Math.PI * 2);
        ctx.clip();
        poster(ctx, { title: '' }, m.photos[shown.length + i], { x: 18, y: y + 5, w: 34, h: 34 }, 0, 0.18);
        ctx.restore();
        write(ctx, person.name, 62, y + 27, 13, { color, max: 200 });
        const label = write(ctx, ' films', 342, y + 29, 12, { color, align: 'right' });
        disp(ctx, String(person.films.length), 342 - label, y + 29, 20, { color, align: 'right' });
        faded(ctx, 0.25, () => fill(ctx, '#000', 18, y + 44, 324, 1));
      });
      foot(ctx, m, color);
    },
  };
}

// Y10: the longest review, word for word, with its paragraphs.
function reviewPage(data) {
  if (!data.longest) return null;
  const { watch, words } = data.longest, film = data.films.find(f => f.key === filmKey(watch));
  return {
    name: 'review',
    alt: `Your longest review, ${words} words about ${watch.title}`,
    draw(ctx, m) {
      fill(ctx, CREAM);
      head(ctx, `${data.words.toLocaleString('en')} words`, `You wrote ${words} of them about one film.`, INK);
      art(ctx, m, film, { x: 18, y: 127, w: 54, h: 81 });
      disp(ctx, watch.title, 82, 167, 24, { color: INK, max: 260 });
      stars(ctx, film.rating, 82, 191, 17);
      ctx.font = `400 13px ${SANS}`;
      const measure = t => ctx.measureText(t).width;
      const lines = watch.reviewText.replace(/<[^>]+>/g, '').split(/\n+/).filter(p => p.trim()).flatMap((p, i) => [...(i ? [''] : []), ...wrap(measure, p, 324, 99)]);
      const fits = lines.slice(0, 21);
      if (lines.length > 21) fits[20] = `${fits[20].replace(/\s*\S*$/, '')}…`;
      fits.forEach((line, i) => write(ctx, line, 18, 231 + i * 18.5, 13, { color: INK, weight: 400 }));
      foot(ctx, m, INK);
    },
  };
}

// I4: every five star film.
function fivePage(data) {
  const five = data.films.filter(f => f.rating === 5);
  return five.length ? {
    name: 'five-stars',
    alt: `${plural(five.length, 'film')} you gave five stars`,
    draw(ctx, m) {
      fill(ctx, GOLD);
      head(ctx, 'Full marks', `You gave ${plural(five.length, 'film')} five stars.`, '#171104');
      rows(ctx, m, five, 127, five.length > 24 ? 49 : 60);
      foot(ctx, m, '#171104');
    },
  } : null;
}

const buildPages = (data, details) => [
  wallPage(data),
  numbersPage(data),
  peoplePage(data, details, 'directors', { title: 'Directors', background: CORAL, color: '#1a0803', sentence: p => `You watched ${p.films.length} films by ${p.name}.` }),
  peoplePage(data, details, 'cast', { title: 'Actors', background: '#2f4bd8', color: '#f4f1ff', sentence: p => `${p.name} was in ${p.films.length} films you watched.` }),
  reviewPage(data),
  fivePage(data),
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
  canvas.onclick = event => move(event.offsetX < canvas.clientWidth / 3 ? -1 : 1);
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
  dialog.onclose = () => { opened++; };
  back.onclick = () => move(-1);
  next.onclick = () => move(1);
  save.onclick = saveImage;
  dialog.onkeydown = event => {
    if (event.key === 'ArrowLeft') move(-1);
    if (event.key === 'ArrowRight') move(1);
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
    el('small', { textContent: zip ? 'Your whole year, page by page' : 'A username only gives your latest 10 films. Upload your export ZIP.' })));
  card.onclick = zip ? open : () => document.getElementById('zip').click();
}

async function open() {
  const mine = ++opened;
  dialog.showModal();
  pages = [];
  at = 0;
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
  status.textContent = failed ? `${plural(failed, 'film')} couldn't be looked up. Close and open again to retry.` : '';
  canvas.hidden = false;
  go(0);
}

// The film wall has a second view (by month), which Next shows before moving on.
function move(by) {
  const page = pages[at];
  if (page?.months && (by > 0 ? month < 1 : month > 0)) slide(by > 0 ? 1 : 0);
  else go(at + by);
}

function slide(to) {
  cancelAnimationFrame(frame);
  const from = month, began = performance.now();
  const length = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900;
  const step = now => {
    const t = length ? Math.min(1, (now - began) / length) : 1;
    month = from + (to - from) * (1 - (1 - t) ** 4);
    paint();
    if (t < 1) frame = requestAnimationFrame(step);
  };
  step(began);
}

let loaded = [];
function paint() {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.textBaseline = 'alphabetic';
  pages[at].draw(ctx, { art: posters, photos: loaded, username: document.getElementById('showName').checked ? state.username : null }, month);
}

async function go(to) {
  if (to < 0 || to >= pages.length) return;
  cancelAnimationFrame(frame);
  at = to;
  month = 0;
  const page = pages[at], mine = opened;
  const photos = await Promise.all((page.photos ?? []).map(image));
  if (mine !== opened || pages[at] !== page) return;
  loaded = photos;
  paint();
  canvas.setAttribute('aria-label', page.alt);
  count.textContent = `${at + 1} of ${pages.length}`;
  back.disabled = at === 0;
  next.disabled = at === pages.length - 1 && !page.months;
  save.disabled = false;
}

function saveImage() {
  canvas.toBlob(blob => {
    if (!blob) { status.textContent = "Couldn't save the page. Try again."; return; }
    const link = el('a', { href: URL.createObjectURL(blob), download: `filmrolld-${YEAR}-${pages[at].name}.png` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    status.textContent = 'Your browser is saving it. Look in your Downloads folder.';
  }, 'image/png');
}
