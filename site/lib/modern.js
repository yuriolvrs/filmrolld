// The modern ticket images (D-62). Drawn like the cinema ones, in a 360-wide space. Dark and light
// change the background; the tickets keep their colour.
import { wrap, poster } from './grid.js';
import { tall, sans, say, box, round, stars, header, footer } from './cinema.js';

export const MODERN_LAYOUTS = { pass: 'Poster pass', punched: 'Punched poster', wide: 'Black wide', black: 'Black upright', white: 'White upright' };
const barlow = "'Barlow Condensed', 'Libre Franklin', sans-serif";
export const MODERN_FACE = { tall: barlow, tallWeight: 700, sans: barlow, weight: 600, title: 1 };

const backgrounds = { dark: ['#2a2d35', '#fff', '#b9bfca'], light: ['#dfe3ea', '#10131a', '#4d5564'] };
const day = (m, film) => `${m.month.slice(0, 3).toUpperCase()} ${Number(film.watchedDate.slice(8, 10))}`;

function notch(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
function tear(ctx, x1, y1, x2, y2, color) {
  ctx.setLineDash([3, 4]);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
}
// Decoration only: these do not scan.
function barcode(ctx, x, y, width, height, seed, color, upright) {
  for (let at = 0, n = 0; at < width - 2; n++) {
    const bar = [1, 2.4, 1, 1, 1.8, 1][(n * 5 + seed) % 6];
    if (upright) box(ctx, x, y + at, height, bar, color);
    else box(ctx, x + at, y, bar, height, color);
    at += bar + 1;
  }
}

// Lays out n tickets of one shape as large as they fit, centred, and draws each in its own w x h units.
function tickets(ctx, films, area, w, h, maxCols, draw) {
  const gap = films.length > 24 ? 3 : 4, n = films.length;
  let fitted = { k: 0 };
  for (let cols = 1; cols <= maxCols; cols++) {
    const rows = Math.ceil(n / cols);
    const k = Math.min((area.w - gap * (cols - 1)) / cols / w, (area.h - gap * (rows - 1)) / rows / h);
    if (k > fitted.k) fitted = { k, cols, rows };
  }
  const { k, cols, rows } = fitted, top = area.y + (area.h - rows * h * k - (rows - 1) * gap) / 2;
  films.forEach((film, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols);
    ctx.save();
    ctx.translate(180 - (inRow * (w * k + gap) - gap) / 2 + (i % cols) * (w * k + gap), top + row * (h * k + gap));
    ctx.scale(k, k);
    draw(film, i);
    ctx.restore();
  });
}

function page(ctx, m, { H, T, B, light }, colors = backgrounds[light ? 'light' : 'dark']) {
  const [bg, ink, soft] = colors;
  box(ctx, 0, 0, 360, H, bg);
  header(ctx, m, T + 31, 34, ink, soft);
  footer(ctx, m, B - 5, ink, soft);
  return { bg, area: { x: 10, y: T + 59, w: 340, h: B - T - 82 } };
}

// Sideways black tickets with the whole poster and the day on the stub.
function wide(ctx, m, images, frame) {
  const { bg, area } = page(ctx, m, frame);
  const titled = m.titles !== false, w = titled ? 168 : 122, cut = w - 30;
  tickets(ctx, m.films, area, w, 54, titled ? 4 : 5, (film, i) => {
    box(ctx, 0, 0, w, 54, '#050506');
    poster(ctx, film, images.get(film), { x: 4, y: 4, w: 31, h: 46 }, 0);
    if (titled) {
      const lines = title(ctx, film.title, 93, 12);
      lines.forEach((line, n) => say(ctx, line, 41, (lines.length > 1 ? 18 : 23) + n * 12, 12, '#fff', { align: 'left', max: 93 }));
      if (stars(m, film)) say(ctx, stars(m, film), 41, 44, 9, '#fff', { align: 'left' });
    } else if (stars(m, film)) say(ctx, stars(m, film), (35 + cut) / 2, 31, 12, '#fff', { max: cut - 41 });
    tear(ctx, cut, 3, cut, 51, '#fff8');
    notch(ctx, cut, 0, 4, bg);
    notch(ctx, cut, 54, 4, bg);
    say(ctx, String(Number(film.watchedDate.slice(8, 10))), cut + 15, 20, 17, '#fff', { family: tall });
    barcode(ctx, cut + 7, 26, 22, 16, i, '#fff', true);
  });
}

// Two lines at most, without a short word alone on the second.
function title(ctx, value, width, size) {
  ctx.font = `600 ${size}px ${sans}`;
  const lines = wrap(t => ctx.measureText(t).width, value, width, 2);
  if (lines[1]?.length < 5 && lines[0].includes(' ')) {
    const first = lines[0].split(' ');
    lines[1] = `${first.pop()} ${lines[1]}`;
    lines[0] = first.join(' ');
  }
  return lines;
}

// Upright tickets; black and white are the same ticket in two stocks.
const upright = ([card, ink, date, dash]) => (ctx, m, images, frame) => {
  const { bg, area } = page(ctx, m, frame);
  // Without titles the poster takes their space, on a slightly narrower ticket.
  const titled = m.titles !== false, w = titled ? 80 : 72;
  tickets(ctx, m.films, area, w, 113, 10, (film, i) => {
    round(ctx, 0, 0, w, 113, 4, card);
    poster(ctx, film, images.get(film), titled ? { x: 18, y: 4, w: 44, h: 66 } : { x: 8, y: 4, w: 56, h: 84 }, 0);
    if (titled) {
      const lines = title(ctx, film.title.toUpperCase(), 76, 10);
      lines.forEach((line, n) => say(ctx, line, 40, (lines.length > 1 ? 79 : 83) + n * 9.5, 10, ink, { max: 76 }));
    }
    notch(ctx, 0, 92, 4, bg);
    notch(ctx, w, 92, 4, bg);
    tear(ctx, 6, 92, w - 6, 92, dash);
    if (stars(m, film)) say(ctx, stars(m, film), 7, 100, 8, ink, { align: 'left', max: w - 40 });
    say(ctx, day(m, film), w - 7, 100, 9, date, { align: 'right' });
    barcode(ctx, 7, 103, w - 14, 7, i, ink);
  });
};

// A title over the foot of a poster that ends at `bottom`, on a shade so it reads.
function posterTitle(ctx, film, x, width, bottom) {
  const shade = ctx.createLinearGradient(0, bottom - 34, 0, bottom);
  shade.addColorStop(0, '#0000');
  shade.addColorStop(1, '#000f');
  box(ctx, x, bottom - 34, width, 34, shade);
  const lines = title(ctx, film.title.toUpperCase(), width - 3, 7);
  lines.forEach((line, n) => say(ctx, line, 26, bottom - 3 - (lines.length - 1 - n) * 7.5, 7, '#fff', { family: tall, max: width - 3 }));
}

// The poster is the ticket, with the diary on a torn-off stub.
function pass(ctx, m, images, frame) {
  const { bg, area } = page(ctx, m, frame);
  tickets(ctx, m.films, area, 52, 150, 10, (film, i) => {
    round(ctx, 0, 0, 52, 150, 3, '#17191f');
    poster(ctx, film, images.get(film), { x: 0, y: 0, w: 52, h: 114 }, 0);
    if (m.titles) posterTitle(ctx, film, 0, 52, 114);
    notch(ctx, 0, 114, 3, bg);
    notch(ctx, 52, 114, 3, bg);
    tear(ctx, 5, 114, 47, 114, '#fff9');
    round(ctx, 4, 117, 44, 30, 3, '#f6dede');
    barcode(ctx, 9, 120, 34, 10, i, '#111');
    const [month, date] = day(m, film).split(' ');
    const facts = [[month, date], ...(m.ratings ? [['STARS', film.rating ? String(film.rating) : '-']] : []), ['NO.', String(i + 1)]];
    facts.forEach(([label, value], n) => {
      const x = 4 + 44 * (n + 0.5) / facts.length;
      say(ctx, label, x, 136.8, 4.6, '#444');
      say(ctx, value, x, 144.6, 8, '#111', { family: tall });
    });
  });
}

// A black ticket with punched ends around the poster. Titles go on it only when asked for.
function punched(ctx, m, images, frame) {
  const { bg, area } = page(ctx, m, frame);
  tickets(ctx, m.films, area, 52, 114, 10, (film, i) => {
    box(ctx, 0, 0, 52, 114, '#050506');
    poster(ctx, film, images.get(film), { x: 3, y: 6, w: 46, h: 80 }, 0);
    if (m.titles) posterTitle(ctx, film, 3, 46, 86);
    notch(ctx, 0, 89, 4, bg);
    notch(ctx, 52, 89, 4, bg);
    tear(ctx, 6, 89, 46, 89, '#fff9');
    for (let x = 52 / 12; x < 52; x += 52 / 6) {
      notch(ctx, x, 0, 2.6, bg);
      notch(ctx, x, 114, 2.6, bg);
    }
    barcode(ctx, 6, 93, 40, 11, i, '#fff');
    say(ctx, [day(m, film), stars(m, film)].filter(Boolean).join('  '), 26, 109.5, 6, '#fff', { max: 44 });
  });
}

export const MODERN_DRAW = {
  pass,
  punched,
  wide,
  black: upright(['#050506', '#fff', '#9aa0ac', '#fff6']),
  white: upright(['#fff', '#10131a', '#6b7383', '#aab2c0']),
};
