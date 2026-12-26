// Draws the image and the layout thumbnails, and saves or shares them.
import { LAYOUTS, SIZES, SCALE, FONTS, pages, drawGrid } from './lib/grid.js';
import { TICKETS, drawTickets } from './lib/tickets.js';
import { stats } from './lib/films.js';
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

let current = null; // { films, month, username, favorite, review, faves, shuffle }
let frame = 0, run = 0, look = '';

export function showRecap(data) {
  current = data;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(render);
}

async function render() {
  const mine = ++run;
  const { films, month, username, favorite, review, faves, shuffle } = current;
  $('image').hidden = !films.length;
  $('save').disabled = $('share').disabled = !films.length;
  if (!films.length) return;
  const layout = picked('layout'), size = picked('size'), theme = picked('theme');
  const images = new Map(await Promise.all(films.map(async f => [f, await image(f.posterUrl)])));
  // The favorite is drawn twice as large, so it gets a sharper poster.
  const sharp = await image(favorite?.posterUrl?.replace('/w342/', '/w500/'));
  if (sharp) images.set(favorite, sharp);
  await Promise.all(FONTS.map(font => document.fonts.load(font))).catch(() => {});
  if (mine !== run) return; // the options changed while loading

  const date = new Date(`${month}-15`);
  const s = stats(films);
  const chunks = pages(films);
  // Front row's picks lead the first image, whenever they were watched.
  const front = pages([...faves, ...films.filter(f => !faves.includes(f))]);
  const draw = (canvas, of, i, scale) => {
    canvas.width = 360 * scale;
    canvas.height = SIZES[size] * scale;
    (of in TICKETS ? drawTickets : drawGrid)(canvas.getContext('2d'), {
      scale, layout: of, size, theme,
      month: date.toLocaleDateString('en', { month: 'long' }), year: date.getFullYear(),
      films: (of === 'row' ? front : chunks)[i], page: i + 1, pageCount: chunks.length,
      count: s.watches === s.films ? `${s.films} ${s.films === 1 ? 'film' : 'films'}` : `${s.watches} watches, ${s.films} films`,
      average: s.average ? s.average.toFixed(1) : '',
      fiveStars: films.filter(f => f.rating === 5).length,
      username: $('showName').checked ? username : null,
      ratings: $('showRatings').checked,
      favorite, review: $('showReview').checked ? review : '', faves,
      seed: Number(month.replace('-', '')) + shuffle,
    }, images);
    return canvas;
  };

  const canvases = (layout === 'row' ? front : chunks).map((chunk, i) => {
    const canvas = draw(document.createElement('canvas'), layout, i, SCALE);
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `${names[layout]} recap of ${date.toLocaleDateString('en', { month: 'long', year: 'numeric' })}: ${chunk.map(f => f.title).join(', ')}`);
    return canvas;
  });
  $('preview').replaceChildren(...canvases);
  for (const input of document.querySelectorAll('#thumbs input')) draw(input.nextElementSibling, input.value, 0, 0.25);
  // A group's cover is its first layout.
  for (const group of document.querySelectorAll('#thumbs .group')) draw(group.querySelector('.cover canvas'), group.querySelector('input').value, 0, 0.25);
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

$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText('https://filmrolld.pages.dev');
    $('copy').textContent = 'Link copied';
    setTimeout(() => { $('copy').textContent = 'Copy link'; }, 2000);
  } catch {
    say("Couldn't copy. The link is filmrolld.pages.dev");
  }
};

// First screen: a real Golden ticket for a made-up January, on the posters of the grid example.
const sampleTitles = ['Project Hail Mary', 'Spider-Man: Brand New Day', 'Obsession', 'The Odyssey', 'Michael', 'Backrooms',
  'Disclosure Day', 'The Super Mario Galaxy Movie', 'Resident Evil', 'Toy Story 5', "Lee Cronin's The Mummy",
  'Mortal Kombat II', 'Supergirl', 'The End of Oak Street', 'War Machine', 'The Devil Wears Prada 2'];
const sampleRatings = [4, 4.5, 3, 5, 3.5, 4, 2.5, 4.5, 5, 3, 4, 3.5, 4.5, 2, 4, 5];

async function sample() {
  const films = sampleTitles.map((title, i) => ({ title, rating: sampleRatings[i], watchedDate: `2026-01-${String(i * 2 + 1).padStart(2, '0')}` }));
  // A different size from the grid's, so the browser does not reuse its copy, which a canvas cannot read back.
  const posters = [...document.querySelectorAll('.v-grid img')].map(img => image(img.src.replace('/w154/', '/w342/')));
  const images = new Map((await Promise.all(posters)).map((img, i) => [films[i], img]));
  await Promise.all(FONTS.map(font => document.fonts.load(font))).catch(() => {});
  const canvas = $('sample-ticket');
  canvas.width = 720;
  canvas.height = SIZES.story * 2;
  drawTickets(canvas.getContext('2d'), { scale: 2, layout: 'golden', size: 'story', theme: 'dark', month: 'January', year: 2026,
    films, favorite: films[3], review: '', count: '16 films', average: '3.9', username: null, ratings: true, page: 1, pageCount: 1, seed: 7 }, images);
}
sample();
