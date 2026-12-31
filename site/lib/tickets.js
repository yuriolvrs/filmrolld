// The cinema ticket images (D-42). Drawn in a 1080-wide space, so sizes are output pixels.
import { SIZES, SCALE, starText, wrap, poster } from './grid.js';
import { STORE_DRAW, carpet } from './store.js';
import { FOURS, drawFours } from './fours.js';
import { CINEMA_LAYOUTS, drawCinema } from './cinema.js';
import { MODERN_LAYOUTS, MODERN_DRAW, MODERN_FACE } from './modern.js';

export const TICKETS = {
  roll: 'Ticket roll', stubs: 'Stub collection', golden: 'Golden ticket', printed: 'Printed tickets', upright: 'Upright stubs',
  card: 'Loyalty card', rack: 'Store rack', tapes: 'Tape stack', receipt: 'Receipt', pick: 'Staff pick', aisles: 'Aisles', ...CINEMA_LAYOUTS, ...MODERN_LAYOUTS, ...FOURS,
};
// Layouts whose titles can be switched, and whether they start on.
export const TITLED = {
  roll: true, stubs: true, printed: true, upright: true, card: true, rack: true, aisles: true, counter: true,
  wide: true, black: true, white: true, releases: true, pass: false, punched: false, clean: false, row: false,
};
const inStore = layout => layout === 'card' || layout in STORE_DRAW;

const themes = {
  dark: { bg: '#161418', fg: '#f6f3ee' },
  light: { bg: '#efe9da', fg: '#1c1013' },
};
const stock = ['#f26d63', '#e8a8d6', '#f4c95d', '#8fd0c4'];
// The loyalty card belongs to the video store, not the paper tickets (D-47).
const store = {
  dark: { bg: '#14225c', fg: '#fff6d8', paper: '#f6ecd2' },
  light: { bg: '#f3e7c9', fg: '#14225c', paper: '#fffdf6' },
};
const INK = '#1c1013', CREAM = '#fffaf0', CARD_INK = '#14225c';
// Each group has its own lettering; drawTickets picks before anything is drawn (D-50).
const faces = {
  office: { sans: "'Asap Condensed', 'Libre Franklin', sans-serif", tall: "'League Gothic', 'Oswald', sans-serif" },
  store: { sans: "'Saira Condensed', 'Libre Franklin', sans-serif", tall: "'Righteous', 'Libre Franklin', sans-serif" },
};
let { sans, tall } = faces.office;
const hand = "'Caveat', cursive";
const small = "'Libre Franklin', sans-serif";

// Random paper colours. A match with the ticket beside or above gets one more roll, so it still happens now and then.
export function colours(n, cols, seed) {
  let s = seed * 48271 % 2147483647;
  const roll = () => (s = s * 48271 % 2147483647) % 4, out = [];
  for (let i = 0; i < n; i++) {
    let c = roll();
    if ((i % cols && c === out[i - 1]) || c === out[i - cols]) c = roll();
    out.push(c);
  }
  return out.map(c => stock[c]);
}
// -1 to 1, the same every redraw.
const jitter = (seed, i, k) => (Math.sin((i + 1) * k + seed) * 43758.5) % 1;

const font = (ctx, size, family = sans, weight = 700) => { ctx.font = `${weight} ${size}px ${family}`; };

function text(ctx, value, x, y, { size, family, weight, color, align = 'left', max } = {}) {
  font(ctx, size, family, weight);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(value, x, y, max);
}

// The largest size, down to 13, at which a title fits its box. Past that it ends in an ellipsis.
function fitTitle(ctx, value, width, height, size, { family, lines = 2 } = {}) {
  const measure = t => ctx.measureText(t).width;
  for (size = Math.round(size); ; size--) {
    font(ctx, size, family);
    const all = wrap(measure, value, width, 99);
    if (all.length <= lines && all.length * size * 1.08 <= height && all.every(line => measure(line) <= width))
      return { size, family, lines: all };
    if (size <= 13) return { size, family, lines: wrap(measure, value, width, lines) };
  }
}
const titleHeight = t => t.lines.length * t.size * 1.08;
function drawTitle(ctx, t, x, top, width, color, align = 'left') {
  t.lines.forEach((line, i) => text(ctx, line, x, top + i * t.size * 1.08 + t.size * 0.86, { size: t.size, family: t.family, color, align, max: width }));
}

// Clips to a box with round bites out of it. Only draw inside the box afterwards.
function bitten(ctx, x, y, w, h, spots, r) {
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  for (const [sx, sy] of spots) { ctx.moveTo(sx + r, sy); ctx.arc(sx, sy, r, 0, Math.PI * 2); }
  ctx.clip('evenodd');
}
function dashes(ctx, x1, y1, x2, y2, color, width = 3) {
  ctx.save();
  ctx.setLineDash([9, 7]);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}
function turned(ctx, cx, cy, degrees, draw) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(degrees * Math.PI / 180);
  ctx.translate(-cx, -cy);
  draw();
  ctx.restore();
}

// Strips off a roll: tickets joined side to side, read left to right.
function roll(ctx, m, images, box) {
  const n = m.films.length, cols = n > 20 ? 3 : 2, rows = Math.ceil(n / cols), g = 14;
  const w = box.w / cols, h = Math.floor(Math.min((box.h - (rows - 1) * g) / rows, w * 0.46)), paper = colours(n, cols, m.seed);
  const top = box.y + (box.h - rows * h - (rows - 1) * g) / 2, r = Math.max(12, Math.min(24, h * 0.17)), end = cols === 3 ? 38 : 56;
  m.films.forEach((film, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols);
    const x = box.x + (cols - inRow) * w / 2 + (i % cols) * w, y = top + row * (h + g);
    const ph = h - 14, pw = Math.round(ph * 0.66), left = x + r + pw + 12, width = x + w - end - 8 - left;
    ctx.save();
    // Each strip lies a little crooked, all of it together.
    ctx.translate(540, y + h / 2);
    ctx.rotate((row % 2 ? 1 : -1) * 0.5 * Math.PI / 180);
    ctx.translate(-540, -(y + h / 2));
    ctx.save();
    bitten(ctx, x, y, w, h, [[x, y], [x + w, y], [x, y + h], [x + w, y + h]], r);
    ctx.fillStyle = paper[i];
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = CREAM;
    ctx.fillRect(x + w - end, y, end, h);
    ctx.fillRect(x + r, y + 4, pw + 6, ph + 6);
    poster(ctx, film, images.get(film), { x: x + r + 3, y: y + 7, w: pw, h: ph }, 0);
    if (i % cols) dashes(ctx, x + 1, y + r, x + 1, y + h - r, `${INK}aa`, 4); // the tear line, between the notches
    dashes(ctx, x + w - end, y, x + w - end, y + h, INK, 4);
    const sub = Math.max(14, Math.min(28, h * 0.23));
    if (m.titles === false) {
      const big = Math.min(46, h * 0.36), mid = left + width / 2;
      text(ctx, film.day, mid, y + h * (m.ratings ? 0.47 : 0.62), { size: big, family: tall, weight: 400, color: INK, align: 'center' });
      if (m.ratings) text(ctx, starText(film.rating), mid, y + h * 0.77, { size: sub, color: INK, align: 'center', max: width });
    } else {
      const t = fitTitle(ctx, film.title, width, h - sub - 14, Math.max(20, Math.min(34, h * 0.28)));
      const y0 = y + (h - titleHeight(t) - sub - 4) / 2;
      drawTitle(ctx, t, left, y0, width, INK);
      const base = y0 + titleHeight(t) + sub;
      text(ctx, film.day, left, base, { size: sub, color: INK });
      if (m.ratings) text(ctx, starText(film.rating), left + width, base, { size: sub, color: INK, align: 'right' });
    }
    turned(ctx, x + w - end / 2, y + h / 2, -90, () =>
      text(ctx, 'ADMIT ONE', x + w - end / 2, y + h / 2 + 7, { size: Math.min(22, h * 0.17), family: tall, weight: 400, color: INK, align: 'center', max: h * 0.6 }));
    ctx.restore();
    // Two half bites leave a hairline where they meet; paint the whole bite again.
    if (i % cols) for (const at of [y, y + h]) {
      ctx.fillStyle = themes[m.theme].bg;
      ctx.beginPath();
      ctx.arc(x, at, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

// The stubs you kept, taped up slightly crooked.
function stubs(ctx, m, images, box) {
  const n = m.films.length;
  const titled = m.titles !== false;
  // m.max: these sit under the picks, so take whatever arrangement draws them largest, up to that poster width.
  const capped = m.max !== undefined;
  let best = { w: 0 };
  for (let cols = capped ? 1 : 2; cols <= (capped ? Math.min(24, Math.ceil(n / (m.minRows ?? 1))) : 10); cols++) {
    const rows = Math.ceil(n / cols), cw = box.w / cols, ch = box.h / rows;
    // The poster is inset 8 on each side, and an untitled stub is about 1.7 times as tall as it is wide.
    const w = capped ? Math.min(cw / 1.1, ch / 1.9, m.max + 16) : Math.min(cw * 0.93, ch * 0.96 / (titled ? 2.02 : 1.72));
    if (capped ? w >= best.w : w > best.w) best = { w, cols, rows, cw, ch };
  }
  const { cols, rows, w } = best, ph = Math.round((w - 16) * 1.34), h = ph + Math.round(w * (titled ? 0.64 : 0.34));
  // Capped stubs stay together instead of spreading over the whole box.
  const cw = capped ? Math.min(best.cw, w * 1.15) : best.cw, ch = capped ? Math.min(best.ch, h * 1.12) : best.ch;
  const paper = colours(n, cols, m.seed), size = Math.max(16, Math.min(30, w / 7)), y0 = box.y + (box.h - rows * ch) / 2;
  m.films.forEach((film, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols);
    const x = box.x + (box.w - cols * cw) / 2 + (cols - inRow) * cw / 2 + (i % cols) * cw + (cw - w) / 2 + jitter(m.seed, i, 12.9) * cw * 0.04;
    const y = y0 + row * ch + (ch - h) / 2 + jitter(m.seed, i, 78.2) * ch * 0.03;
    turned(ctx, x + w / 2, y + h / 2, jitter(m.seed, i, 4.1) * 4, () => {
      ctx.save();
      bitten(ctx, x, y, w, h, [[x, y + ph + 14], [x + w, y + ph + 14]], 11);
      ctx.shadowColor = '#0006';
      ctx.shadowBlur = 7 * m.k;
      ctx.shadowOffsetY = 6 * m.k;
      ctx.fillStyle = paper[i];
      ctx.fillRect(x, y, w, h);
      ctx.shadowColor = '#0000';
      poster(ctx, film, images.get(film), { x: x + 8, y: y + 8, w: w - 16, h: ph }, 0);
      dashes(ctx, x, y + ph + 14, x + w, y + ph + 14, `${INK}88`);
      const low = h - ph - 18, sub = size * 0.82, t = titled && fitTitle(ctx, film.title, w - 14, low - sub - 6, size);
      const tall = t ? titleHeight(t) : 0, top = y + ph + 18 + (low - tall - sub - 4) / 2;
      if (t) drawTitle(ctx, t, x + w / 2, top, w - 14, INK, 'center');
      text(ctx, [film.day, m.ratings && starText(film.rating)].filter(Boolean).join(' · '), x + w / 2, top + tall + sub,
        { size: sub, color: INK, align: 'center', max: w - 10 });
      ctx.restore();
      if (!m.noTape) turned(ctx, x + w / 2, y, jitter(m.seed, i, 9.7) * 8, () => { ctx.fillStyle = '#b9bdc488'; ctx.fillRect(x + w / 2 - 30, y - 12, 60, 24); });
    });
  });
}

// A moviegoer card: one stamp per film, always with a few slots still waiting.
function card(ctx, m, images, box) {
  const n = m.films.length, paper = store[m.theme].paper;
  const W = box.w - 60, H = box.h - 200;
  let best = { d: 0 };
  for (let cols = 3; cols <= 10; cols++) {
    const rows = Math.ceil((n + 3) / cols), cw = W / cols, ch = H / rows;
    const label = m.titles === false ? (m.ratings ? 36 : 10) : Math.min(82, Math.max(44, ch * 0.4)), d = Math.min(cw - 14, ch - label);
    if (d > best.d) best = { d, cols, rows, cw, ch, label };
  }
  const { d, cols, rows, cw, ch, label } = best, used = d + label, y0 = box.y + 170 + (H - rows * ch) / 2;

  ctx.fillStyle = paper;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  const left = box.x + 40, right = box.x + box.w - 40;
  text(ctx, 'LOYALTY CARD', left, box.y + 76, { size: 56, family: tall, weight: 400, color: CARD_INK });
  ctx.fillStyle = CARD_INK;
  ctx.fillRect(left, box.y + 88, right - left, 4);
  // The two handwritten lines. With the username switched off, its line stays blank.
  const mid = (left + right) / 2;
  for (const [name, value, from, to] of [['NAME', m.username ?? '', left, mid - 12], ['MONTH', `${m.month} ${m.year}`, mid + 12, right]]) {
    text(ctx, name, from, box.y + 148, { size: 32, color: CARD_INK });
    const start = from + ctx.measureText(name).width + 18;
    dashes(ctx, start, box.y + 156, to, box.y + 156, CARD_INK);
    if (value) text(ctx, value, start + 14, box.y + 146, { size: 56, family: hand, color: '#1d3a8a', max: to - start - 14 });
  }

  for (let i = 0; i < rows * cols; i++) {
    const film = m.films[i], x = box.x + 30 + (i % cols) * cw + cw / 2, y = y0 + Math.floor(i / cols) * ch + (ch - used) / 2 + d / 2;
    ctx.save();
    ctx.lineWidth = 4;
    ctx.beginPath();
    if (!film) {
      ctx.setLineDash([12, 9]);
      ctx.strokeStyle = `${CARD_INK}66`;
      ctx.arc(x, y, d / 2 - 2, 0, Math.PI * 2);
      ctx.stroke();
      const last = i === rows * cols - 1;
      text(ctx, last ? 'FREE' : i + 1, x, y + d * 0.12, { size: d * 0.34, family: tall, weight: 400, color: last ? CARD_INK : `${CARD_INK}88`, align: 'center', max: d - 12 });
      ctx.restore();
      continue;
    }
    const cx = x + jitter(m.seed, i, 12.9) * 5, cy = y + jitter(m.seed, i, 78.2) * 5;
    turned(ctx, cx, cy, jitter(m.seed, i, 4.1) * 16, () => {
      ctx.globalAlpha = 0.94;
      ctx.strokeStyle = CARD_INK;
      ctx.arc(cx, cy, d / 2 - 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, d / 2 - 8, 0, Math.PI * 2);
      ctx.clip();
      // Kept to the top of the poster, where the faces usually are.
      const side = d - 16;
      poster(ctx, film, images.get(film), { x: cx - side / 2, y: cy - side / 2, w: side, h: side }, 0, 0);
    });
    ctx.restore();
    const size = Math.max(16, Math.min(28, cw / 7)), sub = size * 0.85;
    const t = m.titles !== false && fitTitle(ctx, film.title, cw - 8, label - sub - 10, size);
    if (t) drawTitle(ctx, t, x, y + d / 2 + 8, cw - 8, CARD_INK, 'center');
    if (m.ratings) text(ctx, starText(film.rating), x, y + d / 2 + 8 + (t ? titleHeight(t) : 0) + sub, { size: sub, color: '#a8231f', align: 'center', max: cw - 4 });
  }
}

// The favorite on gold, with everyone else's tickets piled below.
function golden(ctx, m, images, box) {
  const fav = m.films.includes(m.favorite) ? m.favorite : null;
  const rest = m.films.filter(f => f !== fav), post = m.size !== 'story', fh = fav ? (post ? 330 : 460) : -24;
  if (fav) gold(ctx, m, images, fav, { ...box, h: fh });
  const n = rest.length;
  if (!n) return;
  const cols = n > 18 ? 3 : 2, per = Math.ceil(n / cols), g = 20, w = (box.w - g * (cols - 1)) / cols;
  const top = box.y + fh + 24, space = box.h - fh - 24;
  const h = Math.min(190, space / (per * 0.86 + 0.14)), step = Math.min(h * 0.86, (space - h) / Math.max(1, per - 1));
  const paper = colours(n, cols, m.seed), size = Math.max(17, Math.min(30, step * 0.3)), r = Math.max(9, h * 0.11);
  const stub = r + (cols === 3 ? 24 : 44);
  rest.forEach((film, i) => {
    const x = box.x + Math.floor(i / per) * (w + g), y = top + (i % per) * step;
    const ph = h - 14, pw = Math.round(ph * 0.66), left = x + r + pw + 12, width = x + w - stub - 8 - left;
    turned(ctx, x + w / 2, y + h / 2, ((i % per) % 2 ? 1 : -1) * (cols === 3 ? 0.9 : 1.1), () => {
      const spots = [[x, y + h / 2], [x + w, y + h / 2]];
      // Shadow on the ticket underneath.
      ctx.save();
      ctx.translate(0, -4);
      bitten(ctx, x, y, w, h, spots, r);
      ctx.fillStyle = '#0005';
      ctx.fillRect(x, y, w, h);
      ctx.restore();
      ctx.save();
      bitten(ctx, x, y, w, h, spots, r);
      ctx.fillStyle = paper[i];
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = CREAM;
      ctx.fillRect(x + w - stub, y, stub, h);
      dashes(ctx, x + w - stub, y, x + w - stub, y + h, INK, 4);
      poster(ctx, film, images.get(film), { x: x + r, y: y + 7, w: pw, h: ph }, 0);
      // Name and stars stay in the top part, which the next ticket does not cover.
      const sub = size * 0.8, t = fitTitle(ctx, film.title, width, step - sub - 10, size);
      const y0 = y + (step - titleHeight(t) - (m.ratings ? sub : 0)) / 2;
      drawTitle(ctx, t, left, y0, width, INK);
      if (m.ratings) text(ctx, starText(film.rating), left, y0 + titleHeight(t) + sub * 0.9, { size: sub, color: INK });
      text(ctx, film.day, x + w - stub / 2 - r / 4, y + step / 2 + size * 0.35, { size, family: tall, weight: 400, color: INK, align: 'center' });
      ctx.restore();
    });
  });
}

function gold(ctx, m, images, film, { x, y, w, h }) {
  const ink = '#3a2600', post = m.size !== 'story';
  ctx.save();
  bitten(ctx, x, y, w, h, [[x, y + h / 2], [x + w, y + h / 2]], 26);
  const shine = ctx.createLinearGradient(x, y, x + w, y + h);
  [['#b9831f', 0], ['#ffe08a', 0.3], ['#e3ab3a', 0.52], ['#fff0b8', 0.72], ['#c28d26', 1]].forEach(([c, at]) => shine.addColorStop(at, c));
  ctx.fillStyle = shine;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 40, y + 18, w - 80, h - 36);
  ctx.strokeRect(x + 45, y + 23, w - 90, h - 46);
  const ph = h - 72, pw = Math.round(ph * 0.667);
  poster(ctx, film, images.get(film), { x: x + 56, y: y + 36, w: pw, h: ph }, 0);
  const left = x + 56 + pw + 28, width = x + w - 62 - left;
  font(ctx, 30, sans, 600);
  const review = m.review ? wrap(s => ctx.measureText(s).width, m.review, width, post ? 2 : 4) : [];
  const stars = m.ratings ? starText(film.rating) : '';
  // The title gets whatever the stars and review leave inside the border.
  const room = h - 100 - (stars ? 64 : 0) - review.length * 38;
  const t = fitTitle(ctx, film.title.toUpperCase(), width, room, post ? 66 : 92, { family: tall });
  let at = y + (h - 40 - titleHeight(t) - (stars ? 64 : 0) - review.length * 38) / 2;
  ctx.letterSpacing = '6px';
  text(ctx, 'GOLDEN TICKET', left, at + 26, { size: 30, color: ink, max: width });
  ctx.letterSpacing = '0px';
  drawTitle(ctx, t, left, at += 40, width, ink);
  at += titleHeight(t);
  if (stars) text(ctx, stars, left, (at += 64) - 14, { size: 46, color: ink });
  for (const line of review) text(ctx, line, left, (at += 38) - 8, { size: 30, weight: 600, color: ink, max: width });
  ctx.restore();
}

// Lays out tickets of one shape as large as they fit, centred, and draws each in its own w x h units.
function laid(ctx, films, box, w, h, maxCols, gap, draw) {
  const n = films.length;
  let fitted = { k: 0 };
  for (let cols = 1; cols <= maxCols; cols++) {
    const rows = Math.ceil(n / cols);
    const k = Math.min((box.w - gap * (cols - 1)) / cols / w, (box.h - gap * (rows - 1)) / rows / h);
    if (k > fitted.k) fitted = { k, cols, rows };
  }
  const { k, cols, rows } = fitted, top = box.y + (box.h - rows * h * k - (rows - 1) * gap) / 2;
  films.forEach((film, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols);
    ctx.save();
    ctx.translate(540 - (inRow * (w * k + gap) - gap) / 2 + (i % cols) * (w * k + gap), top + row * (h * k + gap));
    ctx.scale(k, k);
    draw(film, i, cols);
    ctx.restore();
  });
}
// A poster printed in black on the stock. Blend modes, because Safari has no canvas filter.
function inked(ctx, film, img, at, paper) {
  const fill = (mode, color) => {
    ctx.globalCompositeOperation = mode;
    ctx.fillStyle = color;
    ctx.fillRect(at.x, at.y, at.w, at.h);
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(at.x, at.y, at.w, at.h);
  ctx.clip();
  fill('source-over', '#fff');
  ctx.globalCompositeOperation = 'luminosity';
  poster(ctx, film, img, at, 0);
  fill('screen', '#505050'); // lifted, or dark posters print as a black block
  fill('multiply', paper);
  ctx.restore();
}
// One line, squeezed a little if need be; a long title takes two smaller ones.
function printedTitle(ctx, value, x, y, width, size) {
  const title = value.toUpperCase(), measure = t => ctx.measureText(t).width;
  font(ctx, size, tall, 400);
  const one = measure(title) <= width * 1.22, small = size * 0.8;
  if (!one) font(ctx, small, tall, 400);
  const lines = one ? [title] : wrap(measure, title, width, 2);
  lines.forEach((line, at) => text(ctx, line, x, y + (at - (lines.length - 1) / 2) * small * 0.96,
    { size: one ? size : small, family: tall, weight: 400, color: PRINT, align: 'center', max: width }));
  return lines.length;
}

// Old printed stock with the poster in black ink, each ticket a little crooked. Laid out in 168x54 units.
const printStock = ['#4f9a72', '#e79aa4', '#5f9fc4', '#f09a37', '#f1cf45', '#d9564a'];
const PRINT = '#15120f';
// The outline of an old admission ticket, each corner scooped out; inset draws the frame that follows it.
function scooped(ctx, inset, r) {
  const a = Math.asin(inset / r), dx = Math.sqrt(r * r - inset * inset), PI = Math.PI;
  ctx.beginPath();
  ctx.moveTo(-84 + dx, -27 + inset);
  ctx.arc(84, -27, r, PI - a, PI / 2 + a, true);
  ctx.arc(84, 27, r, -PI / 2 - a, -PI + a, true);
  ctx.arc(-84, 27, r, -a, -PI / 2 + a, true);
  ctx.arc(-84, -27, r, PI / 2 - a, a, true);
  ctx.closePath();
}
function printed(ctx, m, images, box) {
  const month = m.month.slice(0, 3).toUpperCase();
  laid(ctx, m.films, box, 168, 54, 4, m.films.length > 24 ? 10 : 16, (film, i) => {
    const paper = printStock[(i + m.seed) % 6];
    ctx.translate(84, 27);
    ctx.rotate(((i % 3) - 1) * 0.018);
    ctx.fillStyle = paper;
    scooped(ctx, 0, 9);
    ctx.fill();
    ctx.strokeStyle = PRINT;
    ctx.lineWidth = 1;
    scooped(ctx, 4.5, 12.5);
    ctx.stroke();
    // A stub at each end, numbered sideways. The number is decoration.
    const serial = String(4101 + i).padStart(6, '0');
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 67, -22.5);
      ctx.lineTo(side * 67, 22.5);
      ctx.stroke();
      ctx.save();
      ctx.translate(side * 73.5, 0);
      ctx.rotate(side * Math.PI / 2);
      text(ctx, serial, 0, 3, { size: 8.5, family: tall, weight: 400, color: PRINT, align: 'center', max: 30 });
      ctx.restore();
    }
    inked(ctx, film, images.get(film), { x: -63, y: -19, w: 25, h: 38 }, paper);
    if (m.titles === false) {
      text(ctx, `${month} ${film.day}`, 15, m.ratings ? -1 : 6, { size: 18, family: tall, weight: 400, color: PRINT, align: 'center' });
      if (m.ratings) text(ctx, starText(film.rating), 15, 15, { size: 11, color: PRINT, align: 'center' });
      return;
    }
    const two = printedTitle(ctx, film.title, 15, -8, 96, 14) > 1;
    text(ctx, `${month} ${film.day} · SEAT F${i + 4}`, 15, two ? 10 : 7, { size: 7.5, weight: 600, color: PRINT, align: 'center', max: 96 });
    if (m.ratings) text(ctx, starText(film.rating), 15, 19, { size: 9, color: PRINT, align: 'center' });
  });
}

// Upright, with a tear-off stub for the day. Laid out in 80x113 units.
function upright(ctx, m, images, box) {
  const month = m.month.slice(0, 3).toUpperCase(), n = m.films.length;
  let paper;
  laid(ctx, m.films, box, 80, 113, 10, n > 24 ? 9 : 12, (film, i, cols) => {
    paper ??= colours(n, cols, m.seed);
    ctx.save();
    bitten(ctx, 0, 0, 80, 113, [[0, 89], [80, 89]], 5);
    ctx.fillStyle = paper[i];
    ctx.fillRect(0, 0, 80, 113);
    ctx.strokeStyle = PRINT;
    ctx.lineWidth = 1;
    ctx.strokeRect(4, 4, 72, 80);
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(5, 89);
    ctx.lineTo(75, 89);
    ctx.stroke();
    ctx.setLineDash([]);
    const titled = m.titles !== false;
    inked(ctx, film, images.get(film), titled ? { x: 20, y: 8, w: 40, h: 52 } : { x: 16, y: 8, w: 48, h: 72 }, paper[i]);
    if (titled) printedTitle(ctx, film.title, 40, 75, 66, 11);
    text(ctx, film.day, 8, 108, { size: 19, family: tall, weight: 400, color: PRINT });
    text(ctx, month, 72, 100, { size: 9, color: PRINT, align: 'right' });
    if (m.ratings) text(ctx, starText(film.rating), 72, 109, { size: 8, color: PRINT, align: 'right', max: 46 });
    ctx.restore();
  });
}

const DRAW = { roll, stubs, card, golden, printed, upright, ...STORE_DRAW };

// Views carry the day of the watch and keep a link back to the film.
const views = (films, images) => {
  const view = films.map(film => Object.assign(Object.create(film), { day: Number(film.watchedDate.slice(8, 10)), source: film }));
  return [view, new Map(view.map(v => [v, images.get(v.source)]))];
};
function fours(ctx, m, images) {
  const [view, art] = views(m.films, images), k = (m.scale ?? SCALE) / SCALE;
  drawFours(ctx, { ...m, films: view }, art, (rest, box, most, minRows) => {
    ({ sans, tall } = faces.office);
    ctx.save();
    ctx.scale(1 / 3, 1 / 3);
    stubs(ctx, { ...m, films: rest, k, titles: false, noTape: true, max: most * 3, minRows }, art, { x: box.x * 3, y: box.y * 3, w: box.w * 3, h: box.h * 3 });
    ctx.restore();
  });
}

// m is what drawGrid takes, plus seed (the colour shuffle). Each film needs watchedDate.
export function drawTickets(ctx, m, images) {
  if (m.layout in FOURS) return fours(ctx, m, images);
  if (m.layout in CINEMA_LAYOUTS) return drawCinema(ctx, m, images);
  if (m.layout in MODERN_LAYOUTS) return drawCinema(ctx, m, images, MODERN_DRAW[m.layout], MODERN_FACE);
  const video = inStore(m.layout), c = (video ? store : themes)[m.theme], H = SIZES[m.size] * SCALE, edge = m.size === 'story' ? 135 : 44; // D-36
  const k = (m.scale ?? SCALE) / SCALE;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.textBaseline = 'alphabetic';
  ({ sans, tall } = faces[video ? 'store' : 'office']);
  // The store's shelving layouts stand on its carpet, against its wall.
  const floored = m.layout === 'rack' || m.layout === 'aisles';
  ctx.fillStyle = floored ? (m.theme === 'light' ? '#f6ecd2' : '#0b1030') : c.bg;
  ctx.fillRect(0, 0, 1080, H);
  if (floored) carpet(ctx, H - edge - 66, H - Math.round(edge * 0.15) * 3, m.theme === 'light');
  // Video store stripes, like an old tape sleeve, above the title and under the footer.
  if (video) ['#f2b632', '#ee7b30', '#d8402f'].forEach((color, i) => {
    const band = Math.round(edge * 0.15);
    ctx.fillStyle = color;
    ctx.fillRect(0, band * (i + 1), 1080, band);
    ctx.fillRect(0, H - band * (4 - i), 1080, band);
  });

  const numbers = [m.count, m.ratings && m.average && `average ${m.average} of 5`, m.pageCount > 1 && `${m.page}/${m.pageCount}`].filter(Boolean).join(' · ');
  text(ctx, `${m.month} ${m.year} Recap`.toUpperCase(), 540, edge + 96, { size: video ? 84 : 112, family: tall, weight: 400, color: c.fg, align: 'center', max: 1000 });
  const print = video ? { family: small, weight: 700 } : {};
  text(ctx, numbers, 540, edge + 160, { ...print, size: video ? 36 : 44, color: c.fg, align: 'center', max: 1000 });
  const foot = H - edge - 8, address = 'filmrolld.pages.dev', footInk = floored ? '#fff' : c.fg;
  // The loyalty card has the name written on it.
  const name = m.layout === 'card' ? null : m.username;
  if (name) text(ctx, name, 40, foot, { ...print, size: video ? 34 : 40, color: footInk, max: 500 });
  text(ctx, address, name || m.layout === 'card' ? 1040 : 540, foot, { ...print, size: video ? 34 : 40, color: footInk, align: name || m.layout === 'card' ? 'right' : 'center' });

  const [view, art] = views(m.films, images);
  const colors = { bg: c.bg, paper: c.paper, star: m.theme === 'dark' ? '#f2b632' : '#a8231f' };
  DRAW[m.layout](ctx, { ...m, ...colors, k, films: view, favorite: view.find(v => v.source === m.favorite) }, art, { x: 40, y: edge + 200, w: 1000, h: H - edge * 2 - 270 });
}
