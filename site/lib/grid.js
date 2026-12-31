// The grid images (D-35); the cinema tickets are in tickets.js. Drawn in a 360-wide space; the canvas is scaled 3x to 1080.
export const LAYOUTS = { big: 'Headline', wall: 'Poster wall', clean: 'Logged', fav: 'Top pick', row: 'Favorites' };
export const SIZES = { story: 640, post: 450, square: 360 };
export const SCALE = 3;
export const PER_IMAGE = 60; // D-12
const SAFE = 42; // story top and bottom, under Instagram's own buttons (D-36)

export const pages = films => Array.from({ length: Math.ceil(films.length / PER_IMAGE) },
  (_, i) => films.slice(i * PER_IMAGE, (i + 1) * PER_IMAGE));

export const starText = r => r ? '★'.repeat(Math.floor(r)) + (r % 1 ? '½' : '') : '';

// Largest posters that fit n films. A poster may be trimmed from 2:3 to 3:4 when that makes it
// bigger. spare = extra cells the favorite takes (it covers 2 x 2). label = room under each poster.
export function fit(W, H, n, { gap = 4, spare = 0, label = 0 } = {}) {
  let best = { area: 0, w: 0, h: 0, cols: 1, rows: 1 };
  for (let cols = spare ? 2 : 1; cols <= 12; cols++) {
    const rows = Math.max(spare ? 2 : 1, Math.ceil((n + spare) / cols));
    const cellH = (H - (rows - 1) * gap) / rows;
    const w = Math.floor(Math.min((W - (cols - 1) * gap) / cols, (cellH - label) * 0.75));
    const h = Math.floor(Math.min(cellH, w * 1.5 + label));
    if (w * h > best.area) best = { area: w * h, w, h, cols, rows };
  }
  return best;
}

// Where each poster goes, centred in the box. With a favorite, films[0] is it.
export function place(box, n, { gap = 4, label = 0, favorite = false } = {}) {
  const { w, h, cols, rows } = fit(box.w, box.h, n, { gap, label, spare: favorite ? 3 : 0 });
  const x0 = box.x + (box.w - cols * w - (cols - 1) * gap) / 2;
  const y0 = box.y + (box.h - rows * h - (rows - 1) * gap) / 2;
  const at = (col, row, span = 1) => ({
    x: x0 + col * (w + gap), y: y0 + row * (h + gap),
    w: w * span + gap * (span - 1), h: h * span + gap * (span - 1),
  });
  const cells = favorite ? [at(0, 0, 2)] : [];
  for (let i = 0; cells.length < n; i++) {
    const col = i % cols, row = Math.floor(i / cols);
    if (!(favorite && col < 2 && row < 2)) cells.push(at(col, row));
  }
  const lastY = Math.max(...cells.map(c => c.y));
  if (!favorite || lastY >= y0 + 2 * (h + gap)) {
    const last = cells.filter(c => c.y === lastY);
    const shift = (cols - last.length) * (w + gap) / 2;
    for (const c of last) c.x += shift;
  }
  return cells;
}

const themes = {
  dark: { bg: '#14181c', fg: '#e8ecf0', mute: '#9aa6b2', star: '#35d17c', favorite: '#f2b632' },
  light: { bg: '#dfe3e7', fg: '#14181c', mute: '#3d4650', star: '#0b6438', favorite: '#7a5300' },
};
const sans = "'Libre Franklin', system-ui, sans-serif";
// The web fonts each image uses, so that only those are downloaded. Layouts not listed are Diary ones,
// which use Libre Franklin only.
const UI = ["400 20px 'Libre Franklin'", "600 20px 'Libre Franklin'", "700 20px 'Libre Franklin'", "800 20px 'Libre Franklin'"];
const OFFICE = ["400 20px 'League Gothic'", "600 20px 'Asap Condensed'", "700 20px 'Asap Condensed'"];
const STORE = ["400 20px 'Righteous'", "600 20px 'Saira Condensed'", "700 20px 'Saira Condensed'"];
const LETTERING = ["400 20px 'Anton'", "700 20px 'Orbitron'", "400 20px 'Chewy'", "400 20px 'Patrick Hand'", "700 20px 'Courier Prime'",
  "700 20px 'Playfair Display'", "700 20px 'Dancing Script'", "400 20px 'Creepster'", "400 20px 'Rye'"];
const MODERN = ["600 20px 'Barlow Condensed'", "700 20px 'Barlow Condensed'"];
const CINEMA = ["400 20px 'Limelight'", "400 20px 'Anton'"];
const extra = {
  roll: OFFICE, stubs: OFFICE, golden: OFFICE, printed: OFFICE, upright: OFFICE, rack: STORE, aisles: STORE,
  lobby: CINEMA, marquee: CINEMA, counter: CINEMA, vending: CINEMA,
  wide: MODERN, black: MODERN, white: MODERN, pass: MODERN, punched: MODERN,
  bedroom: OFFICE, framed: MODERN, cases: CINEMA, releases: STORE,
  card: [...STORE, "700 20px 'Caveat'"], tapes: [...STORE, ...LETTERING],
  receipt: STORE, pick: [...STORE, "400 20px 'Patrick Hand'"],
};
export const fontsFor = layout => [...UI, ...extra[layout] ?? []];

// Text that shrinks to fit maxWidth, and is squeezed if the smallest size is still too wide.
function write(ctx, text, x, y, { size, weight = 400, family = sans, color, align = 'left', max = 340, spacing = 0 }) {
  ctx.letterSpacing = `${spacing}px`;
  do ctx.font = `${weight} ${size}px ${family}`; while (ctx.measureText(text).width > max && --size > 6);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y, max);
  ctx.letterSpacing = '0px';
  return Math.min(ctx.measureText(text).width, max);
}

// Up to `lines` lines, ending with … when the text is longer. A newline starts a new line.
// Blank lines between paragraphs are kept only when the whole text still fits with them.
export function wrap(measure, text, width, lines) {
  const spaced = text.trim().split(/\n{2,}/).flatMap((p, i) => [...(i ? [''] : []), ...clip(measure, p, width, Infinity)]);
  return spaced.length <= lines ? spaced : clip(measure, text, width, lines);
}

function clip(measure, text, width, lines) {
  const out = [''];
  let broke = false;
  for (const word of text.match(/\n|\S+/g) ?? []) {
    if (word === '\n') { broke = true; continue; }
    const last = out[out.length - 1];
    const next = last ? `${last} ${word}` : word;
    if (measure(next) <= width && !(broke && last)) out[out.length - 1] = next;
    else if (!last) out[out.length - 1] = word;
    else if (out.length < lines) out.push(word);
    else {
      let cut = last;
      while (cut && measure(`${cut}…`) > width) cut = cut.slice(0, -1);
      out[out.length - 1] = `${cut.trimEnd()}…`;
      break;
    }
    broke = false;
  }
  return out.filter(Boolean);
}

// focus: which part of a trimmed poster to keep, 0 the top and 0.5 the middle.
export function poster(ctx, film, img, { x, y, w, h }, radius, focus = 0.5) {
  ctx.save();
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, radius);
  else ctx.rect(x, y, w, h);
  ctx.clip();
  if (img) {
    const scale = Math.max(w / img.width, h / img.height);
    const sw = w / scale, sh = h / scale;
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) * focus, sw, sh, x, y, w, h);
  } else {
    ctx.fillStyle = '#242b33';
    ctx.fillRect(x, y, w, h);
    const size = Math.max(5, w / 8);
    ctx.font = `600 ${size}px ${sans}`;
    ctx.fillStyle = '#e8ecf0';
    ctx.textAlign = 'center';
    wrap(t => ctx.measureText(t).width, film.title, w - 4, 4)
      .forEach((line, i, all) => ctx.fillText(line, x + w / 2, y + h / 2 + (i - (all.length - 1) / 2) * size * 1.2, w - 2));
  }
  ctx.restore();
}

// m: layout, size, theme, month, year, films (this image), count, average, fiveStars, username,
// ratings, favorite, review, faves (up to four, Favorites layout), page, pageCount. images: Map film -> loaded image or null.
export function drawGrid(ctx, m, images) {
  const c = themes[m.theme], H = SIZES[m.size], story = m.size === 'story';
  const top = story ? SAFE : 0, bottom = H - (story ? SAFE : 0);
  const scale = m.scale ?? SCALE;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, 360, H);

  const title = `${m.month} ${m.year} Recap`;
  const numbers = [m.count, m.ratings && m.average && `average ${m.average}`].filter(Boolean).join(' · ');
  const part = m.pageCount > 1 ? `${m.page}/${m.pageCount}` : '';
  const address = 'filmrolld.pages.dev';
  const favorite = m.layout === 'fav' && m.favorite && m.films.includes(m.favorite);
  // Favorites: up to four picks in their own row, gold-framed, above the rest (D-49).
  const faves = m.layout === 'row' ? (m.faves ?? []).filter(f => m.films.includes(f)) : [];
  const films = favorite ? [m.favorite, ...m.films.filter(f => f !== m.favorite)]
    : [...faves, ...m.films.filter(f => !faves.includes(f))];
  // Under each poster: the stars, and the title when asked for, in two lines that shrink as the month grows.
  const lists = m.layout === 'clean' || m.layout === 'row';
  const rated = lists && m.ratings ? 14 : 0;
  // Past 30 films, Favorites titles only its picks, so the rest keep their size.
  const picksOnly = m.layout === 'row' && films.length > 30;
  const type = lists && m.titles ? (films.length <= 12 ? 10 : films.length <= 30 || picksOnly ? 8 : 6) : 0;
  const under = rated + (type ? type * 2 + 6 : 0);
  // A full square has no height to spare: the stars sit on the Favorites layout's posters instead.
  const tight = m.layout === 'row' && m.size === 'square' && films.length > 20;
  const label = tight ? 0 : picksOnly ? rated : under;
  const labelOf = i => (i < faves.length ? under : label);
  const wall = m.layout === 'wall', gap = wall ? 0 : 4;
  // Height of capital letters, so the space above a title is measured from the ink.
  const cap = (size, weight, family = sans) => {
    ctx.font = `${weight} ${size}px ${family}`;
    return ctx.measureText('H').actualBoundingBoxAscent;
  };

  // Header, posters and footer are one block: fixed gaps inside it, and any spare height is
  // split equally above and below.
  const MARGIN = story ? 8 : 14, GAP = 12;
  const first = top + MARGIN, last = bottom - MARGIN;
  // Big month: the whole title on one line, as large as the width allows.
  const big = [title, m.pageCount > 1 && `${m.page}/${m.pageCount}`].filter(Boolean).join(' ').toUpperCase();
  let bigSize = story ? 92 : 54;
  do ctx.font = `800 ${bigSize}px ${sans}`; while (ctx.measureText(big).width > 340 && --bigSize > 6);
  let head, tail, review = [];
  if (m.layout === 'big') {
    head = cap(bigSize, 800) + GAP;
    tail = GAP + (story ? 47 : 20) + 19;
  } else if (wall) {
    head = cap(30, 800) + GAP;
    tail = 19;
  } else {
    head = cap(28, 800) + 22 + GAP;
    tail = 19;
  }
  if (favorite) {
    ctx.font = `400 12px ${sans}`;
    review = m.review ? wrap(t => ctx.measureText(t).width, m.review, 332, story ? 3 : 2) : [];
    tail += GAP + 25 + review.length * 16;
  }

  let box = wall ? { x: 0, w: 360 } : { x: 10, w: 340 };
  box.y = first + head;
  box.h = last - tail - box.y;
  let side = false;
  if (m.layout === 'clean' && !story) {
    // A title column on the side, when that leaves room for bigger posters.
    const narrow = { x: 92, y: MARGIN, w: 258, h: H - 2 * MARGIN };
    side = fit(narrow.w, narrow.h, films.length, { label }).area > fit(box.w, box.h, films.length, { label }).area;
    if (side) box = narrow;
  }

  const HEAD = 17, SPLIT = 17; // the "Favorites" heading, and the line under the row
  let cells;
  if (faves.length) {
    const rest = films.length - faves.length;
    const w = m.size === 'square' && rest ? (rest > 16 ? 52 : 60) : !story && rest > 16 ? 66 : 82, h = w * 1.5 + under;
    let used = 0;
    if (rest) {
      const grid = fit(box.w, box.h - HEAD - h - SPLIT, rest, { gap, label });
      used = grid.rows * grid.h + (grid.rows - 1) * gap;
    }
    const y = box.y + (box.h - HEAD - h - (rest ? SPLIT + used : 0)) / 2 + HEAD;
    const x = 180 - (faves.length * (w + gap) - gap) / 2;
    cells = faves.map((_, i) => ({ x: x + i * (w + gap), y, w, h }));
    if (rest) cells.push(...place({ x: box.x, y: y + h + SPLIT, w: box.w, h: used }, rest, { gap, label }));
  } else cells = place(box, films.length, { gap, label, favorite });
  const x1 = Math.min(...cells.map(c => c.x)), x2 = Math.max(...cells.map(c => c.x + c.w));
  const y1 = Math.min(...cells.map(c => c.y)), y2 = Math.max(...cells.map(c => c.y + c.h));
  // Text lines up with the posters' edges, unless the posters run to the image's edge or are few.
  const lined = !wall && x2 - x1 >= 240;
  const L = lined ? x1 : 14, R = lined ? x2 : 346;

  if (side) {
    // Centre the title column and the posters together.
    const move = (360 - (82 + x2 - x1)) / 2 + 82 - x1;
    for (const c of cells) c.x += move;
    const left = x1 + move - 82;
    const col = { color: c.fg, max: 72 };
    let y = y1 + cap(16, 800);
    // One size for all three lines: whatever lets the month name fit the column.
    let size = 16;
    do ctx.font = `800 ${size}px ${sans}`; while (ctx.measureText(m.month).width > col.max && --size > 6);
    for (const [i, line] of [m.month, String(m.year), 'Recap'].entries())
      write(ctx, line, left, y += i && 18, { ...col, size, weight: 800 });
    y += 6;
    for (const line of [m.count, m.ratings && m.average && `average ${m.average}`, part].filter(Boolean))
      write(ctx, line, left, y += 16, { ...col, size: 11, color: c.mute });
    if (m.username) write(ctx, m.username, left, y2 - 13, { size: 9, color: c.mute, max: 74 });
    write(ctx, address, left, y2, { size: 9, weight: 600, color: c.fg, max: 76 });
  } else {
    const start = y1 - head - (faves.length ? HEAD : 0);
    let y = y2; // bottom of what has been drawn so far
    if (m.layout === 'big') {
      const base = start + cap(bigSize, 800);
      write(ctx, big, 180, base, { size: bigSize, weight: 800, color: c.fg, align: 'center' });
    } else if (wall) {
      const base = start + cap(30, 800);
      const taken = write(ctx, [numbers, part].filter(Boolean).join(' · '), R, base, { size: 12, color: c.mute, align: 'right', max: 130 });
      write(ctx, title.toUpperCase(), L, base, { size: 30, weight: 800, color: c.fg, max: R - L - taken - 10 });
    } else {
      const base = start + cap(28, 800);
      write(ctx, title, L, base, { size: 28, weight: 800, color: c.fg, max: R - L, spacing: -0.5 });
      write(ctx, [numbers, part].filter(Boolean).join(' · '), L, base + 19, { size: 13, color: c.mute, max: R - L });
    }
    if (faves.length) {
      write(ctx, faves.length > 1 ? 'Favorites' : 'Favorite', L, y1 - 7, { size: 11, weight: 600, color: c.favorite });
      if (films.length > faves.length) {
        ctx.fillStyle = c.mute;
        ctx.fillRect(L, cells[0].y + cells[0].h + SPLIT / 2, R - L, 0.5);
      }
    }
    if (favorite) {
      y += GAP + 8;
      write(ctx, 'Favorite of the month', L, y, { size: 11, weight: 600, color: c.favorite });
      y += 17;
      const stars = m.ratings ? starText(m.favorite.rating) : '';
      const width = write(ctx, m.favorite.title, L, y, { size: 14, weight: 800, color: c.fg, max: R - L - 90 });
      if (stars) write(ctx, stars, L + width + 6, y, { size: 13, color: c.star });
      for (const line of review) write(ctx, line, L, y += 16, { size: 12, color: c.mute, max: R - L });
    }
    if (m.layout === 'big') {
      const line = y + GAP;
      ctx.fillStyle = c.mute;
      ctx.fillRect(L, line, R - L, 0.5);
      const stats = [[m.count.split(' ')[0], m.count.split(' ').slice(1).join(' ')],
        ...(m.ratings && m.average ? [[m.average, 'average rating'], [String(m.fiveStars), 'five stars']] : [])];
      stats.forEach(([value, name], i) => {
        const x = L + (R - L) * (i + 0.5) / stats.length;
        if (story) {
          write(ctx, value, x, line + 34, { size: 28, weight: 800, color: c.fg, align: 'center' });
          write(ctx, name, x, line + 47, { size: 11, color: c.mute, align: 'center', max: 100 });
        } else {
          write(ctx, `${value} ${name}`, x, line + 20, { size: 13, weight: 600, color: c.fg, align: 'center', max: 100 });
        }
      });
      y = line + (story ? 47 : 20);
    }
    if (m.username) write(ctx, m.username, L, y + 19, { size: 11, color: c.mute, max: 190 });
    write(ctx, address, m.username ? R : 180, y + 19, { size: 12, weight: 600, color: c.fg, align: m.username ? 'right' : 'center' });
  }

  cells.forEach((cell, i) => {
    const film = films[i], art = { ...cell, h: cell.h - (favorite && i === 0 ? 0 : labelOf(i)) };
    poster(ctx, film, images.get(film), art, wall ? 0 : 3);
    if ((favorite && i === 0) || i < faves.length) {
      ctx.strokeStyle = c.favorite;
      ctx.lineWidth = 2;
      ctx.strokeRect(art.x + 1, art.y + 1, art.w - 2, art.h - 2);
    }
    if (type && labelOf(i) && (!picksOnly || i < faves.length)) {
      ctx.font = `600 ${type}px ${sans}`;
      wrap(t => ctx.measureText(t).width, film.title, art.w, 2).forEach((line, n) =>
        write(ctx, line, art.x + art.w / 2, art.y + art.h + rated + type + 1 + n * (type + 1), { size: type, weight: 600, color: c.fg, align: 'center', max: art.w }));
    }
    const stars = m.ratings ? starText(film.rating) : '';
    if (!stars) return;
    const size = Math.max(6, Math.min(13, art.w / 6));
    const mid = art.x + art.w / 2;
    if (labelOf(i)) {
      write(ctx, stars, mid, art.y + art.h + 11, { size: Math.min(size, 11), color: c.star, align: 'center', max: art.w });
    } else {
      const shade = ctx.createLinearGradient(0, art.y + art.h - size - 12, 0, art.y + art.h);
      shade.addColorStop(0, '#0000');
      shade.addColorStop(1, '#000d');
      ctx.fillStyle = shade;
      ctx.fillRect(art.x, art.y + art.h - size - 12, art.w, size + 12);
      write(ctx, stars, mid, art.y + art.h - 3, { size, color: '#fff', align: 'center', max: art.w - 2 });
    }
  });
}
