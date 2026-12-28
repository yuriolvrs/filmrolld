import { filmsFromExport, monthFilms, monthOf, defaultMonth, filmKey } from './lib/films.js';
import { readZip } from './lib/zip.js';
import { starText } from './lib/grid.js';
import { showRecap } from './recap.js';
import { showRewind } from './rewind.js';
import { fade } from './motion.js';
import { pack, unpack } from './lib/keep.js';
import { TITLED } from './lib/tickets.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const stars = r => starText(r) || 'No rating';
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const monthName = m => new Date(`${m}-15`).toLocaleDateString('en', { month: 'long', year: 'numeric' });
const named = film => film.year ? `${film.title} (${film.year})` : film.title;
const poster = (size, path) => `https://image.tmdb.org/t/p/${size}${path}`;
const plain = text => new DOMParser().parseFromString(text.replace(/<br\s*\/?>/gi, ' '), 'text/html').body.textContent.replace(/\s+/g, ' ').trim();

let state = null; // { films, username, source: 'zip' | 'feed' | 'manual', exported?, picked?, favorite?, faves?, screens?: { month: films }, front? }
const posters = new Map(); // film key -> lookup promise

async function api(path) {
  const res = await fetch(path);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(body.error ?? 'server'), { code: body.error });
  return body;
}

function lookup(film) {
  const key = film.tmdbId ? `id:${film.tmdbId}` : filmKey(film);
  if (!posters.has(key)) {
    const query = film.tmdbId ? { id: film.tmdbId } : { title: film.title, year: film.year ?? '' };
    const request = api(`api/film?${new URLSearchParams(query)}`).then(r => r.film);
    request.catch(() => posters.delete(key));
    posters.set(key, request);
  }
  return posters.get(key);
}

// Six lookups at a time, so a long month does not fire them all at once.
let running = 0;
const waiting = [];
async function queued(task) {
  if (running >= 6) await new Promise(go => waiting.push(go));
  else running++;
  try { return await task(); }
  finally { const next = waiting.shift(); if (next) next(); else running--; }
}

let slowed = false; // the lookup refused us for going too fast (D-48)

async function findPosters(films) {
  const missing = films.filter(f => f.posterUrl === undefined);
  await Promise.all(missing.map(f => queued(async () => {
    try {
      const match = await lookup(f);
      f.tmdbId ??= match?.tmdbId;
      f.tv = match?.tv;
      f.genre = match?.genre;
      f.posterUrl = match?.posterUrl ?? null;
      draw();
    } catch (error) { slowed ||= error.code === 'slow-down'; } // stays undefined, so it can be retried
  })));
}

const shown = () => monthFilms(state.films, $('month').value, $('reviewed').checked);
const reviewOf = film => film.blurb ?? plain(film.reviewText ?? '');
// Highest rated first, preferring ones with a review.
const ranked = films => [...films].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || Boolean(b.reviewText) - Boolean(a.reviewText));
const best = films => ranked(films)[0];
// Layouts that take several picks. Until any are tapped, the highest rated fill them, each film once.
const picks = { row: { key: 'faves', max: 4, word: 'Four' }, counter: { key: 'screens', max: 3, word: 'Three' } };
const pickedFor = ({ key, max }, films) => (state[key]?.[$('month').value]
  ?? ranked(films).filter((f, i, all) => all.findIndex(g => filmKey(g) === filmKey(f)) === i).slice(0, max)).filter(f => films.includes(f));

function notice() {
  const month = $('month').value;
  if (state.source === 'feed') {
    const full = state.films.length >= 10 && state.films[0].watchedDate >= `${month}-01`;
    return `A username only gets your latest 10 diary entries.${full ? ' This month may be incomplete.' : ''} You can add films below, or upload your export to get everything.`;
  }
  if (state.exported && state.exported.startsWith(month) && month < monthOf(new Date()))
    return `This export was made on ${state.exported}. Anything you logged after that is missing.`;
  return '';
}

// A row of posters. Buttons are kept between redraws, so scrolling and focus stay put.
function rail(box, cache, films, tap, paint) {
  const nodes = films.map(film => {
    if (!cache.has(film)) {
      const button = el('button', { type: 'button' }, el('span'), el('b'), el('small'));
      button.onclick = () => tap(film);
      cache.set(film, button);
    }
    const button = cache.get(film);
    const [art, name, note] = button.children;
    if (art.dataset.src !== (film.posterUrl ?? film.title)) {
      art.dataset.src = film.posterUrl ?? film.title;
      art.replaceChildren(film.posterUrl
        ? el('img', { crossOrigin: 'anonymous', src: film.posterUrl, alt: '', loading: 'lazy' })
        : el('span', { className: 'card' }, film.title));
    }
    name.textContent = film.title;
    paint(film, button, note);
    return button;
  });
  if (nodes.length !== box.children.length || nodes.some((n, i) => box.children[i] !== n)) {
    const left = box.scrollLeft;
    box.replaceChildren(...nodes);
    box.scrollLeft = left;
  }
}

const choicesFor = new Map(); // TMDB film -> promise of its poster paths
function posterPaths(film) {
  const key = `${film.tmdbId}|${film.tv ? 1 : 0}`;
  if (!choicesFor.has(key)) {
    const request = api(`api/film?${new URLSearchParams({ posters: film.tmdbId, tv: film.tv ? 1 : 0 })}`).then(r => r.posters);
    request.catch(() => choicesFor.delete(key));
    choicesFor.set(key, request);
  }
  return choicesFor.get(key);
}

// A title search, used to add a film and to replace a wrong match.
function search(initial, choose) {
  const input = el('input', { type: 'search', value: initial, placeholder: 'Film title', enterKeyHint: 'search' });
  input.setAttribute('aria-label', 'Film title');
  const status = el('p', { className: 'hint' });
  status.setAttribute('role', 'status');
  const list = el('ul', { className: 'results' });
  let timer = 0, asked = 0;
  async function find() {
    const q = input.value.trim(), mine = ++asked;
    list.replaceChildren();
    status.textContent = q ? 'Searching…' : '';
    if (!q) return;
    try {
      const { films } = await api(`api/film?${new URLSearchParams({ q })}`);
      if (mine !== asked) return;
      status.textContent = films.length ? '' : 'No films found. Try another spelling.';
      list.replaceChildren(...films.map(match => {
        const button = el('button', { type: 'button' },
          match.posterUrl ? el('img', { crossOrigin: 'anonymous', src: match.posterUrl, alt: '' }) : '', named(match));
        button.onclick = () => choose(match);
        return el('li', {}, button);
      }));
    } catch {
      if (mine === asked) status.textContent = "Couldn't search. Check your connection and try again.";
    }
  }
  input.oninput = () => { clearTimeout(timer); timer = setTimeout(find, 350); };
  input.onkeydown = event => { if (event.key === 'Enter') { event.preventDefault(); clearTimeout(timer); find(); } };
  if (initial) find();
  // Clears the box for the next title.
  const next = text => { clearTimeout(timer); asked++; input.value = ''; list.replaceChildren(); status.textContent = text; input.focus(); };
  return { node: el('div', {}, input, status, list), input, next };
}

// With `several`, the box stays open so films can be added one after another.
function openSearch(title, initial, choose, several) {
  const { node, input, next } = search(initial, match => {
    if (!several) $('search-dialog').close();
    choose(match);
    if (several) next(`Added ${named(match)}.`);
  });
  $('search-dialog').querySelector('form button').textContent = several ? 'Done' : 'Close';
  $('search-title').textContent = title;
  $('search-box').replaceChildren(node);
  $('search-dialog').showModal();
  input.focus();
  input.select();
}

const fromMatch = m => ({ title: m.title, year: m.year, tmdbId: m.tmdbId, tv: m.tv, genre: m.genre, posterUrl: m.posterUrl });

// The details of one film: poster, rating, date, rewatch, wrong match, leave out.
function panel(film) {
  const title = el('div');
  const change = el('button', { type: 'button', className: 'quiet', textContent: 'Wrong film? Change it' });
  const out = el('button', { type: 'button' });
  change.onclick = () => openSearch('Change film', film.title, match => {
    Object.assign(film, fromMatch(match));
    refresh();
  });
  out.onclick = () => { film.excluded = !film.excluded; draw(); };

  const choices = el('div', { className: 'rail posters' });
  const note = el('p', { className: 'label' }, 'Poster');
  if (film.tmdbId) posterPaths(film).then(paths => {
    choices.replaceChildren(...paths.map((path, i) => {
      const button = el('button', { type: 'button' }, el('img', { src: poster('w154', path), alt: '', loading: 'lazy' }));
      button.dataset.url = poster('w342', path);
      button.setAttribute('aria-label', `Poster ${i + 1} of ${paths.length}`);
      button.onclick = () => {
        // Every watch of the film gets the same poster.
        const key = filmKey(film);
        for (const f of state.films) if (filmKey(f) === key) Object.assign(f, { posterUrl: poster('w342', path), tmdbId: film.tmdbId, tv: film.tv });
        draw();
      };
      return button;
    }));
    if (!paths.length) note.textContent = 'No other posters for this film.';
    sync();
  }).catch(() => { note.textContent = "Couldn't load posters. Check your connection and tap the film again."; editing = null; });
  else note.textContent = '';

  const rating = el('select');
  rating.append(new Option('No rating', ''), ...Array.from({ length: 10 }, (_, i) => (10 - i) / 2).map(r => new Option(starText(r), r)));
  rating.onchange = () => { film.rating = Number(rating.value) || null; draw(); };
  const date = el('input', { type: 'date', required: true, min: '1888-01-01' });
  date.onchange = () => {
    // Typing a year arrives digit by digit (0002, 0020, ...), so wait for a whole one.
    if (date.value < date.min) return;
    film.watchedDate = date.value;
    months();
    draw();
  };
  const rewatch = el('input', { type: 'checkbox' });
  rewatch.onchange = () => { film.rewatch = rewatch.checked; draw(); };
  const row = (label, control) => el('label', { className: 'row' }, el('span', {}, label), control);

  const node = el('div', { className: 'panel' },
    el('div', { className: 'top' }, el('div', {}, title, change), out),
    note, choices, row('Rating', rating), row('Watched on', date), row('Rewatch', rewatch));
  function sync() {
    title.textContent = named(film);
    out.textContent = film.excluded ? 'Put back' : 'Leave out';
    rating.value = film.rating ?? '';
    date.value = film.watchedDate;
    rewatch.checked = Boolean(film.rewatch);
    for (const b of choices.children) b.setAttribute('aria-pressed', b.dataset.url === film.posterUrl);
  }
  return { node, sync, film, tmdbId: film.tmdbId };
}

let editing = null;
const filmButtons = new Map(), favoriteButtons = new Map();

// PC layout, the same width as in index.html (D-96).
const wide = matchMedia('(min-width: 72rem)');
const editor = $('editor'); // held, because redrawing the poster grid takes it out of the page for a moment

function point() {
  const button = $('film-rail').querySelector(':scope > [aria-pressed=true]'), box = editor;
  if (!button || !box.offsetWidth) return;
  const b = button.getBoundingClientRect(), o = box.getBoundingClientRect(), at = b.left + b.width / 2 - o.left;
  box.style.setProperty('--x', `${at}px`);
  box.classList.toggle('off', at < 24 || at > o.width - 24);
}
// The details sit below the posters; on PC they open under the picked film's row.
function place() {
  const rail = $('film-rail'), picked = wide.matches && rail.querySelector(':scope > [aria-pressed=true]');
  const after = picked ? [...rail.querySelectorAll(':scope > button')].filter(b => b.offsetTop === picked.offsetTop).at(-1) : rail;
  if (after.nextElementSibling !== editor) after.after(editor);
  point();
}
$('film-rail').onscroll = point;
addEventListener('resize', place);

// On PC the layout picker is its own column on the left.
function dock() {
  if (wide.matches) $('results').prepend($('thumbs'));
  else $('thumbs-cue').before($('thumbs'));
}
wide.onchange = () => { dock(); draw(); place(); };
dock();

// The picked poster stays under the mouse while the details move to its row.
function pickFilm(film) {
  const button = filmButtons.get(film), top = button.getBoundingClientRect().top;
  state.picked = film;
  draw();
  $('sections').scrollTop += button.getBoundingClientRect().top - top;
}

// The rail keeps a button's first handler, so this reads the layout and picks at tap time.
function pickFavorite(film) {
  const many = picks[document.querySelector('input[name=layout]:checked').value];
  if (!many) state.favorite = film;
  else {
    const month = $('month').value, chosen = state.front;
    if (chosen.includes(film)) (state[many.key] ??= {})[month] = chosen.filter(f => f !== film);
    else if (chosen.length < many.max) (state[many.key] ??= {})[month] = [...chosen, film];
    else { $('fav-hint').textContent = `${many.word} is the most. Tap one of your picks to remove it first.`; return; }
  }
  draw();
}

function draw() {
  if (!state) return;
  const focused = document.activeElement;
  const films = shown(), included = films.filter(f => !f.excluded);
  if (!films.includes(state.picked)) state.picked = films[0];

  rail($('film-rail'), filmButtons, films, pickFilm, (film, button, note) => {
    button.className = film.excluded ? 'out' : '';
    button.setAttribute('aria-pressed', film === state.picked);
    note.textContent = film.excluded ? 'Left out' : stars(film.rating) + (film.rewatch ? ' ↻' : '');
  });
  $('film-hint').hidden = !films.length;
  $('film-hint').textContent = wide.matches ? 'Click a film to edit it.' : 'Swipe and tap a film to edit it below.';
  if (!state.picked) { editing = null; editor.replaceChildren(); }
  else if (editing?.film !== state.picked || editing.tmdbId !== state.picked.tmdbId) {
    editing = panel(state.picked);
    editor.replaceChildren(editing.node);
    fade(editing.node);
  }
  editor.hidden = !state.picked;
  editing?.sync();
  place();
  if (focused !== document.activeElement && focused?.isConnected) focused.focus({ preventScroll: true });

  const layout = document.querySelector('input[name=layout]:checked').value;
  const isFavorite = ['fav', 'golden', 'pick', 'vending', 'wallet'].includes(layout);
  $('titles-row').hidden = !(layout in TITLED);
  $('showTitles').checked = state.titles?.[layout] ?? TITLED[layout] ?? false;
  $('shuffle-row').hidden = !['roll', 'stubs', 'card', 'golden', 'printed', 'upright'].includes(layout);
  $('shuffle-label').textContent = layout === 'card' ? 'Stamps' : 'Ticket colors';
  const favorite = included.includes(state.favorite) ? state.favorite : best(included);
  // Favorites takes up to four and the ticket counter's screens three, in the order tapped.
  const many = picks[layout];
  const faves = pickedFor(picks.row, included), screens = pickedFor(picks.counter, included);
  const chosen = state.front = many ? (layout === 'row' ? faves : screens) : [];
  $('fav-section').hidden = !(isFavorite || many) || !included.length;
  $('fav-title').textContent = layout === 'row' ? 'Favorites' : many ? 'Now showing' : 'Favorite of the month';
  $('fav-hint').textContent = !many ? (wide.matches ? 'Click to pick your favorite.' : 'Swipe and tap to pick your favorite.')
    : layout === 'counter' && !chosen.length ? 'Pick up to three. Until then, your highest rated are showing.'
    : `Pick up to ${many.word.toLowerCase()}. ${chosen.length} picked.`;
  // The vending machine and wallet show the favorite without a review.
  const noReview = Boolean(many) || ['vending', 'wallet'].includes(layout);
  $('review-row').hidden = noReview;
  rail($('fav-rail'), favoriteButtons, included, pickFavorite, (film, button, note) => {
    const n = chosen.indexOf(film) + 1;
    button.setAttribute('aria-pressed', many ? n > 0 : film === favorite);
    if (n) button.dataset.n = n; else delete button.dataset.n;
    note.textContent = stars(film.rating);
  });
  $('review-box').hidden = noReview || !$('showReview').checked;
  const review = favorite ? reviewOf(favorite) : '';
  if (document.activeElement !== $('review')) $('review').value = review;

  // Set only when it changes, so a screen reader says it once.
  const said = !films.length && state.source === 'manual' ? `No films in ${monthName($('month').value)} yet. Press "+ Add a film".`
    : !films.length ? `No ${$('reviewed').checked ? 'reviewed ' : ''}films in ${monthName($('month').value)}. ${notice()}`
    : !included.length ? 'Every film is left out. Put one back to make your image.'
    : notice();
  if ($('notice').textContent !== said) $('notice').textContent = said;
  showRecap({ films: included, month: $('month').value, username: state.username, favorite, review, faves, screens, titles: state.titles, shuffle: state.shuffle ?? 0 });
  state.current = favorite;
}

function months(chosen = $('month').value || defaultMonth()) {
  const now = new Date();
  // A hand-made list starts empty, so it offers the past year to fill in.
  const past = state.source === 'manual' ? Array.from({ length: 12 }, (_, i) => monthOf(new Date(now.getFullYear(), now.getMonth() - i, 1))) : [];
  const all = new Set([defaultMonth(), chosen, ...past, ...state.films.map(f => f.watchedDate.slice(0, 7))]);
  $('month').replaceChildren(...[...all].sort().reverse().map(m =>
    new Option(monthName(m) + (m === monthOf(new Date()) ? ' so far' : ''), m)));
  $('month').value = chosen;
}

let run = 0;
async function refresh() {
  const mine = ++run;
  draw();
  $('retry').hidden = true;
  $('posters').textContent = shown().some(f => f.posterUrl === undefined) ? 'Finding posters…' : '';
  slowed = false;
  await findPosters(shown());
  if (mine !== run) return;
  const failed = shown().filter(f => f.posterUrl === undefined).length;
  const why = slowed ? 'Too many tries in a row. Wait a minute, then try again.' : 'Check your connection and try again.';
  $('posters').textContent = failed ? `${plural(failed, 'poster')} couldn't load. ${why}` : '';
  $('retry').hidden = !failed;
}

function load(next, month = defaultMonth()) {
  state = next;
  $('name-row').hidden = !state.username;
  $('reviewed-row').hidden = state.source === 'manual';
  document.body.classList.add('loaded');
  // Under the whole page it would push the pinned image and Save button up at the end of a scroll.
  $('sections').append(document.querySelector('footer'));
  $('status').textContent = '';
  $('results').hidden = false;
  months(month);
  showRewind(state);
  scrollTo(0, 0);
  refresh();
}

// A message goes right under what caused it, or it lands below the screen on a phone.
const tell = (after, text) => {
  after.after($('status'));
  $('status').textContent = text;
};

$('zip').onchange = async () => {
  const file = $('zip').files[0];
  if (!file) return;
  const upload = $('zip').parentElement;
  tell(upload, 'Reading your export…');
  try {
    const files = await readZip(await file.arrayBuffer(), ['diary.csv', 'reviews.csv', 'profile.csv', 'ratings.csv']);
    load({ ...filmsFromExport(files), source: 'zip', exported: file.name.match(/\d{4}-\d{2}-\d{2}/)?.[0] });
  } catch {
    tell(upload, "That file isn't a Letterboxd export. Pick the ZIP you downloaded from Letterboxd, without unzipping it.");
  }
  $('zip').value = '';
};

const feedErrors = {
  'unknown-user': 'Letterboxd has no public diary under that username. Check the spelling.',
  'bad-username': 'Usernames use only letters, numbers and underscores.',
  'slow-down': 'Too many tries in a row. Wait a minute, then try again.',
};

// Phone keyboards add a space after a suggested word, and people type the @.
$('user').oninput = () => {
  const clean = $('user').value.replace(/^@|\s/g, '');
  if (clean !== $('user').value) $('user').value = clean;
};

$('byname').onsubmit = async event => {
  event.preventDefault();
  const username = $('user').value.trim();
  const form = $('byname'), button = form.querySelector('button');
  button.disabled = true;
  tell(form, 'Getting your films…');
  try {
    const { films } = await api(`api/feed?${new URLSearchParams({ user: username })}`);
    load({ films, username, source: 'feed' });
  } catch (error) {
    tell(form, feedErrors[error.code]
      ?? (navigator.onLine ? "Couldn't reach Letterboxd. Try again, or upload your export." : "You're offline. Reconnect and try again."));
  }
  button.disabled = false;
};

// A ZIP can be dropped anywhere on the first screen. Elsewhere a stray drop must not leave the page.
const dropZone = $('zip').parentElement;
const hasFile = event => event.dataTransfer?.types.includes('Files');
addEventListener('dragover', event => {
  if (!hasFile(event)) return;
  event.preventDefault();
  dropZone.classList.toggle('over', !state);
});
addEventListener('dragleave', event => { if (!event.relatedTarget) dropZone.classList.remove('over'); });
addEventListener('drop', event => {
  if (!hasFile(event)) return;
  event.preventDefault();
  dropZone.classList.remove('over');
  if (state) return;
  $('zip').files = event.dataTransfer.files;
  $('zip').onchange();
});

$('month').onchange = $('reviewed').onchange = $('retry').onclick = refresh;
for (const input of document.querySelectorAll('input[type=radio], #showName, #showRatings, #showReview')) input.onchange = draw;
// Scrolls a group to the left edge while it and its neighbours are still changing width.
function follow(group) {
  const thumbs = $('thumbs'), from = thumbs.scrollLeft, start = performance.now();
  const length = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 300;
  const step = now => {
    const t = length ? Math.min(1, (now - start) / length) : 1;
    thumbs.scrollTo({ left: from + (group.offsetLeft - 8 - from) * (1 - (1 - t) ** 3), behavior: 'instant' });
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// Says the strip moves, only while some of it is off screen.
const overflow = new ResizeObserver(() => { $('thumbs-cue').hidden = $('thumbs').scrollWidth <= $('thumbs').clientWidth + 1; });
for (const node of [$('thumbs'), ...document.querySelectorAll('.group')]) overflow.observe(node);

// Tapping a group opens it on the layout last picked there; tapping the open one closes it.
const lastLayout = new Map();
for (const group of document.querySelectorAll('.group')) {
  const cover = group.querySelector('.cover');
  cover.onclick = () => {
    const opening = !group.classList.contains('open');
    for (const other of document.querySelectorAll('.group')) {
      other.classList.toggle('open', opening && other === group);
      other.querySelector('.cover').setAttribute('aria-expanded', opening && other === group);
    }
    if (!opening) return; // the picture stays as it is
    (lastLayout.get(group) ?? group.querySelector('input')).checked = true;
    follow(group);
    draw();
  };
  for (const input of group.querySelectorAll('input')) input.onchange = () => { lastLayout.set(group, input); draw(); };
}
// Each layout remembers its own choice.
$('showTitles').onchange = () => {
  (state.titles ??= {})[document.querySelector('input[name=layout]:checked').value] = $('showTitles').checked;
  draw();
};
$('shuffle').onclick = () => { state.shuffle = (state.shuffle ?? 0) + 1; draw(); };
$('review').oninput = () => { state.current.blurb = $('review').value; draw(); };

// Starting over forgets what this tab kept, then reloads.
$('restart').onclick = () => {
  if (!confirm('Start over? Your changes will be lost.')) return;
  state = null;
  sessionStorage.removeItem(KEPT);
  sessionStorage.removeItem('filmrolld-picks');
  location.reload();
};

const addFilm = () => openSearch('Add a film', '', match => {
  const month = $('month').value, today = new Date();
  // Today if the month is running, otherwise its last day.
  const day = month === monthOf(today) ? today.getDate() : new Date(month.slice(0, 4), month.slice(5), 0).getDate();
  const film = { ...fromMatch(match), watchedDate: `${month}-${String(day).padStart(2, '0')}`, rating: null, rewatch: false, reviewText: null };
  state.films.push(film);
  state.picked = film;
  $('reviewed').checked = false; // or the new film, which has no review, would be hidden
  refresh();
  $('film-rail').scrollLeft = $('film-rail').scrollWidth;
  if (wide.matches) filmButtons.get(film)?.scrollIntoView({ block: 'nearest' });
}, true);
$('add').onclick = addFilm;
// A pasted address stays in the browser; a tapped link can open the Letterboxd app.
$('copy-link').onclick = async () => {
  const button = $('copy-link');
  const link = $('help').querySelector('a').href;
  try {
    await navigator.clipboard.writeText(link);
    button.querySelector('span').textContent = 'Link copied';
  } catch {
    button.replaceWith(link); // no clipboard access: show the address to copy by hand
  }
};
$('by-hand').onclick = () => {
  load({ films: [], username: '', source: 'manual' });
  addFilm();
};

// A refresh keeps the films, edits and choices until the tab is closed. Nothing leaves the browser (D-72).
const KEPT = 'filmrolld';
const boxes = ['reviewed', 'showName', 'showRatings', 'showReview'];
const radios = ['layout', 'size', 'theme'];

function keep() {
  if (!state) return;
  try {
    sessionStorage.removeItem(KEPT); // never leave an older copy behind if the new one does not fit
    sessionStorage.setItem(KEPT, JSON.stringify({
      state: pack(state), month: $('month').value,
      boxes: boxes.map(id => $(id).checked),
      radios: radios.map(name => document.querySelector(`input[name=${name}]:checked`).value),
    }));
  } catch { /* storage full or blocked: a refresh asks for the export again */ }
}
addEventListener('pagehide', keep);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') keep(); });

function restore() {
  try {
    const kept = JSON.parse(sessionStorage.getItem(KEPT));
    if (!kept) return;
    boxes.forEach((id, i) => { $(id).checked = kept.boxes[i]; });
    radios.forEach((name, i) => {
      const input = document.querySelector(`input[name=${name}][value="${kept.radios[i]}"]`);
      if (input) input.checked = true;
    });
    const layout = document.querySelector('input[name=layout]:checked'), group = layout.closest('.group');
    for (const other of document.querySelectorAll('.group')) {
      other.classList.toggle('open', other === group);
      other.querySelector('.cover').setAttribute('aria-expanded', other === group);
    }
    lastLayout.set(group, layout);
    load(unpack(kept.state), kept.month);
    $('thumbs').scrollLeft = group.offsetLeft - 8;
  } catch { sessionStorage.removeItem(KEPT); }
}
restore();
