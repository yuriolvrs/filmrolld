// The Rewind's sounds. All are made here from tones and noise, except four recordings in sounds/
// (see sounds/README.md for where they come from). A recording that is missing is just not heard.
const KEYS = { music: 'filmrolld-rewind-no-music', effects: 'filmrolld-rewind-no-effects' };
const FILES = { flash: 'sounds/flash.mp3', applause: 'sounds/applause.mp3', switch: 'sounds/switch.mp3', drum: 'sounds/drumroll.mp3' };

let ac, master, fx, bed, noise, musicTimer = 0, reelTimer = 0;
const samples = {};

// Music and effects are switched off separately, and the choice is remembered.
export const off = { music: false, effects: false };
for (const kind of Object.keys(off)) {
  try { off[kind] = localStorage.getItem(KEYS[kind]) === '1'; } catch { /* storage blocked: start with sound */ }
}

const level = () => {
  if (!ac) return;
  bed.gain.value = off.music ? 0 : 0.5;
  master.gain.value = off.effects ? 0 : 1;
};

export function setOff(kind, value) {
  off[kind] = value;
  try { localStorage.setItem(KEYS[kind], value ? '1' : '0'); } catch { /* not remembered */ }
  level();
}

const gain = (value, to) => {
  const node = ac.createGain();
  node.gain.value = value;
  node.connect(to);
  return node;
};

// A note: pitch, start, length, loudness, wave. "to" slides the pitch.
function tone(out, f, t, len, vol, type = 'sine', to) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + len + 0.05);
}

// A burst of noise through a filter: clicks, tears, whooshes.
function hiss(out, t, len, vol, freq, { type = 'bandpass', q = 1, to, rise = 0.004 } = {}) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise;
  s.loop = true;
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + rise);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random());
  s.stop(t + len + 0.05);
}

const times = (n, fn) => { for (let i = 0; i < n; i++) fn(i); };
const pitch = n => 440 * 2 ** ((n - 69) / 12);

// Each effect starts at time t. "n" is its number in a run, or how long it lasts.
const EFFECTS = {
  beep: (o, t) => tone(o, 880, t, 0.14, 0.16),
  chime: (o, t) => [523, 659, 784].forEach((f, i) => { tone(o, f, t + i * 0.14, 1.4, 0.11); tone(o, f * 2, t + i * 0.14, 0.7, 0.03); }),
  tick: (o, t, n = 0) => tone(o, 500 * 2 ** (n / 18), t, 0.05, 0.06, 'triangle'),
  note: (o, t, n = 0) => tone(o, pitch([60, 62, 64, 67, 69, 72, 74][n % 7]), t, 0.4, 0.1, 'triangle'),
  swell: (o, t) => [48, 55, 64, 67, 71].forEach((n, i) => tone(o, pitch(n), t + i * 0.12, 2.2, 0.06, 'triangle')),
  typing: (o, t, len = 2) => times(Math.round(len / 0.11), i => {
    const at = t + i * 0.11 + Math.random() * 0.05;
    tone(o, 1150 + Math.random() * 80, at, 0.022, 0.08, 'sine', 700);
    hiss(o, at, 0.008, 0.08, 2600);
  }),
  // Posters lighting up: a soft bell, one step higher each time.
  glow: (o, t, n = 0) => { const f = pitch([72, 76, 79, 81, 84][n % 5]); tone(o, f, t, 0.9, 0.06); tone(o, f * 2, t, 0.3, 0.012); },
  sparkle: (o, t, n = 0) => { const f = pitch([84, 86, 88, 91, 96][n % 5]); tone(o, f, t, 0.5, 0.05); tone(o, f * 1.5, t + 0.04, 0.35, 0.02); },
  // A person arriving: two warm notes.
  reveal: (o, t) => { tone(o, pitch(60), t, 1, 0.09, 'triangle'); tone(o, pitch(67), t + 0.12, 1.1, 0.08, 'triangle'); },
  // A poster flicked into place, like a card being dealt.
  flick: (o, t, n = 0) => hiss(o, t, 0.09, 0.16, 900 + (n % 4) * 150, { q: 1.2, to: 3800, rise: 0.03 }),
  // A poster laid down on the table.
  card: (o, t) => { hiss(o, t, 0.07, 0.2, 1200, { type: 'lowpass' }); tone(o, 220, t, 0.07, 0.08, 'sine', 110); },
  tear: (o, t) => times(14, i => hiss(o, t + i * 0.022, 0.04, 0.15 + Math.random() * 0.15, 2500 + i * 180, { q: 1.5 })),
  stamp: (o, t) => { tone(o, 150, t, 0.18, 0.3, 'sine', 50); hiss(o, t, 0.08, 0.22, 700, { type: 'lowpass' }); },
  whoosh: (o, t) => hiss(o, t, 0.6, 0.25, 300, { q: 2, to: 4000, rise: 0.3 }),
};

function effect(out, t, name, n) {
  if (!FILES[name]) return EFFECTS[name](out, t, n);
  if (!samples[name]) return;
  const source = ac.createBufferSource();
  source.buffer = samples[name];
  if (name === 'applause') { // the recording runs ten seconds: keep the best two and a half
    const fade = gain(1, out);
    fade.gain.setValueAtTime(1, t + 1.6);
    fade.gain.linearRampToValueAtTime(0, t + 2.5);
    source.connect(fade);
    source.start(t, 0.3, 2.5);
  } else {
    source.connect(name === 'drum' ? gain(0.6, out) : out); // the drum is recorded much louder than the rest
    source.start(t);
  }
}

// The background music: slow lo-fi, four chords round and round.
const BEAT = 0.78, CHORDS = [[50, 65, 69, 72], [43, 65, 71, 74], [48, 64, 67, 71], [45, 64, 67, 72]];
function music(t) {
  CHORDS.forEach((chord, i) => {
    const at = t + i * BEAT * 4;
    chord.forEach((n, k) => tone(bed, pitch(n), at + k * 0.03, BEAT * 3.6, k ? 0.05 : 0.11, 'triangle'));
    times(4, x => {
      const beat = at + x * BEAT;
      if (x % 2) hiss(bed, beat, 0.12, 0.08, 1800);
      else tone(bed, 100, beat, 0.2, 0.2, 'sine', 45);
      hiss(bed, beat + BEAT / 2, 0.04, 0.035, 7000, { type: 'highpass' });
    });
  });
  const next = t + BEAT * 16;
  musicTimer = setTimeout(() => music(next), (next - ac.currentTime - 0.3) * 1000);
}

// Call from a tap: browsers only let sound start from one.
export function start() {
  if (!ac) {
    const Context = window.AudioContext ?? window.webkitAudioContext;
    if (!Context) return;
    ac = new Context();
    master = gain(1, ac.destination); // effects
    bed = gain(0.5, ac.destination); // music
    level();
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    for (const [name, url] of Object.entries(FILES)) {
      fetch(url).then(res => res.ok ? res.arrayBuffer() : Promise.reject()).then(bytes => ac.decodeAudioData(bytes))
        .then(buffer => { samples[name] = buffer; }, () => {});
    }
    document.addEventListener('visibilitychange', () => { document.hidden ? ac.suspend() : musicTimer && ac.resume(); });
  }
  ac.resume();
  if (!musicTimer) music(ac.currentTime + 0.1);
}

export function stop() {
  clearTimeout(musicTimer);
  musicTimer = 0;
  reel(false);
  silence();
  ac?.suspend();
}

// The reel whirring while the films load.
export function reel(on) {
  clearInterval(reelTimer);
  reelTimer = 0;
  if (!ac || !on) return;
  const whirr = () => times(8, i => { const t = ac.currentTime + i * 0.07; hiss(master, t, 0.04, 0.09, 2200, { q: 3 }); hiss(master, t + 0.03, 0.02, 0.05, 900); });
  whirr();
  reelTimer = setInterval(whirr, 560);
}

// The effects of the page on screen. Leaving the page cuts them off.
export function silence() {
  fx?.disconnect();
  fx = null;
}

// cues: [seconds from now, effect, number]
export function cue(cues) {
  if (!ac) return;
  silence();
  fx = gain(1, master);
  for (const [at, name, n] of cues) effect(fx, ac.currentTime + at, name, n);
}
