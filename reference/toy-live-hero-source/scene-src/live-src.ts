import * as THREE from 'three';

// LIVE SCREENS: redraw monitor contents on small canvases, ~24 fps.

type Tok = [string, string];
const C = {
  bg: '#fbf9f6',
  bar: '#f1ebe3',
  ink: '#3b2a20',
  kw: '#8b5e3c',
  str: '#6f8f5e',
  fn: '#b8862f',
  mut: '#8c7663',
  tag: '#a8613f',
  line: '#e3d8ca',
  sage: '#9caf88',
  gold: '#d9a85c',
  terra: '#c98b6b',
  brown: '#8b5e3c',
};
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
const SANS = 'Inter, system-ui, sans-serif';

const SNIPPETS: { file: string; lines: Tok[][] }[] = [
  {
    file: 'Hero.tsx',
    lines: [
      [['import ', C.kw], ['{ useState } ', C.ink], ['from ', C.kw], ["'react'", C.str]],
      [],
      [['export function ', C.kw], ['Hero', C.fn], ['() {', C.ink]],
      [['  const ', C.kw], ['[ok, setOk] ', C.ink], ['= ', C.kw], ['useState', C.fn], ['(0)', C.ink]],
      [['  useEffect', C.fn], ['(() => {', C.ink]],
      [['    room.', C.ink], ['start', C.fn], ['(() => ', C.ink], ['setOk', C.fn], ['(1))', C.ink]],
      [['  }, [])', C.ink]],
      [['  return ', C.kw], ['(', C.ink]],
      [['    <', C.mut], ['section ', C.tag], ['className', C.fn], ['=', C.ink], ['"hero"', C.str], ['>', C.mut]],
      [['      <', C.mut], ['Intro ', C.tag], ['float', C.fn], [' />', C.mut]],
      [['      {ok && <', C.ink], ['Desk ', C.tag], ['/>}', C.ink]],
      [['    </', C.mut], ['section', C.tag], ['>', C.mut]],
      [['  )', C.ink]],
      [['}', C.ink]],
    ],
  },
  {
    file: 'format.ts',
    lines: [
      [['type ', C.kw], ['Locale ', C.fn], ['= ', C.ink], ["'en' ", C.str], ['| ', C.ink], ["'ms'", C.str]],
      [],
      [['export function ', C.kw], ['price', C.fn], ['(', C.ink]],
      [['  n: ', C.ink], ['number', C.fn], [',', C.ink]],
      [['  loc: ', C.ink], ['Locale ', C.fn], ['= ', C.ink], ["'ms'", C.str], [',', C.ink]],
      [['): ', C.ink], ['string ', C.fn], ['{', C.ink]],
      [['  const ', C.kw], ['cur ', C.ink], ['= loc === ', C.kw], ["'de'", C.str]],
      [['    ? ', C.ink], ["'EUR' ", C.str], [': ', C.ink], ["'MYR'", C.str]],
      [['  return ', C.kw], ['fmt', C.fn], ['(loc, cur)', C.ink]],
      [['    .', C.ink], ['format', C.fn], ['(n)', C.ink]],
      [['}', C.ink]],
      [],
      [['// RM 100.00', C.mut]],
    ],
  },
  {
    file: 'room.ts',
    lines: [
      [['import ', C.kw], ['* as THREE ', C.ink], ['from ', C.kw], ["'three'", C.str]],
      [],
      [['const ', C.kw], ['scene ', C.ink], ['= ', C.kw], ['new ', C.kw], ['THREE.Scene', C.fn], ['()', C.ink]],
      [['const ', C.kw], ['mat ', C.ink], ['= ', C.kw], ['new ', C.kw], ['THREE.MeshStandardMaterial', C.fn], ['({', C.ink]],
      [['  color: ', C.ink], ["'#efe3d0'", C.str], [',', C.ink]],
      [['  roughness: ', C.ink], ['0.9', C.fn], [',', C.ink]],
      [['})', C.ink]],
      [['for ', C.kw], ['(let ', C.kw], ['x ', C.ink], ['= ', C.kw], ['-9', C.fn], ['; x < ', C.ink], ['9', C.fn], ['; x++) {', C.ink]],
      [['  const ', C.kw], ['tile ', C.ink], ['= ', C.kw], ['new ', C.kw], ['THREE.Mesh', C.fn], ['(geo, mat)', C.ink]],
      [['  tile.position.', C.ink], ['set', C.fn], ['(x, 4, -8)', C.ink]],
      [['  scene.', C.ink], ['add', C.fn], ['(tile)', C.ink]],
      [['}', C.ink]],
      [['renderer.', C.ink], ['render', C.fn], ['(scene, cam)', C.ink]],
    ],
  },
];

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function ctxOf(t: THREE.CanvasTexture) {
  const cv = t.image as HTMLCanvasElement;
  return { cv, c: cv.getContext('2d')! };
}

// ---------- code editor ----------
const CPS = 20; // characters per second
const LINE_PAUSE = 0.16;
const END_HOLD = 1.0;

type CodeState = { snip: number; line: number; ch: number; timer: number; hold: number; done: boolean };

function lineLen(l: Tok[]) {
  return l.reduce((n, t) => n + t[0].length, 0);
}

function advanceCode(s: CodeState, dt: number) {
  const sn = SNIPPETS[s.snip]!;
  if (s.done) {
    s.hold += dt;
    if (s.hold > END_HOLD) {
      s.snip = (s.snip + 1) % SNIPPETS.length;
      s.line = 0;
      s.ch = 0;
      s.timer = 0;
      s.hold = 0;
      s.done = false;
    }
    return;
  }
  s.timer += dt;
  const cur = sn.lines[s.line]!;
  const len = lineLen(cur);
  if (s.ch < len) {
    const step = 1 / CPS;
    while (s.timer >= step && s.ch < len) {
      s.timer -= step;
      s.ch++;
    }
  } else if (s.timer >= LINE_PAUSE) {
    s.timer = 0;
    if (s.line < sn.lines.length - 1) {
      s.line++;
      s.ch = 0;
    } else s.done = true;
  }
}

function drawCode(t: THREE.CanvasTexture, s: CodeState, time: number) {
  const { cv, c } = ctxOf(t);
  const w = cv.width, h = cv.height;
  const sn = SNIPPETS[s.snip];
  c.fillStyle = C.bg;
  c.fillRect(0, 0, w, h);
  // title bar + tabs
  c.fillStyle = C.bar;
  c.fillRect(0, 0, w, 40);
  [C.terra, C.gold, C.sage].forEach((col, i) => {
    c.beginPath();
    c.arc(22 + i * 20, 20, 6.5, 0, 7);
    c.fillStyle = col;
    c.fill();
  });
  c.fillStyle = '#fbf9f6';
  c.fillRect(92, 7, 150, 33);
  c.fillStyle = C.ink;
  c.font = '600 19px ' + SANS;
  c.textBaseline = 'middle';
  c.fillText(sn.file, 106, 22);
  c.fillStyle = C.mut;
  const next = SNIPPETS[(s.snip + 1) % SNIPPETS.length].file;
  c.fillText(next, 258, 22);

  const top = 50;
  const lh = 36;
  const termH = 38;
  const rows = Math.floor((h - top - termH - 4) / lh); // ~6 rows
  const first = Math.max(0, s.line - rows + 1);
  // gutter
  c.fillStyle = '#f6f1ea';
  c.fillRect(0, 40, 50, h - 40 - termH);

  c.font = '600 26px ' + MONO;
  let cursorX = 62, cursorY = top;
  for (let i = first; i <= s.line; i++) {
    const y = top + (i - first) * lh;
    const ln = sn.lines[i];
    c.fillStyle = '#b9a895';
    c.font = '600 20px ' + MONO;
    c.textAlign = 'right';
    c.fillText(String(i + 1), 40, y + lh / 2);
    c.textAlign = 'left';
    c.font = '600 26px ' + MONO;
    let x = 62;
    let remaining = i < s.line ? Infinity : s.ch;
    for (const [txt, col] of ln) {
      if (remaining <= 0) break;
      const part = remaining >= txt.length ? txt : txt.slice(0, remaining);
      c.fillStyle = col;
      c.fillText(part, x, y + lh / 2);
      x += c.measureText(part).width;
      remaining -= part.length;
    }
    if (i === s.line) {
      cursorX = x;
      cursorY = y;
    }
  }
  // cursor blinks ~2x per second, always visible right after a keystroke
  const blink = s.done ? Math.sin(time * 6) > -0.2 : (time * 4) % 1 < 0.8;
  if (blink) {
    c.fillStyle = C.brown;
    c.fillRect(cursorX + 2, cursorY + 4, 5, lh - 8);
  }
  // terminal strip
  c.fillStyle = '#3b2a20';
  c.fillRect(0, h - termH, w, termH);
  c.font = '600 20px ' + MONO;
  c.fillStyle = C.gold;
  c.fillText('$', 16, h - termH / 2);
  c.fillStyle = '#f1ebe3';
  c.fillText('npm run dev', 36, h - termH / 2);
  c.fillStyle = C.sage;
  c.fillText('\u2713 ready', 190, h - termH / 2);
  t.needsUpdate = true;
}

// ---------- big design monitor ----------
// A Figma-style canvas that is always "alive": a cursor moves and drags every ~1.8 s,
// blocks slide/fade, swatches change, cards rearrange — all with eased transitions.
const SWATCHES = ['#c98b6b', '#9caf88', '#d9a85c', '#8b5e3c', '#a8856c'];
const SWATCH_LIGHT = ['#e6c3b0', '#cdd8c2', '#efd6a8', '#c9ab92', '#d6c3b4'];

function lerp(a: number, b: number, u: number) {
  return a + (b - a) * u;
}
function ease(u: number) {
  u = Math.min(1, Math.max(0, u));
  return u * u * (3 - 2 * u);
}
function mix(a: string, b: string, u: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return 'rgb(' + pa.map((v, i) => Math.round(lerp(v, pb[i], u))).join(',') + ')';
}

// cursor keyframes over a 10.8 s loop (6 beats of 1.8 s): [t, x, y, down]
// canvas card, drag it; swatches, click; scene card; bottom cards, drag; back.
const CURSOR: [number, number, number, number][] = [
  [0.0, 470, 350, 0],
  [0.7, 170, 120, 0],
  [1.0, 170, 120, 1],
  [1.7, 215, 140, 1],
  [1.8, 215, 140, 0],
  [2.5, 372, 15, 0],
  [2.7, 372, 15, 1],
  [2.9, 372, 15, 0],
  [3.6, 380, 170, 0],
  [3.9, 380, 170, 1],
  [4.5, 380, 170, 0],
  [5.3, 300, 300, 0],
  [5.6, 300, 300, 1],
  [6.4, 190, 300, 1],
  [6.6, 190, 300, 0],
  [7.3, 416, 15, 0],
  [7.5, 416, 15, 1],
  [7.7, 416, 15, 0],
  [8.6, 250, 190, 0],
  [9.0, 250, 190, 1],
  [9.8, 250, 150, 1],
  [10.0, 250, 150, 0],
  [10.8, 470, 350, 0],
];

function cursorAt(t: number) {
  for (let i = 0; i < CURSOR.length - 1; i++) {
    const a = CURSOR[i], b = CURSOR[i + 1];
    if (t >= a[0] && t <= b[0]) {
      const u = ease((t - a[0]) / Math.max(0.001, b[0] - a[0]));
      return { x: lerp(a[1], b[1], u), y: lerp(a[2], b[2], u), down: a[3] === 1 };
    }
  }
  return { x: 470, y: 350, down: false };
}

function drawDesign(t: THREE.CanvasTexture, time: number) {
  const { cv, c } = ctxOf(t);
  const w = cv.width, h = cv.height;
  const LOOP = 10.8;
  const T = time % LOOP;
  c.fillStyle = '#efe9e1';
  c.fillRect(0, 0, w, h);

  // swatch selection: changes at 2.7 s and 7.5 s, colour crossfades over 0.5 s
  const swTimes = [2.7, 7.5];
  let swIdx = 0, swPrev = 0, swK = 1;
  const order = [0, 2, 4, 1, 3];
  const step = Math.floor(time / LOOP) * 2 + (T >= 7.5 ? 2 : T >= 2.7 ? 1 : 0);
  swIdx = order[step % order.length];
  swPrev = order[(step + order.length - 1) % order.length];
  const since = T >= 7.5 ? T - 7.5 : T >= 2.7 ? T - 2.7 : T + (LOOP - 7.5);
  swK = ease(since / 0.5);
  const accent = mix(SWATCHES[swPrev], SWATCHES[swIdx], swK);
  const accentLight = mix(SWATCH_LIGHT[swPrev], SWATCH_LIGHT[swIdx], swK);

  // top toolbar
  c.fillStyle = C.bg;
  c.fillRect(0, 0, w, 30);
  c.fillStyle = C.line;
  c.fillRect(0, 30, w, 1);
  c.fillStyle = C.ink;
  rr(c, 10, 8, 15, 15, 3);
  c.fill();
  c.fillStyle = C.mut;
  c.font = '500 12px ' + SANS;
  c.textBaseline = 'middle';
  c.fillText('Portfolio · Hero', 34, 15);
  SWATCHES.forEach((col, i) => {
    rr(c, 330 + i * 22, 8, 15, 15, 3);
    c.fillStyle = col;
    c.fill();
    if (i === swIdx || (i === swPrev && swK < 1)) {
      c.strokeStyle = C.ink;
      c.globalAlpha = i === swIdx ? swK : 1 - swK;
      c.lineWidth = 2;
      rr(c, 328 + i * 22, 6, 19, 19, 4);
      c.stroke();
      c.globalAlpha = 1;
    }
  });
  c.fillStyle = C.bar;
  rr(c, 452, 6, 50, 18, 9);
  c.fill();
  c.fillStyle = C.mut;
  c.font = '600 11px ' + SANS;
  c.fillText('▶ Play', 462, 15);

  // left layers panel (always visible)
  c.fillStyle = C.bg;
  c.fillRect(0, 31, 70, h - 31);
  c.fillStyle = C.line;
  c.fillRect(70, 31, 1, h - 31);
  const layers = ['Hero', 'Nav', 'Intro', 'Wall', 'Desk', 'Cat'];
  const selLayer = T >= 1.0 && T < 4.5 ? 2 : T >= 5.6 && T < 7.5 ? 5 : T >= 9.0 ? 0 : 3;
  layers.forEach((nm, i) => {
    const sel = i === selLayer;
    if (sel) {
      c.fillStyle = '#efe3d3';
      c.fillRect(4, 44 + i * 24, 62, 20);
    }
    c.fillStyle = sel ? C.ink : C.mut;
    c.font = '500 11px ' + SANS;
    c.fillText(nm, 18, 54 + i * 24);
    c.fillStyle = i % 2 ? C.sage : C.terra;
    c.fillRect(8, 50 + i * 24, 7, 7);
  });

  // artboard
  const ax = 84, ay = 52, aw = 404, ah = 300;
  c.fillStyle = 'rgba(59,42,32,.10)';
  c.fillRect(ax + 4, ay + 6, aw, ah);
  c.fillStyle = '#f7f1e8';
  c.fillRect(ax, ay, aw, ah);

  // intro text blocks: dragged by the cursor between 1.0 and 1.7 s, drift back at the end of the loop
  let dx = 0, dy = 0;
  if (T >= 1.0 && T < 1.7) { const k = ease((T - 1.0) / 0.7); dx = 45 * k; dy = 20 * k; }
  else if (T >= 1.7 && T < 10.0) { dx = 45; dy = 20; }
  else if (T >= 10.0) { const k = ease((T - 10.0) / 0.8); dx = 45 * (1 - k); dy = 20 * (1 - k); }
  // gentle idle bob so the blocks never sit perfectly still
  const bob = Math.sin(time * 1.6) * 2;

  const blocks = [
    { x: 0.06, y: 0.08, w: 0.40, h: 0.10, col: C.ink },
    { x: 0.06, y: 0.22, w: 0.34, h: 0.08, col: C.brown },
    { x: 0.06, y: 0.36, w: 0.30, h: 0.04, col: '#c9b8a4' },
    { x: 0.06, y: 0.43, w: 0.22, h: 0.04, col: '#c9b8a4' },
  ];
  blocks.forEach((b) => {
    c.fillStyle = b.col;
    rr(c, ax + b.x * aw + dx, ay + b.y * ah + dy + bob, b.w * aw, b.h * ah, 3);
    c.fill();
  });
  // buttons: the outline button fills with the accent while the scene card is clicked (3.9-4.5)
  const btnK = T >= 3.9 && T < 6.6 ? ease((T - 3.9) / 0.4) : T >= 6.6 && T < 7.2 ? 1 - ease((T - 6.6) / 0.6) : 0;
  rr(c, ax + 0.06 * aw + dx, ay + 0.55 * ah + dy + bob, 0.17 * aw, 0.09 * ah, 12);
  c.fillStyle = C.ink;
  c.fill();
  rr(c, ax + 0.25 * aw + dx, ay + 0.55 * ah + dy + bob, 0.16 * aw, 0.09 * ah, 12);
  if (btnK > 0) { c.fillStyle = accent; c.globalAlpha = btnK; c.fill(); c.globalAlpha = 1; }
  c.strokeStyle = C.ink;
  c.lineWidth = 1.5;
  c.stroke();

  // right scene card: accent block recolours with the swatch; card lifts when clicked (3.9-4.5)
  const lift = T >= 3.9 && T < 4.5 ? Math.sin(((T - 3.9) / 0.6) * Math.PI) : 0;
  const cx = ax + 0.52 * aw, cy = ay + 0.08 * ah - lift * 14;
  rr(c, cx, cy, 0.42 * aw, 0.62 * ah, 8);
  c.fillStyle = '#efe3d0';
  c.fill();
  c.fillStyle = '#e2cfae';
  c.fillRect(cx, cy + 0.44 * ah, 0.42 * aw, 0.18 * ah);
  c.fillStyle = '#c9a074';
  c.fillRect(cx + 0.06 * aw, cy + 0.38 * ah, 0.32 * aw, 0.04 * ah);
  c.fillStyle = '#3b2a20';
  c.fillRect(cx + 0.12 * aw, cy + 0.18 * ah, 0.18 * aw, 0.18 * ah);
  c.fillStyle = '#fbf9f6';
  c.fillRect(cx + 0.13 * aw, cy + 0.20 * ah, 0.16 * aw, 0.14 * ah);
  c.fillStyle = '#b08f7a';
  rr(c, cx + 0.18 * aw, cy + 0.28 * ah, 0.07 * aw, 0.12 * ah, 4);
  c.fill();
  c.fillStyle = accent;
  c.fillRect(cx + 0.04 * aw, cy + 0.06 * ah, 0.10 * aw, 0.05 * ah);
  // accent strip grows/shrinks with a slow pulse
  c.fillStyle = accentLight;
  rr(c, cx + 0.04 * aw, cy + 0.66 * ah - 0.0, 0.34 * aw * (0.55 + 0.45 * (0.5 + 0.5 * Math.sin(time * 1.3))), 0.035 * ah, 3);
  c.fill();
  if (lift > 0) {
    c.strokeStyle = '#3b82c4';
    c.lineWidth = 2;
    c.strokeRect(cx - 3, cy - 3, 0.42 * aw + 6, 0.62 * ah + 6);
  }

  // cards row at bottom: rearranges with an eased slide twice per loop (5.6-6.4 and 9.0-9.8)
  const cols = [C.terra, C.sage, C.gold];
  const slide = (a, b) => (T < a ? 0 : T > b ? 1 : ease((T - a) / (b - a)));
  const shift = slide(5.6, 6.4) + slide(9.0, 9.8); // 0..2 slots moved
  for (let i = 0; i < 3; i++) {
    let pos = (i + shift) % 3;
    // wrap-around card fades through
    const x = ax + (0.06 + pos * 0.30) * aw;
    rr(c, x, ay + 0.74 * ah, 0.27 * aw, 0.18 * ah, 5);
    c.fillStyle = '#fbf9f6';
    c.fill();
    c.fillStyle = cols[i];
    rr(c, x + 6, ay + 0.76 * ah, 0.27 * aw - 12, 0.09 * ah, 3);
    c.fill();
    c.fillStyle = '#d8cabb';
    c.fillRect(x + 6, ay + 0.875 * ah, 0.16 * aw, 4);
  }

  // selection frame around the intro blocks while they are selected/dragged
  if (T > 0.7 && T < 3.6) {
    const a = T < 1.0 ? ease((T - 0.7) / 0.3) : T > 3.2 ? 1 - ease((T - 3.2) / 0.4) : 1;
    c.globalAlpha = a;
    c.strokeStyle = '#3b82c4';
    c.lineWidth = 1.5;
    const fx = ax + 0.06 * aw + dx - 4, fy = ay + 0.08 * ah + dy + bob - 4;
    c.strokeRect(fx, fy, 0.40 * aw + 8, 0.40 * ah + 8);
    c.fillStyle = '#3b82c4';
    for (const [hx, hy] of [[0, 0], [0.40 * aw + 8, 0], [0, 0.40 * ah + 8], [0.40 * aw + 8, 0.40 * ah + 8]]) {
      c.fillRect(fx + hx - 3, fy + hy - 3, 6, 6);
    }
    c.globalAlpha = 1;
  }
  c.fillStyle = '#3b82c4';
  c.font = '500 10px ' + SANS;
  c.fillText('Hero — 1440 × 900', ax, ay - 8);

  // cursor arrow (always visible)
  const cur = cursorAt(T);
  c.save();
  c.translate(cur.x, cur.y);
  c.scale(1.5, 1.5);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0, 17);
  c.lineTo(4.5, 13);
  c.lineTo(7.5, 19);
  c.lineTo(10, 18);
  c.lineTo(7, 12);
  c.lineTo(12.5, 12);
  c.closePath();
  c.fillStyle = cur.down ? C.brown : C.ink;
  c.fill();
  c.strokeStyle = '#fbf9f6';
  c.lineWidth = 1.2;
  c.stroke();
  if (cur.down) {
    c.beginPath();
    c.arc(0, 0, 9, 0, 7);
    c.strokeStyle = 'rgba(139,94,60,.55)';
    c.lineWidth = 1.5;
    c.stroke();
  }
  c.restore();
  t.needsUpdate = true;
}

// ---------- phone: bookings with notification dot ----------
function drawPhone(t: THREE.CanvasTexture, time: number) {
  const { cv, c } = ctxOf(t);
  const w = cv.width, h = cv.height;
  c.fillStyle = C.bg;
  c.fillRect(0, 0, w, h);
  c.fillStyle = C.mut;
  c.font = '600 13px ' + SANS;
  c.textBaseline = 'middle';
  c.fillText('9:41', 16, 20);
  c.fillStyle = C.ink;
  c.font = '700 26px ' + SANS;
  c.fillText('Bookings', 16, 64);
  // notification bell + pulsing dot
  c.fillStyle = C.gold;
  c.beginPath();
  c.arc(222, 62, 15, 0, 7);
  c.fill();
  // notification pulse every ~3 s: expanding ring + growing badge
  const np = (time % 3) / 3;
  const ring = Math.min(1, np / 0.45);
  if (ring < 1) {
    c.beginPath();
    c.arc(233, 51, 8 + ring * 26, 0, 7);
    c.strokeStyle = 'rgba(181,80,58,' + (0.9 * (1 - ring)).toFixed(3) + ')';
    c.lineWidth = 4;
    c.stroke();
  }
  const pop = np < 0.25 ? 1 + 0.6 * Math.sin((np / 0.25) * Math.PI) : 1;
  c.fillStyle = '#b5503a';
  c.beginPath();
  c.arc(233, 51, 9 * pop, 0, 7);
  c.fill();
  c.fillStyle = '#fbf9f6';
  c.font = '700 12px ' + SANS;
  c.textAlign = 'center';
  c.fillText(String(1 + Math.floor(time / 3) % 9), 233, 52);
  c.textAlign = 'left';
  ['M', 'T', 'W', 'T', 'F'].forEach((d, i) => {
    const x = 16 + i * 46;
    const sel = Math.floor(time / 2.5) % 5 === i;
    rr(c, x, 96, 38, 50, 10);
    c.fillStyle = sel ? '#a8856c' : '#f1ebe3';
    c.fill();
    c.fillStyle = sel ? '#fbf9f6' : C.mut;
    c.font = '600 15px ' + SANS;
    c.fillText(d, x + 14, 121);
  });
  for (let i = 0; i < 5; i++) {
    const y = 170 + i * 64;
    rr(c, 16, y, w - 32, 52, 10);
    c.fillStyle = '#f4eee6';
    c.fill();
    c.fillStyle = [C.terra, C.sage, C.gold, C.brown, C.terra][i]!;
    rr(c, 26, y + 12, 28, 28, 6);
    c.fill();
    c.fillStyle = '#d8cabb';
    c.fillRect(64, y + 14, 110 - i * 8, 8);
    c.fillRect(64, y + 30, 70, 7);
  }
  t.needsUpdate = true;
}

// ---------- tablet: dashboard chart updating ----------
function drawTablet(t: THREE.CanvasTexture, time: number) {
  const { cv, c } = ctxOf(t);
  const w = cv.width, h = cv.height;
  c.fillStyle = C.bg;
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#f1ebe3';
  c.fillRect(0, 0, 92, h);
  for (let i = 0; i < 5; i++) {
    rr(c, 26, 26 + i * 52, 40, 40, 10);
    c.fillStyle = i === 0 ? '#a8856c' : '#e3d8ca';
    c.fill();
  }
  c.fillStyle = C.ink;
  c.font = '700 26px ' + SANS;
  c.textBaseline = 'middle';
  c.fillText('Dashboard', 112, 40);
  // stat cards
  for (let i = 0; i < 3; i++) {
    rr(c, 112 + i * 128, 66, 116, 62, 8);
    c.fillStyle = '#f4eee6';
    c.fill();
    c.fillStyle = [C.terra, C.sage, C.gold][i]!;
    c.fillRect(124 + i * 128, 80, 26, 8);
    c.fillStyle = '#d8cabb';
    c.fillRect(124 + i * 128, 100, 70, 12);
  }
  // chart
  const cx0 = 112, cy0 = 150, cw = 372, ch = 170;
  rr(c, cx0, cy0, cw, ch, 8);
  c.fillStyle = '#f7f2eb';
  c.fill();
  c.strokeStyle = C.line;
  c.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    c.beginPath();
    c.moveTo(cx0 + 10, cy0 + (ch * i) / 4);
    c.lineTo(cx0 + cw - 10, cy0 + (ch * i) / 4);
    c.stroke();
  }
  const N = 24;
  const pts: [number, number][] = [];
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    const v = 0.5 + 0.24 * Math.sin(u * 7 + time * 2.6) + 0.13 * Math.sin(u * 15 - time * 1.9) + u * 0.1;
    pts.push([cx0 + 14 + u * (cw - 28), cy0 + ch - 14 - v * (ch - 30)]);
  }
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.lineTo(pts[N - 1]![0], cy0 + ch - 10);
  c.lineTo(pts[0]![0], cy0 + ch - 10);
  c.closePath();
  c.fillStyle = 'rgba(156,175,136,.28)';
  c.fill();
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = '#6f8f5e';
  c.lineWidth = 3;
  c.stroke();
  const last = pts[N - 1]!;
  c.beginPath();
  c.arc(last[0], last[1], 8 + Math.sin(time * 5) * 3, 0, 7);
  c.fillStyle = C.brown;
  c.fill();
  t.needsUpdate = true;
}

export type LiveScreens = {
  codeTex: THREE.CanvasTexture;
  ipadTex: THREE.CanvasTexture;
  phoneTex: THREE.CanvasTexture;
  tabTex: THREE.CanvasTexture;
};

export function createLiveScreens(s: LiveScreens, reduce: boolean) {
  const code: CodeState = { snip: 0, line: 0, ch: 0, timer: 0, hold: 0, done: false };
  let acc = 0;
  let lastBlink = -1;
  const FPS = 24;
  if (reduce) {
    // static: show a filled editor and a settled design
    code.line = SNIPPETS[0]!.lines.length - 1;
    code.ch = lineLen(SNIPPETS[0]!.lines[code.line]!);
    code.done = true;
    drawCode(s.codeTex, code, 0.4);
    drawDesign(s.ipadTex, 5);
    drawPhone(s.phoneTex, 0);
    drawTablet(s.tabTex, 0);
  } else {
    drawCode(s.codeTex, code, 0);
    drawDesign(s.ipadTex, 0.2);
    drawPhone(s.phoneTex, 0);
    drawTablet(s.tabTex, 0);
  }
  return {
    /** true while she is actively typing (used to sync the hand animation) */
    typing: () => !code.done,
    update(dt: number, time: number) {
      if (reduce) return;
      advanceCode(code, dt);
      acc += dt;
      if (acc < 1 / FPS) return;
      acc = acc % (1 / FPS);
      drawCode(s.codeTex, code, time);
      drawDesign(s.ipadTex, time);
      drawPhone(s.phoneTex, time);
      drawTablet(s.tabTex, time);
      lastBlink = time;
    },
  };
}
