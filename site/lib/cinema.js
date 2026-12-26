// The cinema images (D-63): the parts of a cinema outside the screening room. Drawn in a 360-wide space,
// like the grid. Dark and light change what surrounds each object, not the object.
import { SIZES, SCALE, starText, fit, poster } from './grid.js';

export const CINEMA_LAYOUTS = { lobby: 'Lobby', marquee: 'Marquee', counter: 'Ticket counter', vending: 'Vending machine' };

// Each group has its own lettering; drawCinema sets it before anything is drawn (D-65).
const CINEMA_FACE = { tall: "'Limelight', serif", tallWeight: 400, sans: "'Anton', 'Oswald', sans-serif", weight: 400, title: 1 };
export let tall = CINEMA_FACE.tall, sans = CINEMA_FACE.sans;
let { tallWeight, weight } = CINEMA_FACE, title = 1;

export function say(ctx, value, x, y, size, color, { align = 'center', family = sans, max } = {}) {
  ctx.font = `${family === tall ? tallWeight : weight} ${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(value, x, y, max);
}
// One line, cut with … when it does not fit.
export function short(ctx, value, width, size, family = sans) {
  ctx.font = `${family === tall ? tallWeight : weight} ${size}px ${family}`;
  if (ctx.measureText(value).width <= width) return value;
  let cut = value;
  while (cut && ctx.measureText(`${cut}…`).width > width) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}
// A title squeezed to as little as 80% of its width before it is cut with ….
export function squeezed(ctx, value, x, y, room, size, color, { align = 'left', family = sans } = {}) {
  say(ctx, short(ctx, value, room * 1.25, size, family), x, y, size, color, { align, family, max: room });
}
export const box = (ctx, x, y, w, h, fill) => { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); };
export function round(ctx, x, y, w, h, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  ctx.fill();
}
// Colours spread evenly from one corner to the other.
function blend(ctx, x0, y0, x1, y1, ...colors) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
function shape(ctx, points, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.fill();
}
function dot(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
function glowing(ctx, color, blur, draw) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur * ctx.getTransform?.()?.a || blur;
  draw();
  ctx.restore();
}
function bulbs(ctx, x, y, w, h) {
  for (let i = 0; i <= w; i += w / Math.round(w / 14)) { dot(ctx, x + i, y, 2.6, '#ffd98a'); dot(ctx, x + i, y + h, 2.6, '#ffd98a'); }
  const step = h / Math.round(h / 14);
  for (let i = step; i < h - 1; i += step) { dot(ctx, x, y + i, 2.6, '#ffd98a'); dot(ctx, x + w, y + i, 2.6, '#ffd98a'); }
}

const numbers = m => [m.count, m.ratings && m.average && `average ${m.average} of 5`, m.pageCount > 1 && `${m.page}/${m.pageCount}`].filter(Boolean).join(' · ');
export function header(ctx, m, y, size, color, soft, max = 320) {
  say(ctx, `${m.month} ${m.year} Recap`.toUpperCase(), 180, y, size * title, color, { family: tall, max });
  say(ctx, numbers(m), 180, y + 18, 11, soft, { max: 310 });
}
export function footer(ctx, m, y, color, soft) {
  if (m.username) say(ctx, m.username, 14, y, 11, soft, { align: 'left', max: 150 });
  say(ctx, 'filmrolld.pages.dev', m.username ? 346 : 180, y, 12, color, { align: m.username ? 'right' : 'center' });
}
// The favorite first, then the highest rated.
// A rewatch is listed once, so one film never fills two screens.
export const best = m => [m.favorite, ...[...m.films].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))]
  .filter((f, i, all) => m.films.includes(f) && all.findIndex(g => g?.title === f.title) === i);
export const stars = (m, film) => (m.ratings ? starText(film.rating) : '');

// Backlit poster cases on the lobby wall.
function lobby(ctx, m, images, { H, T, B, light }) {
  const ink = light ? '#2a1712' : '#f6e9da', soft = light ? '#7a5d50' : '#b59a8c', red = light ? '#b0141c' : '#ff5546';
  box(ctx, 0, 0, 360, H, light ? '#e9ddc8' : '#0e0b0b');
  round(ctx, 8, T + 1, 344, 66, 3, light ? '#f7efdf' : '#171112');
  ctx.strokeStyle = light ? '#a98448' : '#6e5430';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(12, T + 5, 336, 58);
  const title = () => say(ctx, `${m.month} ${m.year} Recap`.toUpperCase(), 180, T + 37, 27, red, { family: tall, max: 310 });
  if (light) title();
  else glowing(ctx, red, 12, title);
  say(ctx, numbers(m), 180, T + 55, 11, soft, { max: 310 });

  const top = T + 75, height = B - 33 - top, label = m.ratings ? (m.films.length > 24 ? 8 : 11) : 0, gap = m.films.length > 24 ? 5 : 8;
  const { w, h, cols, rows } = fit(336, height, m.films.length, { gap, label });
  const y0 = top + (height - rows * h - (rows - 1) * gap) / 2;
  m.films.forEach((film, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, m.films.length - row * cols);
    const x = 180 - (inRow * (w + gap) - gap) / 2 + (i % cols) * (w + gap), y = y0 + row * (h + gap);
    const rim = Math.max(1, w * 0.035), pad = Math.max(3, w * 0.12), art = { x: x + pad, y: y + pad, w: w - pad * 2, h: h - pad * 2 - label * 0.7 };
    box(ctx, x, y, w, h, blend(ctx, x, y, x + w, y + h, '#d8b878', '#6f5126', '#c29b56', '#5a401c'));
    box(ctx, x + rim, y + rim, w - rim * 2, h - rim * 2, '#0b0807');
    const lit = () => box(ctx, art.x - 2, art.y - 2, art.w + 4, art.h + 4, '#fff4d6');
    if (light) lit();
    else glowing(ctx, '#ffd99a', 9, lit);
    poster(ctx, film, images.get(film), art, 0);
    shape(ctx, [[art.x, art.y], [art.x + art.w * 0.52, art.y], [art.x, art.y + art.h * 0.6]], '#ffffff16');
    if (stars(m, film)) say(ctx, stars(m, film), x + w / 2, y + h - pad * 0.45, Math.min(label, w * 0.17), '#f4cf80', { max: w - 4 });
  });

  box(ctx, 0, B - 31, 360, H - B + 31, blend(ctx, 0, B - 31, 0, H, light ? '#b9895a' : '#3b2416', light ? '#8c6038' : '#170d08'));
  ctx.strokeStyle = '#0003';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = -40; x < 400; x += 34) { ctx.moveTo(180 + (x - 180) * 0.8, B - 31); ctx.lineTo(180 + (x - 180) * 1.3, H); }
  ctx.stroke();
  box(ctx, 0, B - 33, 360, 3, '#a98448');
  footer(ctx, m, B - 1, light ? '#fff' : '#f6e9da', light ? '#fbe9d6' : '#b59a8c');
}

// Titles only, on a marquee letter board.
function marquee(ctx, m, images, { H, T, B, story, light }) {
  box(ctx, 0, 0, 360, H, light ? '#efe6d2' : '#161418');
  box(ctx, 8, T - 1, 344, B - 20 - T, '#8c1c22');
  bulbs(ctx, 14, T + 5, 332, B - 34 - T);
  box(ctx, 24, T + 15, 312, B - T - 54, light ? '#fffdf6' : '#f7f3e8');
  if (story) say(ctx, 'NOW SHOWING', 180, T + 45, 22, '#8c1c22', { family: tall });
  const head = T + (story ? 77 : 50);
  header(ctx, m, head, 27, '#111', '#6b5a50', 286);

  const n = m.films.length, top = head + 27, height = B - 41 - top;
  // Another column once the lines would get tighter than 13.
  const cols = Math.min(3, Math.ceil(n * 13.3 / height)), rows = Math.ceil(n / cols);
  const step = Math.min(30, height / rows), size = Math.min(19, step * 0.78), w = 296 / cols;
  const y0 = top + (height - rows * step) / 2;
  m.films.forEach((film, i) => {
    const x = 32 + Math.floor(i / rows) * w, y = y0 + (i % rows) * step, base = y + step * 0.72;
    // Ratings need a column to themselves, which three columns do not have.
    const rating = cols < 3 ? stars(m, film) : '', room = w - 6 - (rating ? (cols > 1 ? 36 : 64) : 0);
    box(ctx, x, y + step - 1, w - 6, 1, '#0002');
    squeezed(ctx, film.title.toUpperCase(), x + 2, base, room, size, '#111');
    if (rating) say(ctx, rating, x + w - 8, base - 1, cols > 1 ? Math.min(8, size) : Math.min(10, size), '#8c1c22', { align: 'right', max: cols > 1 ? 34 : 60 });
  });
  footer(ctx, m, B - 5, light ? '#2a1712' : '#f6f3ee', light ? '#7a5d50' : '#a39a94');
}

// The showtimes board over the ticket counter, with three screens: the picks, else the best of the month.
function counter(ctx, m, images, { H, T, B, story, light }) {
  const n = m.films.length, rowsTop = T + 80;
  // The screens give way when the board would get too small to read.
  let screen = story ? 150 : 92;
  const bottom = () => (screen ? B - screen - 67 : B - 33);
  if ((bottom() - rowsTop) / Math.ceil(n / 2) < 7.5) screen = 0;
  const cols = (bottom() - 9 - rowsTop) / n < 9.5 ? 2 : 1, rows = Math.ceil(n / cols);

  box(ctx, 0, 0, 360, H, light ? '#ece7de' : '#0d0b10');
  round(ctx, 8, T + 1, 344, bottom() - T - 1, 10, blend(ctx, 0, T, 0, bottom(), '#454a52', '#17191d'));
  box(ctx, 15, T + 8, 330, bottom() - T - 15, '#050b1f');
  header(ctx, m, T + 37, 25, '#ffb056', '#8fa4d6');
  box(ctx, 15, T + 61, 330, 17, '#1b2a57');
  const label = (value, x, align = 'center') => say(ctx, value, x, T + 73, 9, '#ffd23f', { align });
  const step = Math.min(cols > 1 ? 15 : 20, (bottom() - 9 - rowsTop) / rows), size = Math.min(11.5, step * 0.82), w = 330 / cols;
  if (cols === 1) { label('CINEMA', 22, 'left'); label('MOVIE TITLE', 62, 'left'); label('DAY', 268); if (m.ratings) label('RATING', 338, 'right'); }
  else for (const c of [0, 1]) { label('DAY', 24 + c * w, 'left'); label('MOVIE TITLE', 44 + c * w, 'left'); }
  m.films.forEach((film, i) => {
    const x = 15 + Math.floor(i / rows) * w, y = rowsTop + (i % rows) * step, base = y + step * 0.75;
    const day = film.watchedDate.slice(8, 10), rating = stars(m, film);
    if ((i % rows) % 2) box(ctx, x, y, w, step, '#ffffff09');
    if (cols === 1) {
      say(ctx, String(i % 4 + 1), x + 23, base, size, '#6f97ff');
      squeezed(ctx, film.title.toUpperCase(), 62, base, 190, size, '#6dffb4');
      say(ctx, day, 268, base, size, '#fff');
      if (rating) say(ctx, rating, 338, base, size * 0.9, '#ff7a6a', { align: 'right' });
    } else {
      say(ctx, day, x + 9, base, size, '#fff', { align: 'left' });
      squeezed(ctx, film.title.toUpperCase(), x + 29, base, w - (rating ? 76 : 36), size, '#6dffb4');
      if (rating) say(ctx, rating, x + w - 5, base, Math.min(8, size), '#ff7a6a', { align: 'right', max: 40 });
    }
  });

  // Curved wood fascia over a slatted front.
  const wood = bottom() + 14;
  box(ctx, 0, wood, 360, H - wood, blend(ctx, 0, 0, 360, 0, '#4a2b17', '#9a6537', '#4a2b17'));
  for (let x = 4; x < 360; x += 9) box(ctx, x, wood, 2, H - wood, '#0000002e');
  ctx.fillStyle = blend(ctx, 0, wood - 12, 0, wood + 12, '#e0ad72', '#7d4e29');
  ctx.beginPath();
  ctx.moveTo(0, wood - 8);
  ctx.quadraticCurveTo(180, wood + 10, 360, wood - 8);
  ctx.lineTo(360, wood + 6);
  ctx.quadraticCurveTo(180, wood + 26, 0, wood + 6);
  ctx.fill();

  if (screen) {
    const top = B - screen - 29, show = m.screens?.length ? m.screens : best(m).slice(0, 3), band = story ? 24 : 18;
    show.forEach((film, k) => {
      // Room under the poster for the title and the stars, so neither touches it.
      const titled = m.titles !== false, rated = story && stars(m, film);
      const under = titled ? (story ? 39 : 24) : (rated ? 24 : 13);
      const x = 180 - (show.length * 114 - 10) / 2 + k * 114, ph = screen - band - under, pw = Math.min(96, ph * 0.67);
      round(ctx, x, top, 104, screen, 5, '#08080a');
      box(ctx, x + 4, top + 4, 96, screen - 8, '#dfe7fb');
      box(ctx, x + 4, top + 4, 96, band, '#c0262c');
      if (story) bulbs(ctx, x + 8, top + 7, 88, band - 6);
      box(ctx, x + 12, top + (story ? 9 : 6), 80, band - (story ? 10 : 4), '#fff');
      say(ctx, 'NOW SHOWING', x + 52, top + band - 3, story ? 12 : 9, '#111', { family: tall, max: 76 });
      poster(ctx, film, images.get(film), { x: x + 52 - pw / 2, y: top + band + 7, w: pw, h: ph }, 0);
      if (titled) squeezed(ctx, film.title.toUpperCase(), x + 52, top + screen - (story ? 17 : 6), 92, story ? 11 : 9, '#14255e', { align: 'center' });
      if (rated) say(ctx, stars(m, film), x + 52, top + screen - 7, 8.5, '#c0262c');
    });
  }
  box(ctx, 0, B - 21, 360, H - B + 21, blend(ctx, 0, B - 21, 0, H, '#2a2320', '#0f0c0b'));
  box(ctx, 0, B - 23, 360, 4, '#d9cbb8');
  footer(ctx, m, B, '#fff', '#cbb29c');
}

// The month stocked in a vending machine, the favorite on its little screen.
function vending(ctx, m, images, { H, T, B, light }) {
  box(ctx, 0, 0, 360, H, light ? '#d9d3c7' : '#12151c');
  box(ctx, 0, B - 21, 360, H - B + 21, light ? '#a79e8e' : '#090b0f');
  box(ctx, 8, B - 27, 344, 8, '#0004');
  round(ctx, 10, T + 1, 340, B - T - 26, 14, blend(ctx, 10, 0, 350, 0, '#4a0a10', '#a81c24', '#c2282f', '#8d151c', '#3d070b'));
  for (const x of [26, 300]) box(ctx, x, B - 25, 34, 7, '#15151a');
  round(ctx, 20, T + 9, 320, 60, 6, blend(ctx, 0, T + 9, 0, T + 69, '#2a0c0f', '#12060a'));
  glowing(ctx, '#ffcf6b', 10, () => say(ctx, `${m.month} ${m.year} Recap`.toUpperCase(), 180, T + 40, 25, '#ffe3a3', { family: tall, max: 300 }));
  say(ctx, numbers(m), 180, T + 59, 10.5, '#e8b9a0', { max: 300 });

  const top = T + 75, glass = B - 75 - top;
  round(ctx, 18, top, 262, glass, 6, blend(ctx, 18, 0, 280, 0, '#c9ced6', '#eef1f4', '#8f959e'));
  box(ctx, 23, top + 5, 252, glass - 10, '#0b0f16');
  const gap = m.films.length > 24 ? 4 : 10, shelf = m.films.length > 24 ? 14 : 24;
  const { w, h, cols, rows } = fit(240, glass - 14, m.films.length, { gap, label: shelf });
  const art = h - shelf, pitch = (glass - 10) / rows;
  m.films.forEach((film, i) => {
    const row = Math.floor(i / cols), x = 29 + (240 - cols * w - (cols - 1) * gap) / 2 + (i % cols) * (w + gap);
    const y = top + 5 + row * pitch + (pitch - h) / 2, base = y + art;
    if (!(i % cols)) {
      box(ctx, 23, y - 3, 252, 2, '#cfe8ff');
      box(ctx, 23, y - 1, 252, art / 2, blend(ctx, 0, y, 0, y + art / 2, '#9fd0ff33', '#9fd0ff00'));
      box(ctx, 23, base + shelf * 0.2, 252, shelf * 0.7, blend(ctx, 0, base, 0, base + shelf, '#e8ebef', '#8e949d'));
    }
    poster(ctx, film, images.get(film), { x, y, w, h: art }, 0);
    ctx.strokeStyle = '#c3c9d2';
    ctx.lineWidth = 1.2;
    for (let c = -1; c <= 1; c++) {
      ctx.beginPath();
      ctx.ellipse(x + w / 2 + c * w * 0.22, base + 1, w * 0.09, Math.min(5.5, shelf * 0.3), 0.4, -0.2, 3.5);
      ctx.stroke();
    }
    if (stars(m, film)) box(ctx, x + 1, base + shelf * 0.33, w - 2, shelf * 0.45, '#14100a');
    if (stars(m, film)) say(ctx, stars(m, film), x + w / 2, base + shelf * 0.68, Math.min(8.5, shelf * 0.42), '#ffd23f', { max: w - 4 });
  });
  shape(ctx, [[60, top + 5], [130, top + 5], [23, top + glass * 0.74], [23, top + glass * 0.34]], '#ffffff12');

  round(ctx, 286, top, 56, glass, 6, blend(ctx, 286, 0, 342, 0, '#8f959e', '#e9ecf0', '#777d86'));
  box(ctx, 291, top + 8, 46, 82, '#050b08');
  say(ctx, 'TOP PICK', 314, top + 19, 10, '#4dff8a', { max: 34 });
  const [first] = best(m);
  poster(ctx, first, images.get(first), { x: 297, y: top + 25, w: 34, h: 51 }, 0);
  if (stars(m, first)) say(ctx, stars(m, first), 314, top + 86, 8, '#4dff8a', { max: 42 });
  for (let k = 0; k < 12; k++) {
    const x = 292 + (k % 3) * 15.5, y = top + 98 + Math.floor(k / 3) * 16;
    round(ctx, x, y, 13, 13, 3, '#20242b');
    say(ctx, '123456789*0#'[k], x + 6.5, y + 10, 8, '#fff');
  }
  round(ctx, 294, top + 172, 40, 34, 4, '#20242b');
  box(ctx, 300, top + 180, 28, 3, '#000');
  box(ctx, 300, top + 190, 28, 10, '#0d3b63');
  // The coin slot only fits the taller machine.
  if (glass > 290) {
    round(ctx, 302, top + 218, 24, 34, 4, '#20242b');
    box(ctx, 313, top + 224, 2.5, 22, '#000');
    dot(ctx, 314, top + 270, 9, '#c9ced6');
    dot(ctx, 314, top + 270, 5, '#5b616b');
  }

  // The pickup flap.
  round(ctx, 46, B - 68, 210, 36, 5, '#14060a');
  box(ctx, 52, B - 63, 198, 26, blend(ctx, 0, B - 63, 0, B - 37, '#8a929e', '#1b1f26'));
  footer(ctx, m, B - 1, light ? '#1d1a16' : '#fff', light ? '#57503f' : '#8b94a0');
}

export const CINEMA_DRAW = { lobby, marquee, counter, vending };

export function drawCinema(ctx, m, images, draw = CINEMA_DRAW[m.layout], face = CINEMA_FACE) {
  ({ tall, sans, tallWeight, weight, title } = face);
  const H = SIZES[m.size], story = m.size === 'story', T = story ? 45 : 15, k = m.scale ?? SCALE; // D-36
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.textBaseline = 'alphabetic';
  draw(ctx, m, images, { H, T, B: H - T, story, light: m.theme === 'light' });
}
