// Four favorites above the rest of the month, one layout per group besides Diary (D-112). Drawn in a 360-wide space.
import { SIZES, SCALE, starText, poster } from './grid.js';
import { unit, sticker, carpet } from './store.js';

export const FOURS = { bedroom: 'Favorites', framed: 'Favorites', cases: 'Favorites', releases: 'Favorites' };

const gothic = "'League Gothic', sans-serif", asap = "'Asap Condensed', sans-serif", barlow = "'Barlow Condensed', sans-serif";
const lime = "'Limelight', serif", right = "'Righteous', sans-serif", franklin = "'Libre Franklin', sans-serif";

function tools(ctx, images, k) {
  const rect = (x, y, w, h, color, r = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
    ctx.fill();
  };
  const say = (value, x, y, size, color, family, { align = 'center', max = 340, weight = 700 } = {}) => {
    ctx.font = `${weight} ${size}px ${family}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(value, x, y, max);
  };
  const path = (points, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.fill();
  };
  const line = (x1, y1, x2, y2, color, width = 1) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  const glow = (x0, y0, r0, x1, y1, r1, from, to = '#0000') => {
    const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
    g.addColorStop(0, from);
    g.addColorStop(1, to);
    return g;
  };
  const fade = (x, y, w, h, from, to) => {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, from);
    g.addColorStop(1, to);
    rect(x, y, w, h, g);
  };
  return {
    ctx, rect, say, path, line, glow, fade,
    dot: (x, y, r, color) => rect(x - r, y - r, r * 2, r * 2, color, r),
    halo: (x, y, r, color) => rect(x - r, y - r, r * 2, r * 2, glow(x, y, 0, x, y, r, color)),
    art: (film, x, y, w, h, r = 0) => poster(ctx, film, images.get(film), { x, y, w, h }, r),
    glare: (x, y, w, h) => path([[x, y], [x + w * 0.55, y], [x, y + h * 0.62]], '#ffffff17'),
    // Shadows are in output pixels, so they shrink with the thumbnails.
    shadowed(blur, down, draw) {
      ctx.save();
      ctx.shadowColor = '#0008';
      ctx.shadowBlur = blur * k;
      ctx.shadowOffsetY = down * k;
      draw();
      ctx.restore();
    },
    heading(m, y, size, color, family, weight = 700) {
      const title = [`${m.month} ${m.year} Recap`, m.pageCount > 1 && `${m.page}/${m.pageCount}`].filter(Boolean).join(' ').toUpperCase();
      say(title, 180, y, size, color, family, { max: 332, weight });
    },
  };
}
const by = (m, story, post, square) => ({ story, post, square })[m.size];
// A short month has room for larger picks.
const short = m => m.rest.length <= 8;
const posterWidth = m => by(m, short(m) ? 80 : 74, short(m) ? 74 : 62, short(m) ? 58 : 50);
// With nothing but the picks to show, their wall sits in the middle of the image.
const middle = (m, wall) => (m.rest.length ? 0 : (m.B - 16 - (m.T + 40) - wall) / 2);
// Each group names the picks in its own words.
const label = (m, one, many) => (m.picked.length > 1 ? many : one);
// Under the picks, no other poster is drawn wider than one of them.
const cap = (m, favorite) => (m.picked.length ? favorite : Infinity);
// A post splits the other tickets into two rows from the seventh one.
const ticketRows = m => (m.size === 'post' && m.rest.length > 6 ? 2 : 1);
// Modern tickets' frames are a little narrower than the other walls' posters.
const frameWidth = m => posterWidth(m) * (short(m) && m.size === 'story' ? 0.93 : 0.86);
const spot = (i, n, w, gap) => 180 - (n * (w + gap) - gap) / 2 + i * (w + gap);

// Cells of one shape (w x h units) as large as they fit in the area, last row centred.
function grid(ctx, list, a, w, h, gap, most, minRows, draw) {
  if (!list.length) return;
  let best = { s: 0, cols: 1, rows: list.length };
  for (let cols = 1; cols <= Math.min(24, Math.ceil(list.length / minRows)); cols++) {
    const rows = Math.ceil(list.length / cols), s = Math.min((a.w - gap * (cols - 1)) / cols / w, (a.h - gap * (rows - 1)) / rows / h, most);
    // At the cap, the most columns win, so a short month makes one row.
    if (s >= best.s) best = { s, cols, rows };
  }
  const { cols, rows, s } = best, top = a.y + (a.h - rows * h * s - (rows - 1) * gap) / 2;
  list.forEach((film, i) => {
    const r = Math.floor(i / cols), inRow = Math.min(cols, list.length - r * cols);
    ctx.save();
    ctx.translate(a.x + a.w / 2 - (inRow * (w * s + gap) - gap) / 2 + (i % cols) * (w * s + gap), top + r * (h * s + gap));
    ctx.scale(s, s);
    draw(film, i);
    ctx.restore();
  });
}

// A bedroom wall with fairy lights and four posters put up straight, the stubs you kept below.
function bedroom(t, m, stubs) {
  const { ctx, rect, say, dot, halo, fade } = t, { H, T, B, light, picked, rest } = m;
  const ink = light ? '#1c1013' : '#f6f3ee';
  rect(0, 0, 360, H, light ? '#efe9da' : '#161418');
  t.heading(m, T + 30, 34, ink, gothic, 400);
  let top = T + 40;
  if (picked.length) {
    const w = posterWidth(m), h = w * 1.5, wall = h + 70;
    top += middle(m, wall);
    const y = top + 44;
    rect(0, top, 360, wall, light ? '#efe3d3' : '#8d7a6b');
    halo(40, top + 10, 190, '#ffd9a055');
    halo(330, top + 30, 150, '#ffd9a03a');
    fade(0, top, 360, wall, '#0000', light ? '#00000012' : '#0000003a');
    ctx.strokeStyle = '#4a3b2e';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(0, top + 6);
    ctx.quadraticCurveTo(90, top + 26, 180, top + 8);
    ctx.quadraticCurveTo(270, top + 26, 360, top + 6);
    ctx.stroke();
    for (let i = 1; i < 18; i++) {
      const x = i * 20, u = (x % 180) / 180, at = top + (x < 180 ? 6 + u * 2 : 8 - u * 2) + 37 * u * (1 - u) + 2;
      halo(x, at, 9, '#ffcf6e99');
      dot(x, at, 1.8, '#fff1c4');
    }
    say(label(m, 'FAVORITE', 'FAVORITES'), 180, top + 36, 11, light ? '#5a3d22' : '#fff0c9', asap);
    picked.forEach((film, i) => {
      const x = spot(i, picked.length, w, by(m, 10, 18, 24));
      t.shadowed(9, 4, () => rect(x, y, w, h, '#fff'));
      t.art(film, x + 1.5, y + 1.5, w - 3, h - 3);
      if (m.ratings) say(starText(film.rating), x + w / 2, y + h + 15, 9.5, light ? '#5a3d22' : '#fff0c9', asap);
    });
    top += wall;
  }
  if (rest.length) stubs({ x: 8, y: top + 8, w: 344, h: B - 16 - top - 8 }, cap(m, posterWidth(m)), ticketRows(m));
  return ink;
}

// A home cinema wall with a picture light over each frame, the rest as tickets that are nearly all poster.
function framed(t, m) {
  const { ctx, rect, say, dot, line, glow } = t, { H, T, B, light, picked, rest } = m;
  const ink = light ? '#10131a' : '#fff', bg = light ? '#dfe3ea' : '#2a2d35';
  rect(0, 0, 360, H, bg);
  t.heading(m, T + 30, 32, ink, barlow);
  let top = T + 40;
  if (picked.length) {
    const w = frameWidth(m), h = w * 1.5, wall = h + 76, edge = 7;
    top += middle(m, wall);
    const y = top + 46;
    rect(0, top, 360, wall, light ? '#d9d7d2' : '#1d1d20');
    for (let x = 0; x < 360; x += 2) rect(x, top, 1, wall, light ? '#00000006' : '#ffffff05');
    say(label(m, 'THE FAVORITE', 'THE FAVORITES'), 180, top + 17, 12, light ? '#3a3326' : '#d8c9a8', barlow);
    picked.forEach((film, i) => {
      const x = spot(i, picked.length, w, by(m, 13, 22, 28)), cx = x + w / 2;
      rect(cx - w, y - 16, w * 2, h + 40, glow(cx, y - 14, 2, cx, y + h * 0.35, h * 0.75, light ? '#fff6dccc' : '#ffdca066'));
      t.shadowed(16, 9, () => rect(x - edge, y - edge, w + edge * 2, h + edge * 2, '#0a0a0b', 1));
      rect(x - edge + 1, y - edge + 1, w + edge * 2 - 2, 1, '#ffffff38');
      rect(x - 3, y - 3, w + 6, h + 6, '#e9e6df');
      t.art(film, x, y, w, h);
      t.glare(x, y, w, h);
      rect(cx - 1.5, y - 22, 3, 7, '#2b2b2f');
      rect(cx - 15, y - 17, 30, 5, '#0d0d0f', 2);
      rect(cx - 13, y - 12.6, 26, 1.4, '#ffe9bb');
      if (m.ratings) say(starText(film.rating), cx, y + h + 22, 9.5, light ? '#3a3326' : '#d8c9a8', barlow);
    });
    rect(0, top + wall - 3, 360, 3, '#0005');
    top += wall;
  }
  grid(ctx, rest, { x: 5, y: top + 7, w: 350, h: B - 17 - top - 7 }, 44, 76, 3, Math.min(2.4, cap(m, frameWidth(m)) / 41), ticketRows(m), (film, i) => {
    rect(0, 0, 44, 76, '#050506', 3);
    t.art(film, 1.5, 1.5, 41, 61.5, 2);
    dot(0, 63.5, 2.6, bg);
    dot(44, 63.5, 2.6, bg);
    ctx.setLineDash([2, 2]);
    line(3.5, 63.5, 40.5, 63.5, '#fff9', 0.7);
    ctx.setLineDash([]);
    say(String(film.day), 3.5, 73.5, 9.5, '#fff', barlow, { align: 'left' });
    if (m.ratings) say(starText(film.rating), 40.5, 70, 6.5, '#fff', barlow, { align: 'right', max: 27 });
    for (let n = 0, x = 17; x < 40; n++) {
      const bar = n % 3 ? 0.7 : 1.4;
      rect(x, 71.5, bar, 3, '#fff');
      x += bar + 0.8;
    }
  });
  return ink;
}

// A cinema poster case: a metal frame with depth, the poster behind glass. Favorites get the bulbs.
function posterCase(t, film, x, y, w, h, bulbs) {
  const { ctx, rect, dot, halo } = t, e = Math.max(2.5, w * 0.085);
  t.shadowed(bulbs ? 18 : 6, bulbs ? 9 : 3, () => rect(x, y, w, h, '#1a1511', 1.5));
  const metal = ctx.createLinearGradient(x, y, x + w, y + h);
  ['#e6cc8c', '#76561f', '#cfa95c', '#5d4319'].forEach((color, i) => metal.addColorStop(i / 3, color));
  const inset = bulbs ? e + 2 : e;
  if (bulbs) {
    rect(x, y, w, h, metal, 2);
    rect(x + 2, y + 2, w - 4, h - 4, '#6d1015', 1);
    const nx = Math.round((w - e) / 9), ny = Math.round((h - e) / 9);
    const lamp = (lx, ly) => { halo(lx, ly, 6, '#ffd27acc'); dot(lx, ly, 1.7, '#fff3cf'); };
    for (let i = 0; i <= nx; i++) for (const ly of [y + e / 2 + 1, y + h - e / 2 - 1]) lamp(x + e / 2 + 1 + i * (w - e - 2) / nx, ly);
    for (let i = 1; i < ny; i++) for (const lx of [x + e / 2 + 1, x + w - e / 2 - 1]) lamp(lx, y + e / 2 + 1 + i * (h - e - 2) / ny);
  } else {
    rect(x, y, w, h, metal, 1);
    rect(x + 1.4, y + 1.4, w - 2.8, h - 2.8, '#0b0807');
  }
  t.art(film, x + inset, y + inset, w - inset * 2, h - inset * 2);
  t.glare(x + inset, y + inset, w - inset * 2, h - inset * 2);
}
// A cinema wall of poster cases, a brass rail under the four premieres, and the lobby carpet.
function cases(t, m) {
  const { ctx, rect, say, line, halo, fade } = t, { H, T, B, light, picked, rest } = m;
  rect(0, 0, 360, H, light ? '#8e2f2c' : '#3a1216');
  for (let x = 0; x < 360; x += 24) {
    rect(x, 0, 12, H, '#00000014');
    line(x, 0, x, H, '#ffffff0a');
  }
  t.heading(m, T + 28, 24, '#ffdf9a', lime, 400);
  let top = T + 40;
  if (picked.length) {
    const w = 80, h = by(m, short(m) ? 136 : 128, 104, short(m) ? 92 : 82);
    top += middle(m, h + 33);
    say(label(m, 'FEATURED FAVORITE', 'FEATURED FAVORITES'), 180, top + 7, 11, '#ffdf9a', lime, { weight: 400 });
    top += 14;
    picked.forEach((film, i) => {
      const x = spot(i, picked.length, w, 6);
      halo(x + w / 2, top, 70, '#ffcf7a2c');
      posterCase(t, film, x, top, w, h, true);
      if (m.ratings) say(starText(film.rating), x + w / 2, top + h + 12, 9, '#ffdf9a', lime, { weight: 400 });
    });
    top += h + 19;
    fade(0, top, 360, 4, '#e6cc8c', '#6b4d1c');
  }
  const floor = B - 16;
  grid(ctx, rest, { x: 10, y: top + 11, w: 340, h: floor - top - 16 }, 40, 68, 4, // In a post the cases below may outgrow the premieres, in two rows.
    m.size === 'post' ? 2.4 : Math.min(2.4, cap(m, 80) / 40), m.size === 'post' && rest.length > 4 ? 2 : 1, film => {
    posterCase(t, film, 0, 0, 40, 59, false);
    if (m.ratings) say(starText(film.rating), 20, 67, 7, '#ffdf9a', lime, { weight: 400, max: 40 });
  });
  fade(0, floor, 360, H - floor, '#4a2b17', '#1d100a');
  rect(0, floor, 360, 2, '#c79a55');
  return '#fff';
}

// The video store: four posters on the wall with star stickers, the rest on the store's own unit.
function releases(t, m, images) {
  const { ctx, rect, say } = t, { H, T, B, light, picked, rest } = m;
  const navy = '#14225c', cream = '#f6ecd2', band = Math.max(3, Math.round((m.size === 'story' ? 45 : 14) * 0.15));
  rect(0, 0, 360, H, light ? cream : '#0b1030');
  ['#f2b632', '#ee7b30', '#d8402f'].forEach((color, i) => {
    rect(0, band * (i + 1), 360, band, color);
    rect(0, H - band * (4 - i), 360, band, color);
  });
  t.heading(m, T + 22, 27, light ? navy : '#fff6d8', right, 400);
  let top = T + 34;
  if (picked.length) {
    say(label(m, 'OUR FAVORITE', 'OUR FAVORITES'), 180, T + 43, 15, light ? '#a8231f' : '#f2b632', right, { weight: 400 });
    // Narrower than the other walls in a Story, so the fourth sticker stays on the image.
    const w = { story: 74, post: 62, square: 58 }[m.size], h = w * 1.5, y = T + 56;
    picked.forEach((film, i) => {
      const x = spot(i, picked.length, w, by(m, 10, 18, 24));
      t.shadowed(18, 12, () => rect(x - 4, y - 4, w + 8, h + 8, light ? '#a8231f' : '#f2b632'));
      t.art(film, x, y, w, h);
      t.glare(x, y, w, h);
      if (m.ratings && film.rating) sticker(ctx, x + w - w * 0.28 * 0.62 * 0.3, y + w * 0.28 * 0.62 * 0.45, w * 0.28, film.rating, i);
    });
    top = y + h + 12;
  }
  const floor = B - 24;
  ctx.save();
  ctx.scale(1 / 3, 1 / 3);
  carpet(ctx, floor * 3, (H - band * 3) * 3, light);
  unit(ctx, { ...m, films: rest, max: cap(m, { story: 74, post: 62, square: 58 }[m.size]) * 3, minRows: m.size === 'square' ? 1 : 2 }, images, { x: 30, y: top * 3, w: 1020, h: (floor + 5 - top) * 3 });
  ctx.restore();
  return '#fff';
}

const DRAW = { bedroom, framed, cases, releases };

// m is what drawTickets takes, plus faves; films are views with `day`. stubs draws the ticket stubs in a box.
export function drawFours(ctx, m, images, stubs) {
  const H = SIZES[m.size], T = m.size === 'story' ? 45 : 14, scale = m.scale ?? SCALE; // D-36
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.textBaseline = 'alphabetic';
  const picked = (m.faves ?? []).map(f => m.films.find(v => v.source === f)).filter(Boolean);
  const t = tools(ctx, images, scale / SCALE);
  const view = { ...m, H, T, B: H - T, light: m.theme === 'light', picked, rest: m.films.filter(f => !picked.includes(f)) };
  const ink = DRAW[m.layout](t, view, m.layout === 'bedroom' ? (box, most, minRows) => stubs(view.rest, box, most, minRows) : images);
  // Username and address share one line.
  if (m.username) t.say(m.username, 14, H - T - 2, 11, ink, franklin, { align: 'left', max: 170 });
  t.say('filmrolld.pages.dev', m.username ? 346 : 180, H - T - 2, 11, ink, franklin, { align: m.username ? 'right' : 'center' });
}
