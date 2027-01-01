// The video store images besides the loyalty card (D-56, D-57). Drawn in the same 1080-wide space as tickets.js,
// which paints the background, title and footer and then hands over a box.
import { starText, wrap, poster } from './grid.js';

const head = "'Righteous', 'Libre Franklin', sans-serif", body = "'Saira Condensed', 'Libre Franklin', sans-serif";
const marker = "'Patrick Hand', cursive";
const saira = body;
const NAVY = '#14225c', CREAM = '#f6ecd2', RED = '#a8231f', YELLOW = '#f2b632';
const stripes = [YELLOW, '#ee7b30', '#d8402f', '#3f8fb0', '#7d6bb0'];

function text(ctx, value, x, y, size, { family = body, weight = 700, color = CREAM, align = 'left', max } = {}) {
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  if (!/^★*½$/.test(value)) return void ctx.fillText(value, x, y, max);
  // A small "½" is unreadable, so a half is drawn as a star outline filled on the left.
  const full = value.slice(0, -1), before = ctx.measureText(full).width, star = ctx.measureText('★').width;
  const k = max ? Math.min(1, max / (before + star)) : 1;
  ctx.save();
  ctx.translate(x - (before + star) * k * ({ center: 0.5, right: 1 }[align] ?? 0), y);
  ctx.scale(k, 1);
  ctx.textAlign = 'left';
  ctx.fillText(full, 0, 0);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, size * 0.06);
  ctx.strokeText('★', before, 0);
  ctx.beginPath();
  ctx.rect(before, -size * 1.2, star / 2, size * 1.6);
  ctx.clip();
  ctx.fillText('★', before, 0);
  ctx.restore();
}
const box = (ctx, x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
function shape(ctx, points, color) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}
// Wrapped to the width, at most `lines` lines. Returns how many it took.
function paragraph(ctx, value, x, y, width, size, lines, opts) {
  ctx.font = `${opts.weight ?? 700} ${size}px ${opts.family ?? body}`;
  const all = wrap(t => ctx.measureText(t).width, value, width, lines);
  all.forEach((line, i) => text(ctx, line, x, y + i * size * 1.05, size, { ...opts, max: width }));
  return all.length;
}

// A keep case turned a little: the sleeve wraps round a thin spine, black plastic on the other edges.
function dvd(ctx, film, img, x, y, w, h) {
  const spine = w * 0.045, skew = spine * 0.55, t = Math.max(2, w * 0.035), front = x + spine;
  const outline = [[x, y + skew], [front, y], [x + w, y], [x + w, y + h], [front, y + h], [x, y + h - skew]];
  shape(ctx, outline, '#0a0a0e');
  ctx.strokeStyle = '#8b8b9c';
  ctx.lineWidth = Math.max(1.2, w * 0.01);
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  [[x, y + skew + t], [front, y + t], [front, y + h - t], [x, y + h - skew - t]].forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.closePath();
  ctx.clip();
  if (img) ctx.drawImage(img, 0, 0, img.width * 0.08, img.height, x, y, spine, h);
  else box(ctx, x, y, spine, h, '#242b33');
  box(ctx, x, y, spine, h, '#0008');
  ctx.translate(x + spine / 2, y + h / 2);
  ctx.rotate(-Math.PI / 2);
  text(ctx, film.title.toUpperCase(), 0, spine * 0.32, spine * 0.9, { color: '#fff', align: 'center', max: h * 0.86 });
  ctx.restore();
  poster(ctx, film, img, { x: front, y: y + t, w: w - spine - t, h: h - t * 2 }, 0);
  box(ctx, front, y + t, Math.max(1, w * 0.012), h - t * 2, '#ffffff55');
  const shine = ctx.createLinearGradient(x, y, x + w, y + h * 0.7);
  [[0, '#fff0'], [0.42, '#fff0'], [0.43, '#ffffff26'], [0.6, '#ffffff06'], [0.61, '#fff0']].forEach(([at, c]) => shine.addColorStop(at, c));
  ctx.fillStyle = shine;
  ctx.fillRect(front, y + t, w - spine - t, h - t * 2);
}

// A sticker burst or round price sticker.
// How far each inner side wall of a shelf shows.
const WALL = 13;
function dot(ctx, x, y, r, points, color) {
  if (points) return shape(ctx, Array.from({ length: points * 2 }, (_, i) => {
    const a = i * Math.PI / points, d = i % 2 ? r * 0.8 : r;
    return [x + Math.cos(a) * d, y + Math.sin(a) * d];
  }), color);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

// The round yellow star sticker, stuck on a little crooked.
export function sticker(ctx, cx, cy, s, rating, i) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((i % 2 ? 1 : -1) * 0.14);
  dot(ctx, 0, 0, s * 0.62, 0, YELLOW);
  text(ctx, String(rating), 0, s * 0.18, s * 0.6, { family: head, weight: 400, color: NAVY, align: 'center' });
  text(ctx, 'STARS', 0, s * 0.44, s * 0.24, { color: NAVY, align: 'center' });
  ctx.restore();
}
// A case facing out: the sleeve in its clear plastic clamshell, with the light catching one corner.
function clamshell(ctx, film, img, x, floor, w) {
  const h = w * 1.5, y = floor - h - 2.4;
  box(ctx, x - 2.4, y - 2.4, w + 4.8, h + 4.8, '#e9edf5');
  poster(ctx, film, img, { x, y, w, h }, 0);
  shape(ctx, [[x, y], [x + w * 0.55, y], [x, y + h * 0.62]], '#ffffff17');
}
// Dim, so the filler never competes with the month's films.
const spine = ['#08080b', '#4c1a17', '#4a4638', '#132c55', '#08080b', '#54410f'];
// Room left on a shelf holds tapes turned spine out, as it would in the store.
function spines(ctx, from, to, floor, h, seed) {
  for (let k = 0, x = from; x < to - 12; k++) {
    const w = 13 + (k * 7 + seed) % 3 * 3, tall = h - (k * 5 + seed * 3) % 5 * 3;
    box(ctx, x, floor - tall, w - 2, tall, spine[(k + seed * 2) % spine.length]);
    box(ctx, x + 3, floor - tall * 0.72, w - 8, tall * 0.42, '#ffffff1a');
    x += w;
  }
}
// A painted upright, lighter down its middle.
function panel(ctx, x, y, w, h) {
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#14339a');
  g.addColorStop(0.5, '#2b5cd8');
  g.addColorStop(1, '#122c85');
  box(ctx, x, y, w, h, g);
}
function shade(ctx, x, y, w, h) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#000b');
  g.addColorStop(1, '#0000');
  box(ctx, x, y, w, h, g);
}
// The store carpet, from `floor` down to the stripes.
export function carpet(ctx, floor, bottom, light) {
  box(ctx, 0, floor, 1080, bottom - floor, light ? '#26345e' : '#070a1c');
  for (let k = 0; k < 220; k++) box(ctx, (k * 161.1) % 1080, floor + (k * 87.9) % Math.max(1, bottom - floor - 3), 4, 3, k % 3 ? '#ffffff22' : '#f2b63255');
}

// A rental store's own unit: blue painted panels, thin yellow boards, two bays, cases side by side, a sign on top.
// m: films, ratings, titles, max (the widest a case may be). A short month makes a shorter unit that stays on the floor.
// A shelf board seen from a little above. Call before the cases: the two inner side walls, then the top of the board.
function ledge(ctx, x0, wide, floor, roof) {
  const lo = x0 + WALL, hi = x0 + wide - WALL;
  shape(ctx, [[x0, roof], [lo, roof + 9], [lo, floor - 9], [x0, floor + 5]], '#2b49a8');
  shape(ctx, [[x0 + wide, roof], [hi, roof + 9], [hi, floor - 9], [x0 + wide, floor + 5]], '#233c8c');
  for (const x of [lo, hi]) box(ctx, x - 1, roof + 9, 2, floor - roof - 18, '#00000055');
  shape(ctx, [[lo, floor - 9], [hi, floor - 9], [x0 + wide, floor + 5], [x0, floor + 5]], '#ffe873');
}
// The board's front edge and the shadow under it. Call after the cases.
function lip(ctx, x0, wide, floor, strip) {
  box(ctx, x0, floor + 5, wide, 2, '#fff9cf');
  box(ctx, x0, floor + 7, wide, strip - 12, '#f2b800');
  box(ctx, x0, floor + strip - 5, wide, 5, '#8a6600');
  box(ctx, x0, floor + strip, wide, 9, '#00000070');
}
// The two sides run down to the carpet, with a kick plate set back between them.
function plinth(ctx, x, wide, side, foot, deep) {
  box(ctx, x - 6, foot + deep - 2, wide + 12, 9, '#00000080');
  box(ctx, x + side, foot, wide - side * 2, deep - 5, '#0f2266');
  box(ctx, x + side, foot, wide - side * 2, 9, '#00000066');
  box(ctx, x + side, foot - 2, wide - side * 2, 6, '#2b55d0');
  for (const at of [x, x + wide - side]) panel(ctx, at, foot - 2, side, deep + 2);
}
// A blue header board that stops at the side posts, with the store stripes beside the words.
function header(ctx, words, x, y, wide, size) {
  box(ctx, x, y, wide, 54, '#1c46b8');
  box(ctx, x, y, wide, 4, '#2b55d0');
  const cx = x + wide / 2;
  ctx.font = `400 ${size}px ${head}`;
  const half = Math.min(ctx.measureText(words).width, wide - 40) / 2 + 30;
  text(ctx, words, cx, y + 27 + size * 0.35, size, { family: head, weight: 400, color: CREAM, align: 'center', max: wide - 40 });
  ['#f2b632', '#ee7b30', '#d8402f'].forEach((color, i) => {
    for (const from of [x + 16, cx + half]) if (wide / 2 - half - 16 > 20) box(ctx, from, y + 21 + i * 4, wide / 2 - half - 16, 4, color);
  });
}

export function unit(ctx, m, images, at) {
  const { films } = m, side = 24, mid = 18, sign = 60, base = 30;
  const bay = (at.w - side * 2 - mid) / 2, room = at.h - sign - base;
  const fit = strip => {
    let best = { w: 0, cols: 2, rows: m.minRows ?? 2 };
    for (let cols = 2; cols <= 10; cols++) {
      const rows = Math.max(m.minRows ?? 2, Math.ceil(films.length / (cols * 2)));
      const w = Math.min((bay - 9 - WALL * 2) / cols - 4.5, (room / rows - strip - 6) / 1.5, m.max ?? Infinity);
      if (w > best.w) best = { w, cols, rows };
    }
    return best;
  };
  // Under 100 wide a name is too small to read, so the board thins and the cases take the room (as in Aisles).
  const readable = fit(36).w >= 100, named = readable && m.titles !== false, strip = named ? 36 : 24;
  m.onNames?.(readable); // the app hides its titles switch when no name fits
  const { w, cols, rows } = fit(strip), h = w * 1.5, slot = (bay - WALL * 2) / cols;
  const tier = Math.min(room / rows, h + strip + 36), bodyH = rows * tier, top = at.y + room - bodyH, body = top + sign;
  box(ctx, at.x, body - 12, at.w, bodyH + 12, '#1c46b8');
  const bays = [at.x + side, at.x + side + bay + mid];
  for (const x of bays) box(ctx, x, body, bay, bodyH, '#111d4e');
  // Drawn after the cases so the next one does not cover them, and before the posts, which do.
  const stickers = [];
  for (let r = 0; r < rows; r++) {
    const floor = body + (r + 1) * tier - strip;
    // A short row is split between the two shelves and centred on each, so neither looks empty.
    const first = r * cols * 2, held = films.slice(first, first + cols * 2), half = Math.ceil(held.length / 2);
    const short = held.length < cols * 2;
    bays.forEach((x0, b) => {
      const lo = x0 + WALL, hi = x0 + bay - WALL;
      const mine = !short ? held.slice(b * cols, (b + 1) * cols) : b ? held.slice(half) : held.slice(0, half);
      const start = lo + (cols - mine.length) * slot / 2, end = start + mine.length * slot;
      shade(ctx, x0, floor - tier + strip, bay, 27);
      if (!mine.length) spines(ctx, lo, hi, floor, h, b);
      else if (start > lo) {
        spines(ctx, lo, start, floor, h, b);
        spines(ctx, end, hi, floor, h, b + 1);
      }
      ledge(ctx, x0, bay, floor, floor - tier + strip);
      for (let c = 0; c < mine.length; c++) box(ctx, start + c * slot + (slot - w) / 2 - 4, floor - 2, w + 10, 5, '#00000059');
      mine.forEach((film, c) => clamshell(ctx, film, images.get(film), start + c * slot + (slot - w) / 2, floor, w));
      lip(ctx, x0, bay, floor, strip);
      mine.forEach((film, c) => {
        const i = films.indexOf(film), cx = start + c * slot + slot / 2;
        if (named) {
          ctx.font = `700 15px ${saira}`;
          let title = film.title;
          while (title.length > 3 && ctx.measureText(title).width > slot - 9) title = `${title.slice(0, -2).trimEnd()}…`;
          text(ctx, title, cx, floor + 25, 15, { color: '#0a1440', align: 'center', max: slot - 6 });
        }
        const s = Math.max(21, w * 0.27), r = s * 0.62;
        // Stuck on the case: a post in front cuts it off, and it stays under the board above.
        if (m.ratings && film.rating) stickers.push([cx + w / 2 - r * 0.3, Math.max(floor - h + r * 0.45, floor - tier + strip + r + 1), s, film.rating, i]);
      });
    });
  }
  for (const one of stickers) sticker(ctx, ...one);
  for (const [x, wide] of [[at.x, side], [at.x + side + bay, mid], [at.x + at.w - side, side]]) panel(ctx, x, body - 12, wide, bodyH + 12);
  plinth(ctx, at.x, at.w, side, body + bodyH, base);
  header(ctx, 'FILMROLLD VIDEO', at.x + side, top - 2, at.w - side * 2, 40);
  // The posts reach a quarter of the way up the board.
  for (const x of [at.x, at.x + at.w - side]) {
    panel(ctx, x, top + 38, side, 16);
    box(ctx, x, top + 38, side, 4, '#3f6ae0');
  }
}
const rack = (ctx, m, images, at) => unit(ctx, m, images, { ...at, x: 40, w: 1000, h: at.h + 16 });

// The poster's most telling colour: the commonest one, with a bias towards the colourful.
const tints = new WeakMap();
function tint(img) {
  const plain = [110, 110, 125];
  if (!img) return plain;
  if (!tints.has(img)) {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 24;
      canvas.height = 36;
      const g = canvas.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, 24, 36);
      const d = g.getImageData(0, 0, 24, 36).data, bins = {};
      for (let i = 0; i < d.length; i += 4) {
        const px = [d[i], d[i + 1], d[i + 2]];
        const bin = bins[px.map(v => v >> 6).join()] ??= { n: 0, score: 0, sum: [0, 0, 0] };
        bin.n++;
        bin.score += 0.08 + (Math.max(...px) - Math.min(...px)) / 255;
        px.forEach((v, k) => { bin.sum[k] += v; });
      }
      const top = Object.values(bins).sort((a, b) => b.score - a.score)[0];
      tints.set(img, top.sum.map(v => Math.round(v / top.n)));
    } catch { return plain; }
  }
  return tints.get(img);
}

// Tape lettering by the film's first TMDB genre: [genre ids, font, weight, capitals].
const lettering = [
  [[28, 12, 10752, 10759], "'Anton', sans-serif", 400, true], // action, adventure, war
  [[878, 14, 10765], "'Orbitron', sans-serif", 700, true], // science fiction, fantasy
  [[16, 10751], "'Chewy', cursive", 400, false], // animation, family
  [[35], marker, 400, false], // comedy
  [[80, 53, 9648], "'Courier Prime', monospace", 700, false], // crime, thriller, mystery
  [[18, 36], "'Playfair Display', serif", 700, false], // drama, history
  [[10749], "'Dancing Script', cursive", 700, false], // romance
  [[27], "'Creepster', cursive", 400, false], // horror
  [[37], "'Rye', serif", 400, false], // western
];
export const lettersFor = genre => lettering.find(([ids]) => ids.includes(genre)) ?? [[], body, 600, false];

// Tape spines, each in its own film's colour.
function tapes(ctx, m, images, at) {
  const n = m.films.length, cols = n > 18 ? 2 : 1, per = Math.ceil(n / cols);
  const step = Math.min(108, at.h / per), h = step - 5, w = cols === 1 ? 920 : 498, top = at.y + (at.h - per * step) / 2;
  m.films.forEach((film, i) => {
    const x = (cols === 1 ? 80 : 36 + Math.floor(i / per) * 510) + [-9, 6, -3, 10, 0][i % 5];
    // Counted up from the bottom, so a shorter column sits on the same surface as its neighbour.
    const column = Math.floor(i / per), y = top + (per - Math.min(per, n - column * per) + i % per) * step;
    const rgb = tint(images.get(film)), on = (0.3 * rgb[0] + 0.59 * rgb[1] + 0.11 * rgb[2]) / 255 > 0.55 ? '#121212' : '#ffffff';
    box(ctx, x, y, w, h, '#c9d2e6');
    box(ctx, x + 2, y + 2, w - 4, h - 4, '#1a1a22');
    const edge = Math.max(3, h * 0.09), ix = x + edge, iw = w - edge * 2, iy = y + edge, ih = h - edge * 2;
    box(ctx, ix, iy, iw, ih, `rgb(${rgb})`);
    const tag = Math.max(36, ih * 0.9), size = Math.min(44, ih * 0.66);
    box(ctx, ix, iy, tag, ih, CREAM);
    text(ctx, String(film.day).padStart(2, '0'), ix + tag / 2, iy + ih / 2 + size * 0.3, size * 0.85, { family: head, weight: 400, color: NAVY, align: 'center' });
    box(ctx, ix + tag + 5, iy, 3, ih, on);
    const stars = m.ratings ? starText(film.rating) : '', starSize = Math.min(26, ih * 0.42);
    ctx.font = `700 ${starSize}px ${body}`;
    const taken = stars ? ctx.measureText(stars).width : 0;
    if (stars) text(ctx, stars, ix + iw - 10, iy + ih / 2 + starSize * 0.35, starSize, { color: on, align: 'right' });
    const [, family, weight, capitals] = lettersFor(film.genre);
    text(ctx, capitals ? film.title.toUpperCase() : film.title, ix + tag + 18, iy + ih / 2 + size * 0.34, size, { family, weight, color: on, max: iw - tag - taken - 38 });
    box(ctx, ix, iy, iw, ih * 0.22, '#ffffff1f');
  });
}

// Rentals are due on the last day of their month; every day after that is a late day.
export const daysLate = (year, month0, today) =>
  Math.max(0, Math.round((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(year, month0 + 1, 0)) / 864e5));

// The rental receipt off the counter, laid out like a real till slip.
function receipt(ctx, m, images, at) {
  const n = m.films.length, x = 140, w = 800, l = x + 46, r = x + w - 46;
  const cols = n > 22 ? 2 : 1, per = Math.ceil(n / cols), fixed = m.ratings ? 20 : 16;
  const lh = Math.min(46, (at.h - 40) / (fixed + per)), fs = lh * 0.76, till = "'Libre Franklin', sans-serif";
  const h = lh * (fixed + per) + 40, y = at.y + (at.h - h) / 2;
  box(ctx, x, y, w, h, '#f5f6f7');
  // Torn top and bottom edges, in the background colour.
  for (let i = x; i < x + w; i += 32) {
    shape(ctx, [[i, y], [i + 16, y + 14], [i + 32, y]], m.bg);
    shape(ctx, [[i, y + h], [i + 16, y + h - 14], [i + 32, y + h]], m.bg);
  }
  let line = y + 20 + lh * 0.75;
  const put = (value, px = 540, align = 'center', max = r - l, size = fs, row = line) =>
    text(ctx, value, px, row, size, { family: till, weight: 600, color: '#33313f', align, max });
  const next = (by = 1) => { line += lh * by; };
  const centred = value => { put(value); next(); };
  const row = (label, value) => { put(label, l, 'left'); put(value, r, 'right'); next(); };
  const stars = () => { ctx.font = `600 ${fs}px ${till}`; centred('*'.repeat(Math.floor((r - l) / ctx.measureText('*').width))); };
  const num = String(n).padStart(5, '0');
  put(`Receipt Number: ${m.year}-${num}`, r, 'right');
  next(1.3);
  centred('FILMROLLD VIDEO');
  centred(`RENTALS FOR ${m.month.toUpperCase()} ${m.year}`);
  stars();
  row('Store: 00001', 'Employee : 00004');
  stars();
  row('Balance          -', '$     0.00');
  const column = (r - l) / cols;
  m.films.forEach((film, i) => {
    const col = Math.floor(i / per), cx = l + col * column, cy = line + (i % per) * lh, size = cols === 2 ? fs * 0.82 : fs;
    const gap = col < cols - 1 ? 24 : 0, rating = m.ratings ? starText(film.rating) : '', starSize = cols === 2 ? size * 0.8 : size;
    ctx.font = `600 ${starSize}px ${till}`;
    const taken = rating ? Math.min(ctx.measureText(rating).width, column * 0.3) : 0;
    ctx.font = `600 ${size}px ${till}`;
    const room = column - gap - taken - 10;
    let name = film.title.toUpperCase();
    if (ctx.measureText(name).width > room) {
      while (name.length > 1 && ctx.measureText(`${name}...`).width > room) name = name.slice(0, -1).trimEnd();
      name += '...';
    }
    put(name, cx, 'left', room, size, cy);
    if (rating) put(rating, cx + column - gap, 'right', taken, starSize, cy);
  });
  next(per);
  put('---------', r, 'right');
  next();
  row('Films rented', String(n));
  if (m.ratings) {
    const rated = m.films.filter(f => f.rating), total = rated.reduce((sum, f) => sum + f.rating, 0);
    row('Total stars', String(total));
    put('=========', r, 'right');
    next();
    row('Average rating', rated.length ? (total / rated.length).toFixed(1) : '-');
  } else {
    put('=========', r, 'right');
    next();
  }
  const today = new Date(), late = daysLate(m.year, new Date(`${m.month} 1, ${m.year}`).getMonth(), today);
  row(late ? `Late fees (${late} ${late === 1 ? 'day' : 'days'})` : 'Late fees', `$ ${late.toFixed(2)}`);
  next(0.5);
  put(`Cust #: ${num}${m.year}`, l, 'left');
  next();
  put(`Name  : ${m.username?.toUpperCase() ?? '__________'}`, l, 'left');
  next(1.5);
  centred('Thank you for your visit.');
  centred('Be kind, rewind.');
  stars();
  centred(`00001-${num}-${String(today.getDate()).padStart(2, '0')}-${today.toLocaleDateString('en', { month: 'short' }).toUpperCase()}-${today.getFullYear()}`);
}

// A cardboard standee, turned the same way as the cases: thin card on a boxed base, with a sticker burst.
function standee(ctx, film, img, x, y, w, h) {
  const spine = w * 0.045, skew = spine * 0.55, sign = h * 0.13, base = y + h - sign, edge = w * 0.04;
  shape(ctx, [[x, y + skew], [x + spine, y], [x + spine, base + 4], [x, base + 4]], '#8a6038');
  box(ctx, x + spine, y, w - spine, base - y, '#fbf8ef');
  poster(ctx, film, img, { x: x + spine + edge, y: y + edge, w: w - spine - edge * 2, h: base - y - edge * 2 }, 0);
  shape(ctx, [[x - 12, base + skew], [x - 12 + spine, base], [x - 12 + spine, y + h], [x - 12, y + h - skew]], '#8e2a1f');
  box(ctx, x + spine - 12, base, w - spine + 22, sign, '#d8402f');
  text(ctx, 'NOW RENTING', x + spine / 2 + w / 2, base + sign * 0.68, sign * 0.52, { family: head, weight: 400, color: CREAM, align: 'center', max: w - spine });
  const r = w * 0.19, cx = x + w - r * 0.75, cy = y + r * 0.6;
  dot(ctx, cx, cy, r, 14, YELLOW);
  text(ctx, 'NEW', cx, cy - r * 0.02, r * 0.38, { family: head, weight: 400, color: NAVY, align: 'center' });
  text(ctx, 'ARRIVAL', cx, cy + r * 0.32, r * 0.27, { family: head, weight: 400, color: NAVY, align: 'center' });
}

// The favorite as a standee beside a staff pick card, the rest as cases below.
function pick(ctx, m, images, at) {
  const fav = m.films.includes(m.favorite) ? m.favorite : null, rest = m.films.filter(f => f !== fav);
  let top = at.y;
  if (fav) {
    const fh = { story: 560, post: 460, square: 340 }[m.size], pw = fh / 1.5, w = 1000 - pw - 30, inner = w - 56;
    standee(ctx, fav, images.get(fav), 50, at.y, pw, fh);
    ctx.save();
    ctx.translate(50 + pw + 30, at.y + 12);
    ctx.rotate(0.012);
    box(ctx, 0, 0, w, fh - 24, m.paper);
    box(ctx, 0, 0, w, 72, '#d8402f');
    text(ctx, 'STAFF PICK', w / 2, 53, 48, { family: head, weight: 400, color: CREAM, align: 'center' });
    const stars = m.ratings ? starText(fav.rating) : '';
    // Without a review, the title and stars sit in the middle of the card.
    const start = m.review ? 124 : (fh - 24) / 2;
    const lines = paragraph(ctx, fav.title, 28, start, inner, 48, 2, { family: head, weight: 400, color: NAVY });
    let y = start + lines * 50;
    if (stars) text(ctx, stars, 28, y, 40, { color: RED });
    if (m.review) paragraph(ctx, m.review, 28, y + 46, inner, 36, Math.max(1, Math.floor((fh - 24 - 60 - y - 46) / 38) + 1), { family: marker, weight: 400, color: NAVY });
    if (m.username) text(ctx, `— ${m.username}`, w - 28, fh - 42, 34, { family: marker, weight: 400, color: NAVY, align: 'right', max: inner });
    ctx.restore();
    top += fh + 30;
  }
  if (!rest.length) return;
  const crowded = m.size === 'square' && rest.length > 30; // no room for stars under them
  const space = at.y + at.h - top, label = m.ratings && !crowded ? 40 : 8;
  let g = { w: 0 };
  for (let cols = 4; cols <= (crowded ? 20 : 14); cols++) {
    const rows = Math.ceil(rest.length / cols), w = Math.min(1000 / cols - 12, (space / rows - label) / 1.5);
    if (w > g.w) g = { w, cols, rows };
  }
  const tall = g.w * 1.5 + label, y0 = top + (space - g.rows * tall) / 2;
  rest.forEach((film, i) => {
    const row = Math.floor(i / g.cols), inRow = Math.min(g.cols, rest.length - row * g.cols);
    const x = 540 - (inRow * (g.w + 12) - 12) / 2 + (i % g.cols) * (g.w + 12), y = y0 + row * tall;
    dvd(ctx, film, images.get(film), x, y, g.w, g.w * 1.5);
    const stars = m.ratings ? starText(film.rating) : '';
    if (stars && !crowded) text(ctx, stars, x + g.w / 2, y + g.w * 1.5 + 27, Math.min(24, g.w * 0.19), { color: m.star, align: 'center', max: g.w });
  });
}

// Each aisle is its own painted unit, with its sign, a board per shelf and other stock filling the gaps.
function aisles(ctx, m, images, at) {
  const groups = (m.ratings ? [
    ['FIVE STAR AISLE', '★★★★★', f => f.rating >= 5], ['FOUR STAR AISLE', '★★★★', f => f.rating >= 4 && f.rating < 5],
    ['THREE STAR AISLE', '★★★', f => f.rating >= 3 && f.rating < 4], ['BARGAIN BIN', 'BARGAIN', f => f.rating && f.rating < 3],
    ['NOT RATED', 'UNRATED', f => !f.rating],
  ] : [['JUST RETURNED', 'RETURNED', () => true]])
    .map(([name, side, test], i) => ({ name, side, color: stripes[i], films: m.films.filter(test) })).filter(g => g.films.length);
  const inner = 900;
  let w = 200, strip = 36;
  const per = () => Math.max(1, Math.floor(inner / (w + 12)));
  let sign = 60;
  const height = () => groups.reduce((sum, g) => sum + sign + Math.ceil(g.films.length / per()) * (w * 1.5 + strip + 14) + 34, 0);
  const shrink = () => { for (w = 200; w > 16 && height() > at.h;) w--; };
  shrink();
  // When that leaves tiny posters, the signs go (the side panels still say which aisle) and the posters grow.
  if (w < 90) { sign = 8; shrink(); }
  // Under 100 wide a name is too small to read, so the band thins out and the posters take the room.
  const readable = w >= 100, named = readable && m.titles !== false;
  m.onNames?.(readable);
  if (!named) { strip = 24; shrink(); }
  // A short month gets narrower units, so filler does not crowd out the films.
  const most = Math.min(per(), Math.max(...groups.map(g => g.films.length)));
  const wide = Math.min(1000, Math.max(600, most * (w + 12) + 260)), left = 540 - wide / 2;
  const h = w * 1.5;
  let y = at.y + (at.h - height()) / 2;
  for (const g of groups) {
    const rows = Math.ceil(g.films.length / per()), uy = y + sign, uh = rows * (h + strip + 14) + 12;
    box(ctx, left, uy, wide, uh, '#111d4e');
    for (let r = 0; r < rows; r++) {
      const films = g.films.slice(r * per(), (r + 1) * per()), floor = uy + 10 + r * (h + strip + 14) + h;
      const x0 = 540 - (films.length * (w + 12) - 12) / 2;
      shade(ctx, left + 44, floor - h - 14, wide - 88, 24);
      // Spines of everyone else's films, either side of yours.
      spines(ctx, left + 44 + WALL, x0 - 10, floor, h, r);
      spines(ctx, 1080 - x0 + 14, left + wide - 44 - WALL, floor, h, r + 1);
      ledge(ctx, left + 44, wide - 88, floor, floor - h - 14);
      films.forEach((film, i) => box(ctx, x0 + i * (w + 12) - 4, floor - 2, w + 10, 5, '#00000059'));
      films.forEach((film, i) => clamshell(ctx, film, images.get(film), x0 + i * (w + 12), floor, w));
      lip(ctx, left + 44, wide - 88, floor, strip);
      if (named) films.forEach((film, i) => paragraph(ctx, film.title, x0 + i * (w + 12) + w / 2, floor + 25, w + 6, Math.min(21, w * 0.16), 1, { color: NAVY, align: 'center' }));
    }
    for (const x of [left, left + wide - 44]) {
      panel(ctx, x, uy - 8, 44, uh + 16);
      box(ctx, x + 6, uy, 32, uh - 2, g.color);
      ctx.save();
      ctx.translate(x + 22, uy + uh / 2);
      ctx.rotate(-Math.PI / 2);
      text(ctx, g.side, 0, 10, 28, { color: NAVY, align: 'center', max: uh - 12 });
      ctx.restore();
    }
    plinth(ctx, left, wide, 44, uy + uh, 22);
    if (sign === 60) {
      header(ctx, g.name, left + 44, y + 4, wide - 88, 32);
      for (const x of [left, left + wide - 44]) panel(ctx, x, y + 42, 44, sign - 40);
    }
    y = uy + uh + 34;
  }
}

export const STORE_DRAW = { rack, tapes, receipt, pick, aisles };
