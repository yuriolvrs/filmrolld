// Draws the image and the layout thumbnails, and saves or shares them.
import { LAYOUTS, SIZES, SCALE, fontsFor, pages, drawGrid } from './lib/grid.js';
import { TICKETS, TITLED, drawTickets } from './lib/tickets.js';
import { FOURS } from './lib/fours.js';
import { stats, filmKey } from './lib/films.js';
import { yearData } from './lib/rewind.js';
import { shareCards } from './share.js';
import { fade } from './motion.js';

const $ = id => document.getElementById(id);
const names = { ...LAYOUTS, ...TICKETS };
const picked = name => document.querySelector(`input[name=${name}]:checked`).value;
const loaded = new Map(); // poster URL -> promise of an image, or null if it will not load

function image(url) {
  if (!url) return null;
  if (!loaded.has(url)) loaded.set(url, new Promise(done => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => done(img);
    img.onerror = () => { loaded.delete(url); done(null); };
    img.src = url;
  }));
  return loaded.get(url);
}

// Layouts whose picks lead the first image.
const leads = layout => layout === 'row' || layout in FOURS;
let current = null; // { films, month, username, favorite, review, faves, screens, shuffle }
let frame = 0, run = 0, look = '', later = 0;

// A group's cover: three of its layouts fanned out, the second on top. As tall as one thumbnail.
function fan(canvas, shots) {
  const ctx = canvas.getContext('2d'), k = 2, ratio = shots[0].height / shots[0].width;
  canvas.width = 70 * k;
  canvas.height = Math.round(42 * ratio * k);
  for (const [at, turn, x] of [[0, -0.2, 24], [2, 0.2, 46], [1, 0, 35]]) {
    ctx.save();
    ctx.translate(x * k, canvas.height / 2);
    ctx.rotate(turn);
    ctx.shadowColor = '#000a';
    ctx.shadowBlur = 6 * k;
    ctx.drawImage(shots[at], -17 * k, -17 * ratio * k, 34 * k, 34 * ratio * k);
    ctx.restore();
  }
}

// Only the fonts these layouts draw with; a failed one falls back.
const fonts = (...layouts) => Promise.all([...new Set(layouts.flatMap(fontsFor))].map(font => document.fonts.load(font))).catch(() => {});

export function showRecap(data) {
  current = data;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(render);
}

async function render() {
  const mine = ++run;
  const { films, month, username, favorite, review, faves, screens, shuffle } = current;
  $('image').hidden = !films.length;
  $('save').disabled = $('share').disabled = !films.length;
  if (!films.length) return;
  const layout = picked('layout'), size = picked('size'), theme = picked('theme');
  const images = new Map(await Promise.all(films.map(async f => [f, await image(f.posterUrl)])));
  // The favorite is drawn twice as large, so it gets a sharper poster.
  const sharp = await image(favorite?.posterUrl?.replace('/w342/', '/w500/'));
  if (sharp) images.set(favorite, sharp);
  await fonts(layout);
  if (mine !== run) return; // the options changed while loading

  const date = new Date(`${month}-15`);
  const s = stats(films);
  const chunks = pages(films);
  // The Favorites layout's picks lead the first image, whenever they were watched.
  const front = pages([...faves, ...films.filter(f => !faves.includes(f))]);
  const draw = (canvas, of, i, scale, onNames) => {
    canvas.width = 360 * scale;
    canvas.height = SIZES[size] * scale;
    (of in TICKETS ? drawTickets : drawGrid)(canvas.getContext('2d'), {
      scale, layout: of, size, theme,
      month: date.toLocaleDateString('en', { month: 'long' }), year: date.getFullYear(),
      films: (leads(of) ? front : chunks)[i], page: i + 1, pageCount: chunks.length,
      count: s.watches === s.films ? `${s.films} ${s.films === 1 ? 'film' : 'films'}` : `${s.watches} watches, ${s.films} films`,
      average: s.average ? s.average.toFixed(1) : '',
      fiveStars: films.filter(f => f.rating === 5).length,
      username: $('showName').checked ? username : null,
      ratings: $('showRatings').checked,
      titles: current.titles?.[of], onNames,
      favorite, review: $('showReview').checked ? review : '', faves, screens,
      seed: Number(month.replace('-', '')) + shuffle,
    }, images);
    return canvas;
  };

  // Store shelves report whether names fit; other layouts never call this.
  const fits = [];
  const canvases = (leads(layout) ? front : chunks).map((chunk, i) => {
    const canvas = draw(document.createElement('canvas'), layout, i, SCALE, can => fits.push(can));
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `${names[layout]} recap of ${date.toLocaleDateString('en', { month: 'long', year: 'numeric' })}: ${chunk.length} ${chunk.length === 1 ? 'film' : 'films'}`);
    return canvas;
  });
  $('preview').replaceChildren(...canvases);
  $('titles-row').hidden = !(layout in TITLED) || (fits.length > 0 && !fits.includes(true));
  // Thumbnails wait for a pause, so typing a review or posters arriving do not redraw them each time.
  // Only the ones on screen are drawn: the open group, and each group's cover (three of its layouts).
  clearTimeout(later);
  later = setTimeout(async () => {
    const thumbs = [...document.querySelectorAll('#thumbs .group.open input')].map(input => [input.nextElementSibling, input.value]);
    const covers = [...document.querySelectorAll('#thumbs .group')].map(group =>
      [group.querySelector('.cover canvas'), [...group.querySelectorAll('input')].slice(0, 3).map(input => input.value)]);
    await fonts(...thumbs.map(([, of]) => of), ...covers.flatMap(([, of]) => of));
    if (mine !== run) return;
    for (const [canvas, of] of thumbs) draw(canvas, of, 0, 0.25);
    for (const [canvas, of] of covers) fan(canvas, of.map(layout => draw(document.createElement('canvas'), layout, 0, 0.25)));
  }, 250);
  const next = [layout, size, theme, month, shuffle].join();
  if (next !== look) canvases.forEach(fade);
  look = next;
  $('save').textContent = canvases.length > 1 ? `Save ${canvases.length} images` : 'Save image';
}

const files = () => Promise.all([...$('preview').children].map((canvas, i) => new Promise((done, fail) =>
  canvas.toBlob(blob => blob ? done(new File([blob], `filmrolld-${current.month}-${picked('layout')}-${picked('size')}-${i + 1}.png`, { type: 'image/png' })) : fail(), 'image/png'))));

const say = text => { $('image-status').textContent = text; };

$('save').onclick = async () => {
  try {
    for (const file of await files()) {
      const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    }
    say('Your browser is saving it. Look in your Downloads folder.');
  } catch {
    say("Couldn't save the image. Try again.");
  }
};

$('share').onclick = async () => {
  if (!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] })) {
    say("This browser can't share images. Save it, then post it from your app.");
    return;
  }
  try {
    await navigator.share({ files: await files() });
  } catch (error) {
    if (error.name !== 'AbortError') say("Couldn't share. Save the image instead.");
  }
};

// First screen: two real recaps of a made-up January (2026's biggest and best-known films) and the year's share image (D-102).
const sampleTitles = ['The Odyssey', 'Spider-Man: Brand New Day', 'Avengers: Doomsday', 'Project Hail Mary',
  'Michael', 'The Drama', 'Obsession', 'The Devil Wears Prada 2',
  'Backrooms', 'Toy Story 5', 'The Hunger Games: Sunrise on the Reaping', 'Resident Evil',
  'You Can See Everything', 'Dune: Part Three', 'Wuthering Heights', 'Primetime'];
const samplePosters = ['5rhTDKUhPYvpdQIijFIs5VoWsON.jpg', 'bjiS5ipwxb9JFy3XRRN4OAilSeX.jpg', '3DSrNTHvf7Kiaz6yCqx1665pm9T.jpg',
  'kWZ7RkvFqxjgmSzveIF4NwOG9qW.jpg', 'dueFqKLvjftnELZaGYwY7xinfaI.jpg', 'rnIOUhzwJDfgQakx8EjoNyItKgs.jpg',
  'bRwnj8WEKBCvmfeUNOukJPwB43K.jpg', 'fCAURTUx3YfsJ8k9I0UamjSILiR.jpg', 'rhGx6E3qRNMgj3i5su2oukNHwIQ.jpg',
  'sfQtVlIHljToOwYjhe21KPGzZWK.jpg', '5ffVOGY3x3Sn3jovzvycJeizpks.jpg', 'gAgWJhUSQWCgtKR8170nMkYlBda.jpg',
  '1CfIdJEAm3m1bgZ0jgjmZRxiCi5.jpg', 'd43fvHQsIMa4kpyhKXw0haEJIvI.jpg', 'tHEUPDaoE9qZHNT6d6Bo4jKedbr.jpg',
  'lmrulvLbmaejTix1YaMxo1oGhH1.jpg'];
const sampleRatings = [4, 4.5, 5, 5, 3.5, 4, 2.5, 4.5, 3, 5, 4, 3.5, 4.5, 2, 4, 3];

async function sample() {
  const films = sampleTitles.map((title, i) => ({ title, rating: sampleRatings[i], watchedDate: `2026-01-${String(i * 2 + 1).padStart(2, '0')}` }));
  const images = new Map(await Promise.all(films.map(async (f, i) => [f, await image(`https://image.tmdb.org/t/p/w342/${samplePosters[i]}`)])));
  await fonts('roll', 'row');
  for (const [id, draw, layout, size, username] of [['sample-roll', drawTickets, 'roll', 'story', null],
    ['sample-favorites', drawGrid, 'row', 'post', null]]) {
    draw($(id).getContext('2d'), { scale: 2, layout, size, theme: 'dark', month: 'January', year: 2026, films,
      faves: [films[3], films[2], films[1], films[9]], review: '', count: '16 films', average: '3.9', fiveStars: 3,
      username, ratings: true, page: 1, pageCount: 1, seed: 7 }, images);
  }
  await sampleYear(images.get(films[0]));
}

// The made-up year is written out here, so a first visit asks for no film details.
async function sampleYear(poster) {
  const cast = ['Tom Holland', 'Anne Hathaway', 'Ryan Gosling'];
  const directors = ['Christopher Nolan', 'Steven Spielberg', 'Denis Villeneuve'];
  const faces = ['5OK84Wn1bIEIThFKcVoaN087mLj.jpg', 'xuAIuYSmsUzKlUMBFGVZaWsY3DZ.jpg'].map(file => `https://image.tmdb.org/t/p/w342/${file}`);
  const top = [0, 1, 2, 3, 4].map(i => sampleTitles[i]);
  const watches = Array.from({ length: 128 }, (_, i) => ({ title: top[i] ?? `Film ${i}`, year: null, rating: i < 5 ? 5 : 3.5,
    watchedDate: new Date(Date.UTC(2026, 0, 1 + Math.floor(i * 2.8))).toISOString().slice(0, 10) }));
  // The first four films share people, so each list has a first, second and third.
  const people = (names, i) => names.filter((_, k) => i < 4 - k).map(name => ({ name, photo: faces[name === cast[0] ? 0 : 1] }));
  const details = new Map(watches.map((w, i) => [filmKey(w), { runtime: 116, genres: ['Adventure'], cast: people(cast, i), directors: people(directors, i) }]));
  const data = yearData(watches, null, 2026);
  // TMDB's image server can answer one address without the header a canvas needs; a second address gets it.
  const loadedFaces = new Map(await Promise.all(faces.map(async url => [url, await image(url) ?? await image(`${url}?again`)])));
  await Promise.all(["400 30px Limelight", "800 30px Archivo", "700 30px 'Instrument Sans'"].map(font => document.fonts.load(font))).catch(() => {});
  const { cards } = shareCards({ data, details, out: [], takes: [], yearKeys: () => data.films.slice(0, 5).map(f => f.key),
    topKeys: () => null, won: () => [], poster: () => poster, face: url => loadedFaces.get(url) });
  const ctx = $('sample-year').getContext('2d');
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  cards.find(card => card.id === 'year').draw(ctx, 'story', null);
}
sample();
