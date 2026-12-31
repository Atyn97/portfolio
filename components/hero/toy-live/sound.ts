const MASTER = 0.35;
const MEOW_FILES = {
  loader: "/sounds/meow-loader.mp3",
  waffle: "/sounds/meow-waffle.mp3",
  cookie: "/sounds/meow-cookie.mp3",
  tiramisu: "/sounds/meow-tiramisu.mp3",
} as const;

type MeowId = keyof typeof MEOW_FILES;
type CatId = Exclude<MeowId, "loader">;
type CubeSurface = "desk" | "shelf" | "floor" | "rug";

// Per-cat playback. fadeOut (seconds) eases the sound away if the reaction ends first.
const CAT_SOUNDS: Record<CatId, { volume: number; fadeOut?: number }> = {
  cookie: { volume: 1.2 }, // small meow
  waffle: { volume: 1.2, fadeOut: 0.5 }, // soft purr
  tiramisu: { volume: 0.9 }, // short hiss, a little quieter than the meow
};

type CatReaction = {
  src?: AudioBufferSourceNode;
  gain?: GainNode;
  endsAt?: number;
};

type PlantId = "monstera" | "desk" | "shelf";
type Rustle = {
  swishes: [number, number];
  length: [number, number];
  swish: number; // share of the whole rustle each swish lasts
  freq: number;
  cutoff: number;
  volume: number;
};

const BIG_RUSTLE: Rustle = { swishes: [3, 4], length: [0.35, 0.5], swish: 0.5, freq: 1300, cutoff: 3200, volume: 0.17 };
const SMALL_RUSTLE: Rustle = { swishes: [2, 2], length: [0.18, 0.25], swish: 0.65, freq: 2900, cutoff: 6000, volume: 0.11 };
const RUSTLES: Record<PlantId, Rustle> = { monstera: BIG_RUSTLE, desk: SMALL_RUSTLE, shelf: SMALL_RUSTLE };
const RUSTLE_GAP_MS = 500;

type Knock = { freq: number; length: number; volume: number; click: number; clickFreq: number };
const BUTTON_SOUNDS: Record<"hover" | "press" | "release", Knock> = {
  hover: { freq: 420, length: 0.03, volume: 0.018, click: 0.02, clickFreq: 1800 },
  press: { freq: 190, length: 0.07, volume: 0.09, click: 0.05, clickFreq: 1200 },
  release: { freq: 270, length: 0.04, volume: 0.055, click: 0.045, clickFreq: 1700 },
};
const RELEASE_GAP = 0.09;

type AudioCtor = typeof AudioContext;

let owners = 0;
let started = false;
let enabled = false;
let unlocked = false;
let hidden = false;
let heroVisible = true;
let typingWanted = false;
let typingTimer = 0;
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let limiter: DynamicsCompressorNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let button: HTMLButtonElement | null = null;
let observer: IntersectionObserver | null = null;
let lastScrapeAt = 0;
let brickVoices = 0;
let stopCount = 0;
const movingLetters = new Set<string>();
const reactingCats = new Map<CatId, CatReaction>();
const meowCache = new Map<MeowId, AudioBuffer | null>();
const meowPending = new Map<MeowId, Promise<AudioBuffer | null>>();
const liveNodes = new Set<AudioScheduledSourceNode>();
let leafBuf: AudioBuffer | null = null;
let cueListeners: AbortController | null = null;
let lastPressAt = -1;
const lastRustle = new Map<PlantId, number>();
const turnNodes = new Set<AudioScheduledSourceNode>();
let turnClickAt = 0;

function audioCtor(): AudioCtor | null {
  if (typeof window === "undefined") return null;
  return window.AudioContext || (window as Window & { webkitAudioContext?: AudioCtor }).webkitAudioContext || null;
}

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

function canPlay() {
  return enabled && unlocked && !hidden && !!ctx && ctx.state === "running" && !!master;
}

function track(node: AudioScheduledSourceNode) {
  liveNodes.add(node);
  node.addEventListener("ended", () => liveNodes.delete(node));
}

function stopLive() {
  stopCount += 1;
  for (const node of liveNodes) {
    try {
      node.stop();
    } catch {
      /* already stopped */
    }
  }
  liveNodes.clear();
  turnNodes.clear();
  brickVoices = 0;
}

function makeNoise(context: AudioContext) {
  const length = Math.floor(context.sampleRate * 1.2);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function ensureGraph() {
  if (ctx && master && limiter) return ctx;
  const Ctor = audioCtor();
  if (!Ctor) return null;
  ctx = new Ctor();
  master = ctx.createGain();
  master.gain.value = MASTER;
  limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -16;
  limiter.knee.value = 8;
  limiter.ratio.value = 14;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.14;
  master.connect(limiter);
  limiter.connect(ctx.destination);
  noiseBuf = makeNoise(ctx);
  return ctx;
}

async function unlockFromGesture() {
  unlocked = true;
  if (!enabled) return;
  const context = ensureGraph();
  if (!context) return;
  try {
    if (context.state === "suspended") await context.resume();
  } catch {
    /* autoplay policies can still block resume */
  }
  if (enabled) void loadMeows();
  syncTyping();
}

function noiseSource() {
  if (!ctx || !noiseBuf) return null;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  track(src);
  return src;
}

function envGain(peak: number, attack: number, hold: number, release: number) {
  if (!ctx || !master) return null;
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), now + attack);
  gain.gain.setValueAtTime(Math.max(0.0002, peak), now + attack + hold);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + attack + hold + release);
  gain.connect(master);
  return gain;
}

function playTypingClick() {
  if (!canPlay() || !ctx) return;
  const src = noiseSource();
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = rand(980, 1480);
  filter.Q.value = rand(1.4, 2.2);
  const peak = rand(0.045, 0.07);
  const gain = envGain(peak, 0.004, 0.006, rand(0.018, 0.028));
  if (!src || !gain) return;
  src.connect(filter);
  filter.connect(gain);
  const now = ctx.currentTime;
  src.start(now);
  src.stop(now + 0.05);

  const body = ctx.createOscillator();
  body.type = "triangle";
  body.frequency.value = rand(168, 214);
  const bodyGain = envGain(rand(0.018, 0.03), 0.003, 0.004, 0.03);
  if (!bodyGain) return;
  track(body);
  body.connect(bodyGain);
  body.start(now);
  body.stop(now + 0.05);
}

function stopTyping() {
  if (typingTimer) {
    window.clearTimeout(typingTimer);
    typingTimer = 0;
  }
}

function scheduleTyping() {
  stopTyping();
  if (!canPlay() || !typingWanted || !heroVisible) return;
  playTypingClick();
  typingTimer = window.setTimeout(scheduleTyping, rand(118, 168));
}

function syncTyping() {
  if (canPlay() && typingWanted && heroVisible) scheduleTyping();
  else stopTyping();
}

function playBrickScrape(speed: number, size: number) {
  if (!canPlay() || !ctx) return false;
  const nowMs = performance.now();
  if (nowMs - lastScrapeAt < 90) return false;
  if (brickVoices >= 4) return false;
  lastScrapeAt = nowMs;
  brickVoices += 1;
  const src = noiseSource();
  const grit = ctx.createBiquadFilter();
  grit.type = "bandpass";
  grit.frequency.value = rand(280, 460);
  grit.Q.value = rand(0.7, 1.15);
  const low = ctx.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = rand(900, 1300);
  const dur = rand(0.12, 0.2);
  const loud = clamp(0.028 + speed * 0.018 + size * 0.02, 0.024, 0.055);
  const gain = envGain(loud, 0.018, dur * 0.45, dur * 0.5);
  if (!src || !gain) {
    brickVoices = Math.max(0, brickVoices - 1);
    return false;
  }
  src.connect(grit);
  grit.connect(low);
  low.connect(gain);
  const now = ctx.currentTime;
  src.start(now);
  src.stop(now + dur + 0.04);
  window.setTimeout(() => {
    brickVoices = Math.max(0, brickVoices - 1);
  }, (dur + 0.05) * 1000);
  return true;
}

function playBrickTock(speed: number) {
  if (!canPlay() || !ctx) return;
  if (brickVoices >= 4) return;
  brickVoices += 1;
  const now = ctx.currentTime;
  const dur = rand(0.06, 0.09);
  const thud = ctx.createOscillator();
  thud.type = "sine";
  thud.frequency.setValueAtTime(rand(118, 156), now);
  thud.frequency.exponentialRampToValueAtTime(rand(78, 98), now + dur);
  const thudGain = envGain(clamp(0.05 + speed * 0.02, 0.045, 0.08), 0.004, 0.01, dur);
  track(thud);
  if (thudGain) {
    thud.connect(thudGain);
    thud.start(now);
    thud.stop(now + dur + 0.03);
  }
  const click = noiseSource();
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = rand(1400, 1900);
  const clickGain = envGain(0.018, 0.002, 0.004, 0.018);
  if (click && clickGain) {
    click.connect(hp);
    hp.connect(clickGain);
    click.start(now);
    click.stop(now + 0.03);
  }
  window.setTimeout(() => {
    brickVoices = Math.max(0, brickVoices - 1);
  }, (dur + 0.04) * 1000);
}

function playCubePickup() {
  if (!canPlay() || !ctx) return;
  const now = ctx.currentTime;
  const click = noiseSource();
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = rand(2100, 2800);
  bp.Q.value = 2.4;
  const gain = envGain(0.055, 0.002, 0.006, 0.028);
  if (click && gain) {
    click.connect(bp);
    bp.connect(gain);
    click.start(now);
    click.stop(now + 0.045);
  }
  const ping = ctx.createOscillator();
  ping.type = "square";
  ping.frequency.value = rand(1680, 1980);
  const pingGain = envGain(0.012, 0.002, 0.004, 0.02);
  track(ping);
  if (pingGain) {
    ping.connect(pingGain);
    ping.start(now);
    ping.stop(now + 0.03);
  }
}

function playCubeLand(surface: CubeSurface, speed: number) {
  if (!canPlay() || !ctx) return;
  const now = ctx.currentTime;
  const impact = clamp(speed / 1.6, 0.35, 1);
  const muffled = surface === "rug";
  const hard = surface === "floor";
  const wood = surface === "desk" || surface === "shelf";
  const thud = ctx.createOscillator();
  thud.type = "sine";
  const base = muffled ? 92 : hard ? 148 : 124;
  thud.frequency.setValueAtTime(base * rand(0.96, 1.05), now);
  thud.frequency.exponentialRampToValueAtTime(base * 0.62, now + (muffled ? 0.09 : 0.07));
  const peak = (muffled ? 0.05 : hard ? 0.11 : 0.08) * impact;
  const thudGain = envGain(peak, 0.003, 0.012, muffled ? 0.1 : 0.07);
  track(thud);
  if (thudGain) {
    if (muffled) {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 420;
      thud.connect(lp);
      lp.connect(thudGain);
    } else {
      thud.connect(thudGain);
    }
    thud.start(now);
    thud.stop(now + 0.14);
  }
  const tap = noiseSource();
  const filter = ctx.createBiquadFilter();
  filter.type = muffled ? "lowpass" : "bandpass";
  filter.frequency.value = muffled ? 700 : hard ? 2400 : wood ? 1500 : 1800;
  filter.Q.value = hard ? 1.1 : 1.6;
  const tapGain = envGain((muffled ? 0.02 : hard ? 0.06 : 0.038) * impact, 0.002, 0.006, muffled ? 0.05 : 0.03);
  if (tap && tapGain) {
    tap.connect(filter);
    filter.connect(tapGain);
    tap.start(now);
    tap.stop(now + 0.07);
  }
}

// Noise with an uneven, crinkly texture so filtered swishes read as leaves.
function makeLeafNoise(context: AudioContext) {
  const rate = context.sampleRate;
  const length = Math.floor(rate * 1.5);
  const buffer = context.createBuffer(1, length, rate);
  const data = buffer.getChannelData(0);
  let grain = 0.4;
  let target = 0.4;
  let left = 0;
  for (let i = 0; i < length; i++) {
    if (left <= 0) {
      left = Math.floor(rate * rand(0.004, 0.014));
      target = rand(0.25, 1);
    }
    left -= 1;
    grain += (target - grain) * 0.02;
    data[i] = (Math.random() * 2 - 1) * grain;
  }
  return buffer;
}

function swish(start: number, length: number, freq: number, cutoff: number, peak: number) {
  if (!ctx || !master) return;
  if (!leafBuf) leafBuf = makeLeafNoise(ctx);
  const src = ctx.createBufferSource();
  src.buffer = leafBuf;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = rand(0.7, 1.1);
  band.frequency.setValueAtTime(freq * 0.8, start);
  band.frequency.exponentialRampToValueAtTime(freq * 1.2, start + length * 0.4);
  band.frequency.exponentialRampToValueAtTime(freq * 0.75, start + length);
  const soft = ctx.createBiquadFilter();
  soft.type = "lowpass";
  soft.frequency.value = cutoff;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(peak, start + length * rand(0.25, 0.4));
  gain.gain.exponentialRampToValueAtTime(peak * 0.02, start + length * 0.92);
  gain.gain.linearRampToValueAtTime(0, start + length);
  src.connect(band);
  band.connect(soft);
  soft.connect(gain);
  gain.connect(master);
  track(src);
  src.start(start, rand(0, 1));
  src.stop(start + length + 0.01);
}

function playRustle(plant: PlantId, speed: number | null) {
  if (!canPlay() || !ctx) return;
  const r = RUSTLES[plant];
  const force = speed === null ? 0.45 : clamp(speed / 1800, 0, 1);
  const level = r.volume * (0.7 + 0.4 * force) * rand(0.92, 1.08);
  const pitch = rand(0.9, 1.1);
  const total = rand(r.length[0], r.length[1]);
  const count = Math.round(rand(r.swishes[0], r.swishes[1]));
  const each = total * r.swish;
  const now = ctx.currentTime;
  for (let i = 0; i < count; i++) {
    const slot = ((total - each) / (count - 1)) * i;
    const jitter = i === 0 || i === count - 1 ? 0 : rand(-0.02, 0.02);
    swish(now + slot + jitter, each, r.freq * pitch * rand(0.85, 1.15), r.cutoff, level * (1 - i * 0.12) * rand(0.88, 1.1));
  }
}

function playKnock(k: Knock, start: number) {
  if (!ctx || !master) return;
  const pitch = rand(0.97, 1.03);
  const end = start + k.length;

  const thud = ctx.createOscillator();
  thud.type = "sine";
  thud.frequency.setValueAtTime(k.freq * 1.35 * pitch, start);
  thud.frequency.exponentialRampToValueAtTime(k.freq * 0.8 * pitch, start + k.length * 0.6);
  const body = ctx.createGain();
  body.gain.value = 0;
  body.gain.setValueAtTime(0, start);
  body.gain.linearRampToValueAtTime(k.volume, start + 0.004);
  body.gain.exponentialRampToValueAtTime(k.volume * 0.02, end - 0.004);
  body.gain.linearRampToValueAtTime(0, end);
  thud.connect(body);
  body.connect(master);
  track(thud);
  thud.start(start);
  thud.stop(end + 0.01);

  const src = noiseSource();
  if (!src) return;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = k.clickFreq * pitch;
  band.Q.value = 1.2;
  const tick = ctx.createGain();
  const tickLen = Math.min(0.018, k.length * 0.5);
  tick.gain.value = 0;
  tick.gain.setValueAtTime(0, start);
  tick.gain.linearRampToValueAtTime(k.click, start + 0.002);
  tick.gain.exponentialRampToValueAtTime(k.click * 0.02, start + tickLen);
  tick.gain.linearRampToValueAtTime(0, start + tickLen + 0.003);
  src.connect(band);
  band.connect(tick);
  tick.connect(master);
  src.start(start, rand(0, 1));
  src.stop(start + tickLen + 0.01);
}

async function loadMeow(id: MeowId): Promise<AudioBuffer | null> {
  if (meowCache.has(id)) return meowCache.get(id) ?? null;
  const pending = meowPending.get(id);
  if (pending) return pending;
  const job = (async () => {
    try {
      const res = await fetch(MEOW_FILES[id]);
      if (!res.ok) {
        meowCache.set(id, null);
        return null;
      }
      const data = await res.arrayBuffer();
      const context = ctx;
      if (!context) {
        meowCache.set(id, null);
        return null;
      }
      const buffer = await context.decodeAudioData(data.slice(0));
      meowCache.set(id, buffer);
      return buffer;
    } catch {
      meowCache.set(id, null);
      return null;
    } finally {
      meowPending.delete(id);
    }
  })();
  meowPending.set(id, job);
  return job;
}

async function loadMeows() {
  await Promise.all((Object.keys(MEOW_FILES) as MeowId[]).map((id) => loadMeow(id)));
}

async function playMeow(id: MeowId, volume = 0.22) {
  if (!canPlay() || !ctx || !master) return;
  const buffer = await loadMeow(id);
  if (!buffer || !canPlay() || !ctx || !master) return;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  src.connect(gain);
  gain.connect(master);
  track(src);
  src.start();
  await new Promise<void>((resolve) => {
    const done = () => resolve();
    src.addEventListener("ended", done, { once: true });
    window.setTimeout(done, Math.min(2200, (buffer.duration + 0.08) * 1000));
  });
}

async function playCatSound(cat: CatId, reaction: CatReaction) {
  if (!canPlay()) return;
  const stops = stopCount;
  const buffer = await loadMeow(cat);
  // Skip a late load if this reaction ended or sound was stopped meanwhile.
  if (!buffer || !canPlay() || !ctx || !master) return;
  if (reactingCats.get(cat) !== reaction || stops !== stopCount) return;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.value = CAT_SOUNDS[cat].volume;
  src.connect(gain);
  gain.connect(master);
  track(src);
  reaction.src = src;
  reaction.gain = gain;
  reaction.endsAt = ctx.currentTime + buffer.duration;
  src.start();
}

function fadeCatSound(cat: CatId, reaction: CatReaction) {
  const { volume, fadeOut } = CAT_SOUNDS[cat];
  const { src, gain, endsAt } = reaction;
  if (!fadeOut || !ctx || !src || !gain || endsAt === undefined) return;
  if (!liveNodes.has(src)) return;
  const now = ctx.currentTime;
  if (endsAt <= now) return;
  const end = now + Math.min(fadeOut, endsAt - now);
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.linearRampToValueAtTime(0, end);
  try {
    src.stop(end);
  } catch {
    /* already stopped */
  }
}

function paintButton() {
  if (!button || !button.isConnected) {
    button = document.querySelector(".toy-sound-toggle");
  }
  if (!button) return;
  const loaderUp = !!document.getElementById("toy-loader");
  button.setAttribute("aria-pressed", enabled ? "true" : "false");
  button.setAttribute("aria-label", enabled ? "Turn sound off" : "Turn sound on");
  button.classList.toggle("is-on", enabled);
  button.hidden = false;
  if (!loaderUp) button.inert = false;
}

function onGesture(event: Event) {
  if (event instanceof KeyboardEvent) {
    if (event.key === "Shift" || event.key === "Control" || event.key === "Alt" || event.key === "Meta") return;
  }
  void unlockFromGesture();
}

function onVisibility() {
  hidden = document.hidden;
  if (hidden) {
    stopTyping();
    stopLive();
    if (ctx && ctx.state === "running") void ctx.suspend().catch(() => {});
    return;
  }
  if (enabled && unlocked && ctx) {
    void ctx.resume().then(() => syncTyping()).catch(() => {});
  }
}

function onTyping(event: Event) {
  typingWanted = !!(event as CustomEvent<{ active?: boolean }>).detail?.active;
  syncTyping();
}

function onLetterScrape(event: Event) {
  const detail = (event as CustomEvent<{ id?: string; speed?: number; size?: number }>).detail || {};
  const id = String(detail.id ?? "");
  if (!id || movingLetters.has(id)) return;
  movingLetters.add(id);
  playBrickScrape(detail.speed ?? 0.2, detail.size ?? 0.1);
}

function onLetterTock(event: Event) {
  const detail = (event as CustomEvent<{ id?: string; speed?: number }>).detail || {};
  const id = String(detail.id ?? "");
  if (!id || !movingLetters.has(id)) return;
  movingLetters.delete(id);
  playBrickTock(detail.speed ?? 0.15);
}

function catFromEvent(event: Event): CatId | null {
  const cat = (event as CustomEvent<{ cat?: string }>).detail?.cat;
  return cat === "waffle" || cat === "cookie" || cat === "tiramisu" ? cat : null;
}

function onCatPet(event: Event) {
  const cat = catFromEvent(event);
  if (!cat || reactingCats.has(cat)) return;
  const reaction: CatReaction = {};
  reactingCats.set(cat, reaction);
  void playCatSound(cat, reaction);
}

function onCatEnd(event: Event) {
  const cat = catFromEvent(event);
  if (!cat) return;
  const reaction = reactingCats.get(cat);
  if (!reaction) return;
  reactingCats.delete(cat);
  fadeCatSound(cat, reaction);
}

function onCubePicked() {
  playCubePickup();
}

function onCubeLanded(event: Event) {
  const detail = (event as CustomEvent<{ surface?: string; speed?: number }>).detail || {};
  const surface: CubeSurface =
    detail.surface === "shelf" || detail.surface === "floor" || detail.surface === "rug"
      ? detail.surface
      : "desk";
  playCubeLand(surface, detail.speed ?? 0.8);
}

function onPlantTouched(event: Event) {
  const detail = (event as CustomEvent<{ plant?: string; speed?: number | null; resting?: boolean }>).detail || {};
  const plant = detail.plant;
  if (plant !== "monstera" && plant !== "desk" && plant !== "shelf") return;
  if (detail.resting || !canPlay()) return;
  const now = performance.now();
  if (now - (lastRustle.get(plant) ?? -Infinity) < RUSTLE_GAP_MS) return;
  lastRustle.set(plant, now);
  playRustle(plant, typeof detail.speed === "number" ? detail.speed : null);
}

function onButtonHover() {
  if (!canPlay() || !ctx) return;
  playKnock(BUTTON_SOUNDS.hover, ctx.currentTime);
}

function onButtonPress() {
  if (!canPlay() || !ctx) return;
  lastPressAt = ctx.currentTime;
  playKnock(BUTTON_SOUNDS.press, lastPressAt);
}

function onButtonRelease() {
  if (!canPlay() || !ctx) return;
  // Keep a short gap after the press when both arrive together (reduced motion).
  playKnock(BUTTON_SOUNDS.release, Math.max(ctx.currentTime, lastPressAt + RELEASE_GAP));
}

// Soft rising "bloop", delayed slightly so it clears the cube pick-up click.
function onBubblePop() {
  if (!canPlay() || !heroVisible || !ctx || !master) return;
  const pitch = rand(0.97, 1.03);
  const start = ctx.currentTime + 0.08;
  const end = start + 0.12;
  const peak = 0.1;

  const tone = ctx.createOscillator();
  tone.type = "sine";
  tone.frequency.setValueAtTime(320 * pitch, start);
  tone.frequency.exponentialRampToValueAtTime(620 * pitch, start + 0.07);
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(peak, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(peak * 0.02, end - 0.008);
  gain.gain.linearRampToValueAtTime(0, end);
  tone.connect(gain);
  gain.connect(master);
  track(tone);
  tone.start(start);
  tone.stop(end + 0.01);
}

function stopCubeTurn() {
  for (const node of turnNodes) {
    liveNodes.delete(node);
    try {
      node.stop();
    } catch {
      /* already stopped */
    }
  }
  turnNodes.clear();
}

function trackTurn(node: AudioScheduledSourceNode) {
  turnNodes.add(node);
  node.addEventListener("ended", () => turnNodes.delete(node));
}

// One hand-turned layer of a plastic cube: a short rub, then a clack as it locks.
function onCubeTurn(event: Event) {
  if (!canPlay() || !heroVisible || !ctx || !master) return;
  const detail = (event as CustomEvent<{ index?: number; total?: number; duration?: number }>).detail || {};
  const duration = clamp(detail.duration || 1 / 3, 0.15, 1);
  const last = typeof detail.index === "number" && detail.index === (detail.total ?? 0) - 1;
  const start = ctx.currentTime;
  if (start < turnClickAt) stopCubeTurn(); // turns never pile up

  const pitch = rand(0.94, 1.06);
  const level = rand(0.85, 1.15);
  const pace = duration * 3; // 1 at the usual third of a second

  const slide = noiseSource();
  if (slide) {
    const len = 0.2 * pace;
    const peak = 0.05 * level;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 1.1;
    band.frequency.setValueAtTime(900 * pitch, start);
    band.frequency.exponentialRampToValueAtTime(1800 * pitch, start + len);
    const rub = ctx.createGain();
    rub.gain.value = 0;
    rub.gain.setValueAtTime(0, start);
    // Slightly uneven, like plastic catching as the hand speeds up and slows.
    rub.gain.linearRampToValueAtTime(peak * 0.7, start + len * 0.25);
    rub.gain.linearRampToValueAtTime(peak * rand(0.55, 0.75), start + len * 0.35);
    rub.gain.linearRampToValueAtTime(peak, start + len * 0.5);
    rub.gain.linearRampToValueAtTime(peak * rand(0.55, 0.7), start + len * 0.65);
    rub.gain.linearRampToValueAtTime(peak * 0.6, start + len * 0.75);
    rub.gain.linearRampToValueAtTime(0, start + len);
    slide.connect(band);
    band.connect(rub);
    rub.connect(master);
    trackTurn(slide);
    slide.start(start, rand(0, 0.9));
    slide.stop(start + len + 0.01);
  }

  const at = start + 0.29 * pace;
  turnClickAt = at;
  const clickPitch = pitch * (last ? 0.85 : 1);
  const clickPeak = 0.09 * level * (last ? 1.2 : 1);
  const clickLen = last ? 0.06 : 0.04;

  const tap = ctx.createOscillator();
  tap.type = "sine";
  tap.frequency.setValueAtTime(260 * 1.3 * clickPitch, at);
  tap.frequency.exponentialRampToValueAtTime(260 * clickPitch, at + 0.012);
  tap.frequency.exponentialRampToValueAtTime(260 * 0.8 * clickPitch, at + clickLen);
  const body = ctx.createGain();
  body.gain.value = 0;
  body.gain.setValueAtTime(0, at);
  body.gain.linearRampToValueAtTime(clickPeak, at + 0.002);
  body.gain.exponentialRampToValueAtTime(clickPeak * 0.02, at + clickLen - 0.004);
  body.gain.linearRampToValueAtTime(0, at + clickLen);
  tap.connect(body);
  body.connect(master);
  track(tap);
  trackTurn(tap);
  tap.start(at);
  tap.stop(at + clickLen + 0.01);

  const burst = noiseSource();
  if (!burst) return;
  const burstLen = last ? 0.03 : 0.018;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 2400 * clickPitch;
  band.Q.value = last ? 1 : 1.6;
  const clack = ctx.createGain();
  clack.gain.value = 0;
  clack.gain.setValueAtTime(0, at);
  clack.gain.linearRampToValueAtTime(clickPeak, at + 0.0015);
  clack.gain.exponentialRampToValueAtTime(clickPeak * 0.02, at + burstLen);
  clack.gain.linearRampToValueAtTime(0, at + burstLen + 0.003);
  burst.connect(band);
  band.connect(clack);
  clack.connect(master);
  trackTurn(burst);
  burst.start(at, rand(0, 1));
  burst.stop(at + burstLen + 0.01);
}

function watchHero() {
  const hero = document.getElementById("hero");
  if (!hero || observer) return;
  observer = new IntersectionObserver(
    (entries) => {
      heroVisible = entries.some((entry) => entry.isIntersecting && entry.intersectionRatio > 0.08);
      if (!heroVisible) stopCubeTurn();
      syncTyping();
    },
    { threshold: [0, 0.08, 0.2] },
  );
  observer.observe(hero);
}

function mount() {
  if (started || typeof window === "undefined") return;
  started = true;
  hidden = document.hidden;
  paintButton();
  watchHero();
  window.addEventListener("pointerdown", onGesture, { passive: true });
  window.addEventListener("keydown", onGesture);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("toy:typing", onTyping);
  window.addEventListener("toy:letter-scrape", onLetterScrape);
  window.addEventListener("toy:letter-tock", onLetterTock);
  window.addEventListener("toy:cat-petted", onCatPet);
  window.addEventListener("toy:cat-pet-ended", onCatEnd);
  window.addEventListener("toy:cube-picked", onCubePicked);
  window.addEventListener("toy:cube-landed", onCubeLanded);
  window.addEventListener("toy:loader-done", paintButton);
  cueListeners = new AbortController();
  const { signal } = cueListeners;
  window.addEventListener("toy:plant-touched", onPlantTouched, { signal });
  window.addEventListener("toy:button-hover", onButtonHover, { signal });
  window.addEventListener("toy:button-press", onButtonPress, { signal });
  window.addEventListener("toy:button-release", onButtonRelease, { signal });
  window.addEventListener("toy:bubble-pop", onBubblePop, { signal });
  window.addEventListener("toy:cube-turn", onCubeTurn, { signal });
  window.addEventListener("toy:cube-turn-stop", stopCubeTurn, { signal });
}

function unmount() {
  if (!started) return;
  started = false;
  enabled = false;
  unlocked = false;
  typingWanted = false;
  stopTyping();
  stopLive();
  observer?.disconnect();
  observer = null;
  window.removeEventListener("pointerdown", onGesture);
  window.removeEventListener("keydown", onGesture);
  document.removeEventListener("visibilitychange", onVisibility);
  window.removeEventListener("toy:typing", onTyping);
  window.removeEventListener("toy:letter-scrape", onLetterScrape);
  window.removeEventListener("toy:letter-tock", onLetterTock);
  window.removeEventListener("toy:cat-petted", onCatPet);
  window.removeEventListener("toy:cat-pet-ended", onCatEnd);
  window.removeEventListener("toy:cube-picked", onCubePicked);
  window.removeEventListener("toy:cube-landed", onCubeLanded);
  window.removeEventListener("toy:loader-done", paintButton);
  cueListeners?.abort();
  cueListeners = null;
  lastRustle.clear();
  lastPressAt = -1;
  turnClickAt = 0;
  leafBuf = null;
  button = null;
  movingLetters.clear();
  reactingCats.clear();
  meowCache.clear();
  meowPending.clear();
  if (ctx) {
    void ctx.close().catch(() => {});
  }
  ctx = null;
  master = null;
  limiter = null;
  noiseBuf = null;
}

export function startToySound(): () => void {
  if (typeof window === "undefined") return () => {};
  owners += 1;
  mount();
  paintButton();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    owners = Math.max(0, owners - 1);
    if (owners === 0) unmount();
  };
}

export function isToySoundOn() {
  return enabled;
}

export async function enableToySound() {
  enabled = true;
  paintButton();
  await unlockFromGesture();
}

export function disableToySound() {
  enabled = false;
  stopTyping();
  stopLive();
  paintButton();
}

export async function toggleToySound() {
  if (enabled) disableToySound();
  else await enableToySound();
}

export async function playLoaderMeow() {
  if (!enabled) return;
  await playMeow("loader", 1.1);
}

export function refreshToySoundUi() {
  if (!started) return;
  paintButton();
}
