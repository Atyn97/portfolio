import * as THREE from 'three';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { Font } from 'three/examples/jsm/loaders/FontLoader.js';

// Raised lettering and buttons mounted flat on the wall (30 Dec, later pass).
// The role line, tagline and "WORKING WITH" line are shallow cut-out letters glued to the wall,
// and the two buttons are rounded pill slabs. None of them float, scatter or cast a shadow.
// Only the "Hi, I'm Fatin" headline (letters.js) floats.

const WALL_Z = -2.6;
const BAND_Z = WALL_Z + 0.005;   // front face of the lower tan band
const SPLIT_Y = 1.25;            // top edge of the lower tan band

async function loadFont(url, signal) {
  const res = await fetch(url, signal ? { signal } : undefined);
  if (!res.ok) throw new Error('font ' + url + ' ' + res.status);
  return new Font(await res.json());
}

export async function createWallText({ scene, camera, canvas, reduceMotion, signal }) {
  const [sans, sansMed, serifIt] = await Promise.all([
    loadFont('/fonts/typeface/Inter-Regular.typeface.json', signal),
    loadFont('/fonts/typeface/Inter-Medium.typeface.json', signal),
    loadFont('/fonts/typeface/InstrumentSerif-Italic.typeface.json', signal),
  ]);

  const group = new THREE.Group();
  group.name = 'wallIntro';
  scene.add(group);
  const discarded = [];
  const listen = signal ? { signal } : undefined;

  const noShadow = (m) => { m.castShadow = false; m.receiveShadow = false; return m; };
  const matRole = new THREE.MeshStandardMaterial({ color: '#3B2A20', roughness: 0.62, metalness: 0 });
  const matTag = new THREE.MeshStandardMaterial({ color: '#6E4729', roughness: 0.6, metalness: 0 });
  const matSkill = new THREE.MeshStandardMaterial({ color: '#3B2A20', roughness: 0.62, metalness: 0 });
  const matLabel = new THREE.MeshStandardMaterial({ color: '#6E4729', roughness: 0.62, metalness: 0 });

  // ---------------------------------------------------------------- text lines
  // Returns a group whose origin is the left end of the baseline, on its back plane (z = 0).
  function makeLine(text, font, size, material, { depth = 0.011, tracking = 0, upper = false, curveSegments = 8 } = {}) {
    const data = font.data;
    const unit = size / data.resolution;
    const g = new THREE.Group();
    let pen = 0, prev = null, minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    const chars = upper ? text.toUpperCase() : text;
    for (const ch of chars) {
      const gl = data.glyphs[ch] || data.glyphs['?'];
      if (prev && data.kerning && data.kerning[prev] && data.kerning[prev][ch]) pen += data.kerning[prev][ch] * unit;
      if (ch !== ' ' && gl && gl.o) {
        const geo = new TextGeometry(ch, { font, size, depth, curveSegments, bevelEnabled: false });
        geo.computeBoundingBox();
        const bb = geo.boundingBox;
        const m = noShadow(new THREE.Mesh(geo, material));
        m.position.x = pen;
        g.add(m);
        minX = Math.min(minX, pen + bb.min.x); maxX = Math.max(maxX, pen + bb.max.x);
        minY = Math.min(minY, bb.min.y); maxY = Math.max(maxY, bb.max.y);
      }
      pen += (gl ? gl.ha * unit : size * 0.3) + tracking * size;
      prev = ch;
    }
    if (!isFinite(minX)) { minX = 0; maxX = pen; minY = 0; maxY = size; }
    // shift so the left ink edge is at x = 0
    g.children.forEach((m) => { m.position.x -= minX; });
    g.userData = { width: maxX - minX, minY, maxY, size };
    return g;
  }

  // ---------------------------------------------------------------- buttons
  function pillShape(w, h, inset = 0) {
    const W = w - inset * 2, H = h - inset * 2, r = H / 2;
    const s = new THREE.Shape();
    const x0 = -W / 2, x1 = W / 2, y0 = -H / 2, y1 = H / 2;
    s.moveTo(x0 + r, y0);
    s.lineTo(x1 - r, y0);
    s.absarc(x1 - r, 0, r, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(x0 + r, y1);
    s.absarc(x0 + r, 0, r, Math.PI / 2, Math.PI * 1.5, false);
    return s;
  }
  function pillGeometry(w, h, depth, inset = 0, bevel = 0.006) {
    const geo = new THREE.ExtrudeGeometry(pillShape(w, h, inset), {
      depth: Math.max(0.0005, depth - bevel), curveSegments: 18,
      bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3,
    });
    return geo;
  }

  const buttons = [];
  function makeButton({ label, kind, anchor }) {
    const root = new THREE.Group();          // positioned on the wall; origin = centre of the pill, back plane
    const body = new THREE.Group();          // scaled in z for the press
    root.add(body);
    group.add(root);
    const b = {
      root, body, kind, anchor, label,
      w: 1, h: 0.3, depth: 0.05,
      hover: 0, hoverTarget: 0, focus: false,
      press: 0,            // 0 = out, 1 = flat
      phase: 'idle',       // idle | down | held | release | wait
      t: 0, from: 0, action: null,
      meshes: [], labelMesh: null, ring: null,
    };
    buttons.push(b);
    return b;
  }
  const btnWork = makeButton({ label: 'See my work  \u2192', kind: 'dark', anchor: document.querySelector('#introBottom a.btn-dark') });
  const btnCv = makeButton({ label: 'Download CV', kind: 'light', anchor: document.querySelector('#introBottom a.btn-outline') });

  const matDark = new THREE.MeshStandardMaterial({ color: '#3B2A20', roughness: 0.5, metalness: 0 });
  const matDarkText = new THREE.MeshBasicMaterial({ color: '#FFFDF9', toneMapped: false });
  const matLightText = new THREE.MeshBasicMaterial({ color: '#2E1F17', toneMapped: false });
  const matLight = new THREE.MeshStandardMaterial({ color: '#EFE4D4', roughness: 0.55, metalness: 0 });
  const matRim = new THREE.MeshStandardMaterial({ color: '#3B2A20', roughness: 0.55, metalness: 0 });
  const matRing = new THREE.MeshBasicMaterial({ color: '#8B5E3C', transparent: true, opacity: 0.0, depthWrite: false });

  function buildButton(b, w, h, depth, labelSize, font) {
    b.w = w; b.h = h; b.depth = depth;
    discarded.push(...b.body.children);
    b.body.clear();
    const bevel = Math.min(0.007, depth * 0.18);
    if (b.kind === 'dark') {
      const m = noShadow(new THREE.Mesh(pillGeometry(w, h, depth, 0, bevel), matDark));
      b.body.add(m);
      b.face = m;
    } else {
      // outlined pill: dark rim slab, cream face slightly in front
      const rim = noShadow(new THREE.Mesh(pillGeometry(w, h, depth * 0.82, 0, bevel * 0.8), matRim));
      const face = noShadow(new THREE.Mesh(pillGeometry(w, h, depth, 0.016 * (h / 0.3), bevel), matLight));
      b.body.add(rim, face);
      b.face = face;
    }
    const lg = makeLine(b.label, font, labelSize, b.kind === 'dark' ? matDarkText : matLightText, { depth: 0.002, curveSegments: 14 });
    b.face.geometry.computeBoundingBox();
    const fb = b.face.geometry.boundingBox;
    const lw = lg.userData.width, cy = (lg.userData.minY + lg.userData.maxY) / 2;
    lg.position.set((fb.min.x + fb.max.x) / 2 - lw / 2, (fb.min.y + fb.max.y) / 2 - cy, fb.max.z + 0.002);
    lg.traverse((o) => { if (o.isMesh) o.renderOrder = 2; });
    b.body.add(lg);
    b.labelGroup = lg;
    // focus ring: a thin outline just outside the pill, flat on the wall
    if (b.ring) { discarded.push(b.ring); group.remove(b.ring); }
    const ringShape = pillShape(w + 0.07, h + 0.07);
    ringShape.holes.push(pillShape(w + 0.035, h + 0.035));
    const ring = noShadow(new THREE.Mesh(new THREE.ShapeGeometry(ringShape, 18), matRing.clone()));
    ring.position.z = 0.0015;
    ring.visible = false;
    b.root.add(ring);
    b.ring = ring;
    b.body.traverse((o) => { if (o.isMesh) o.userData.button = b; });
  }

  // ---------------------------------------------------------------- lines
  const role = makeLine('Full-stack Software Engineer & UI/UX Designer, Shah Alam', sans, 0.125, matRole, { depth: 0.011 });
  const tag = makeLine('I design it in Figma, then build it for real.', serifIt, 0.2, matTag, { depth: 0.012 });
  group.add(role, tag);
  const skills = new THREE.Group();
  group.add(skills);
  let skillLines = [];

  // role on mobile wraps onto two lines
  const role2a = makeLine('Full-stack Software Engineer & UI/UX Designer,', sans, 0.125, matRole, { depth: 0.011 });
  const role2b = makeLine('Shah Alam', sans, 0.125, matRole, { depth: 0.011 });
  group.add(role2a, role2b);

  function buildSkills(size, mode) {
    discarded.push(...skills.children);
    skills.clear();
    skillLines = [];
    const tracking = 0.06; // same letter-spacing as the HTML .stack (.06em)
    const label = makeLine('WORKING WITH', sans, size, matLabel, { depth: 0.008, tracking });
    const items = makeLine('FIGMA \u00b7 REACT \u00b7 ANGULAR \u00b7 TYPESCRIPT \u00b7 NODE.JS \u00b7 AI / LLM', sans, size, matSkill, { depth: 0.008, tracking });
    items.children; // noop
    if (mode === 'desktop') {
      skills.add(label, items);
      items.position.x = label.userData.width + size * 0.9;
      skillLines = [{ objs: [label, items], width: items.position.x + items.userData.width }];
    } else if (mode === 'tablet') {
      const l2 = makeLine('TYPESCRIPT \u00b7 NODE.JS \u00b7 AI / LLM', sans, size, matSkill, { depth: 0.008, tracking });
      const l1 = makeLine('FIGMA \u00b7 REACT \u00b7 ANGULAR \u00b7', sans, size, matSkill, { depth: 0.008, tracking });
      skills.add(label, l1, l2);
      l1.position.x = label.userData.width + size * 0.9;
      skillLines = [
        { objs: [label, l1], width: l1.position.x + l1.userData.width },
        { objs: [l2], width: l2.userData.width, dy: -size * 1.75 },
      ];
    } else {
      const l1 = makeLine('WORKING WITH  FIGMA \u00b7 REACT \u00b7', sans, size, matSkill, { depth: 0.008, tracking });
      // colour the label part separately: rebuild as two pieces on line 1
      skills.remove(l1);
      const a = makeLine('WORKING WITH', sans, size, matLabel, { depth: 0.008, tracking });
      const b = makeLine('FIGMA \u00b7 REACT \u00b7', sans, size, matSkill, { depth: 0.008, tracking });
      const c = makeLine('ANGULAR \u00b7 TYPESCRIPT \u00b7 NODE.JS \u00b7 AI / LLM', sans, size, matSkill, { depth: 0.008, tracking });
      skills.add(a, b, c);
      b.position.x = a.userData.width + size * 0.9;
      skillLines = [
        { objs: [a, b], width: b.position.x + b.userData.width },
        { objs: [c], width: c.userData.width, dy: -size * 1.8 },
      ];
    }
    skillLines.forEach((ln) => ln.objs.forEach((o) => { o.userData.lx = o.position.x; }));
    skillLines.size = size;
  }

  // ---------------------------------------------------------------- layout
  const layout = { mode: 'desktop' };
  let builtKey = '';
  function setLayout(asp) {
    const mode = asp < 0.9 ? 'portrait' : asp < 1.45 ? 'tablet' : 'desktop';
    layout.mode = mode;
    const portrait = mode === 'portrait', tablet = mode === 'tablet';
    const k = portrait ? 0.86 : tablet ? 0.8 : 1;          // overall size factor
    const left = tablet ? -3.20 : -3.62;                  // wall x of the left edge
    const cx = 2.3;

    // text sizes
    const roleSize = 0.125 * (portrait ? 1.0 : tablet ? 0.86 : 1);
    const tagSize = portrait ? 0.215 : tablet ? 0.165 : 0.2;
    const skillSize = portrait ? 0.092 : tablet ? 0.083 : 0.078;
    const key = [mode, roleSize, tagSize, skillSize].join('|');
    if (key !== builtKey) {
      builtKey = key;
      rebuildLines(roleSize, tagSize, skillSize, mode);
    }

    role.visible = !portrait; role2a.visible = role2b.visible = portrait;

    const place = (obj, xLeft, baseline, z) => { obj.position.set(xLeft, baseline, z); };
    const centreLeft = (obj) => cx - scaledWidth(obj) / 2;

    if (!portrait) {
      // role baseline
      place(role, left, tablet ? 1.675 : 1.660, WALL_Z + 0.001);
      // tagline baseline a little above the separator line
      place(tag, left + 0.005, SPLIT_Y + 0.095, WALL_Z + 0.001);
      // buttons
      const bh = tablet ? 0.25 : 0.30;
      const by = (tablet ? 1.075 : 1.085) - bh / 2 - 0.0;   // top of buttons around y 1.075
      layout.btn = { h: bh, top: tablet ? 1.135 : 1.120 };
      placeButtons(left, layout.btn.top, bh, tablet ? 0.8 : 1, false, cx);
      // skills below the buttons
      placeSkills(left, (tablet ? 0.640 : 0.565), false, cx);
    } else {
      // portrait: stacked, centred column at the top of the wall
      const rb = 5.40 - 0.0;
      place(role2a, centreLeft(role2a), 5.36, WALL_Z + 0.001);
      place(role2b, centreLeft(role2b), 5.36 - roleSize * 1.45, WALL_Z + 0.001);
      const tagB = 5.30 - roleSize * 1.45 - 0.36;
      place(tag, centreLeft(tag), tagB, WALL_Z + 0.001);
      const bh = 0.30;
      const btnTop = tagB - 0.10 - 0.26;
      placeButtons(0, btnTop, bh, 1, true, cx);
      placeSkills(0, btnTop - bh - 0.28, true, cx);
    }
  }

  let linesBuilt = {};
  function rebuildLines(roleSize, tagSize, skillSize, mode) {
    // rebuild role/tag geometry at the requested size by scaling instead: simpler and crisp
    role.scale.setScalar(roleSize / 0.125);
    role2a.scale.setScalar(roleSize / 0.125);
    role2b.scale.setScalar(roleSize / 0.125);
    tag.scale.setScalar(tagSize / 0.2);
    buildSkills(skillSize, mode);
  }
  const scaledWidth = (o) => o.userData.width * o.scale.x;

  function placeButtons(left, top, bh, k, centre, cx) {
    const font = sansMed;
    const labelSize = bh * 0.345;
    const padX = bh * 0.56;
    const gap = bh * 0.3;
    const depth = 0.052 * (bh / 0.3);
    const widths = [btnWork, btnCv].map((b) => {
      // measure label width
      const tmp = makeLine(b.label, font, labelSize, matRole, { depth: 0.004 });
      return tmp.userData.width + padX * 2;
    });
    const total = widths[0] + widths[1] + gap;
    let x = centre ? cx - total / 2 : left;
    [btnWork, btnCv].forEach((b, i) => {
      buildButton(b, widths[i], bh, depth, labelSize, font);
      b.root.position.set(x + widths[i] / 2, top - bh / 2, BAND_Z + 0.001);
      x += widths[i] + gap;
    });
    layout.btnBottom = top - bh;
  }

  function placeSkills(left, baseline, centre, cx) {
    skillLines.forEach((ln) => {
      const x0 = centre ? cx - ln.width / 2 : left;
      ln.objs.forEach((o) => { o.position.x = (o.userData.lx || 0) + x0; o.position.y = baseline + (ln.dy || 0); o.position.z = BAND_Z + 0.001; });
    });
    layout.skillsBottom = baseline + (skillLines.length > 1 ? skillLines[1].dy : 0) - skillLines.size * 0.3;
  }

  // ---------------------------------------------------------------- pointer interaction
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hoverBtn = null;
  function pick(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(buttons.map((b) => b.body), true);
    return hits.length ? hits[0].object.userData.button : null;
  }
  const anchors = buttons.map((b) => b.anchor).filter(Boolean);
  function anchorAt(target) { return buttons.find((b) => b.anchor && (target === b.anchor || b.anchor.contains(target))); }

  // Sound cues only; listeners never hold up the animation or the action.
  function cue(b, type) {
    window.dispatchEvent(new CustomEvent('toy:button-' + type, { detail: { button: b.kind === 'dark' ? 'work' : 'cv' } }));
  }
  function pressDown(b) {
    if (b.phase === 'release' || b.phase === 'wait') return;
    b.phase = 'down'; b.t = 0; b.from = b.press;
  }
  function release(b, fire) {
    if (b.phase !== 'down' && b.phase !== 'held') { if (fire && b.phase === 'idle') { b.phase = 'wait'; b.t = 0; b.action = () => activate(b); } return; }
    b.phase = 'release'; b.t = 0; b.from = b.press;
    b.action = fire ? () => activate(b) : null;
  }
  function activate(b) {
    if (!b.anchor) return;
    if (b.kind === 'dark') {
      const id = b.anchor.getAttribute('href');
      const target = id && id.startsWith('#') ? document.querySelector(id) : null;
      if (target) target.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      history.replaceState(null, '', id);
    } else {
      const a = document.createElement('a');
      a.href = b.anchor.getAttribute('href');
      a.download = b.anchor.getAttribute('download') || '';
      document.body.appendChild(a); a.click(); a.remove();
    }
  }

  // overlay anchors: real links, visually hidden, positioned over the projected buttons
  const overlayHomes = [];
  anchors.forEach((a) => {
    overlayHomes.push({
      el: a,
      parent: a.parentNode,
      next: a.nextSibling,
      className: a.className,
      style: a.getAttribute('style'),
    });
    a.classList.add('wall-hit');
    a.addEventListener('click', (e) => {
      e.preventDefault();
      if (document.body.classList.contains('toy-cube-drag')) return;
      const b = anchorAt(a);
      if (!b) return;
      if (reduceMotion.matches) { activate(b); cue(b, 'press'); cue(b, 'release'); return; }
      // keyboard activation (detail 0) or a click that did not go through pointerdown
      if (b.phase === 'idle') { pressDown(b); b.phase = 'down'; b.fireAfterDown = true; }
      else if (b.phase === 'held' || b.phase === 'down') { b.wantAction = true; b.released = true; }
      else if (b.phase === 'release') { b.action = () => activate(b); }
    }, listen);
    a.addEventListener('pointerdown', (e) => { if (document.body.classList.contains('toy-cube-drag')) return; const b = anchorAt(a); if (b && !reduceMotion.matches) { b.releaseAfter = false; pressDown(b); b.pointerHeld = true; } }, listen);
    const up = (e) => {
      const b = anchorAt(a); if (!b) return;
      if (b.pointerHeld) { b.pointerHeld = false; b.released = true; }
    };
    a.addEventListener('pointerup', up, listen);
    a.addEventListener('pointercancel', (e) => { const b = anchorAt(a); if (b && b.pointerHeld) { b.pointerHeld = false; b.released = true; b.wantAction = false; } }, listen);
    a.addEventListener('pointerenter', (e) => {
      const b = anchorAt(a); if (b) b.hoverTarget = 1; canvas.style.cursor = 'pointer';
      if (b && !b.soundHover && e.pointerType !== 'touch' && !e.buttons && !document.body.classList.contains('toy-cube-drag')) {
        b.soundHover = true;
        cue(b, 'hover');
      }
    }, listen);
    a.addEventListener('pointerleave', (e) => {
      const b = anchorAt(a); if (!b) return;
      b.soundHover = false;
      b.hoverTarget = 0; canvas.style.cursor = '';
      if (b.pointerHeld) { b.pointerHeld = false; b.released = true; b.wantAction = false; }
    }, listen);
    a.addEventListener('focus', () => { const b = anchorAt(a); if (b) b.focus = a.matches(':focus-visible'); }, listen);
    a.addEventListener('blur', () => { const b = anchorAt(a); if (b) b.focus = false; }, listen);
    a.addEventListener('keydown', (e) => {
      if (e.key === ' ' && a.tagName === 'A') { e.preventDefault(); a.click(); }
    }, listen);
  });

  // ---------------------------------------------------------------- animation
  const DOWN_T = 0.12, UP_T = 0.25;
  const easeIn = (u) => u * u;
  const easeOutBack = (u) => { const c = 1.2; const v = u - 1; return 1 + (c + 1) * v * v * v + c * v * v; };
  function step(dt) {
    for (const b of buttons) {
      b.hover += (b.hoverTarget - b.hover) * (1 - Math.exp(-dt * 12));
      if (b.phase === 'down') {
        b.t += dt;
        const u = Math.min(1, b.t / DOWN_T);
        b.press = b.from + (1 - b.from) * easeIn(u);
        if (u >= 1) {
          b.press = 1;
          b.soundPressed = true;
          cue(b, 'press');
          if (b.fireAfterDown) { b.fireAfterDown = false; b.phase = 'release'; b.t = 0; b.from = 1; b.action = () => activate(b); }
          else b.phase = 'held';
        }
      } else if (b.phase === 'held') {
        b.press = 1;
        if (b.released) {
          b.released = false;
          b.phase = 'release'; b.t = 0; b.from = 1;
          b.action = b.wantAction ? () => activate(b) : null;
          b.wantAction = false;
        }
      } else if (b.phase === 'release') {
        b.t += dt;
        const u = Math.min(1, b.t / UP_T);
        b.press = b.from * (1 - easeOutBack(u));
        // By 40% of the spring-back the button is nearly out again.
        if (b.soundPressed && u >= 0.4) { b.soundPressed = false; cue(b, 'release'); }
        if (u >= 1) {
          b.press = 0;
          b.phase = 'idle';
          const act = b.action; b.action = null;
          if (act) act();
        }
      } else if (b.phase === 'wait') {
        b.phase = 'idle';
      }
      const lift = b.hover * 0.012 * (1 - b.press);
      const sz = Math.max(0.015, 1 - b.press * 0.985);
      b.body.scale.z = sz;
      // Keep the label just in front of the face as the button flattens,
      // preventing depth fighting while the button is pressed.
      if (b.labelGroup) b.labelGroup.position.z = b.face.geometry.boundingBox.max.z + 0.002 / sz;
      b.body.position.z = lift;
      // hover brighten
      if (b.face) {
        const base = b.kind === 'dark' ? darkBase : lightBase;
        b.face.material.color.copy(base).offsetHSL(0, 0, b.hover * (b.kind === 'dark' ? 0.07 : 0.025) * (1 - Math.max(0, Math.min(1, b.press))));
      }
      if (b.ring) {
        b.ring.visible = b.focus;
        b.ring.material.opacity = b.focus ? 0.95 : 0;
      }
    }
  }
  const darkBase = new THREE.Color('#3B2A20');
  const lightBase = new THREE.Color('#EFE4D4');

  // ---------------------------------------------------------------- overlay placement
  const v = new THREE.Vector3();
  function proj(x, y, z, r) {
    v.set(x, y, z).project(camera);
    return [(v.x + 1) / 2 * r.width + r.left, (1 - v.y) / 2 * r.height + r.top];
  }
  function placeOverlays() {
    const r = canvas.getBoundingClientRect();
    for (const b of buttons) {
      const a = b.anchor; if (!a) continue;
      const p = b.root.position;
      const tl = proj(p.x - b.w / 2, p.y + b.h / 2, p.z + b.depth, r);
      const br = proj(p.x + b.w / 2, p.y - b.h / 2, p.z + b.depth, r);
      a.style.left = tl[0].toFixed(1) + 'px';
      a.style.top = tl[1].toFixed(1) + 'px';
      a.style.width = (br[0] - tl[0]).toFixed(1) + 'px';
      a.style.height = (br[1] - tl[1]).toFixed(1) + 'px';
    }
  }

  function restoreOverlays() {
    for (const home of overlayHomes) {
      const a = home.el;
      a.className = home.className;
      if (home.style == null) a.removeAttribute('style');
      else a.setAttribute('style', home.style);
      if (home.parent) home.parent.insertBefore(a, home.next);
    }
  }

  function disposeObject(root) {
    const geos = new Set();
    const mats = new Set();
    root.traverse((o) => {
      if (o.geometry) geos.add(o.geometry);
      if (o.material) {
        const list = Array.isArray(o.material) ? o.material : [o.material];
        list.forEach((m) => mats.add(m));
      }
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  }

  function dispose() {
    restoreOverlays();
    canvas.style.cursor = '';
    for (const obj of discarded) disposeObject(obj);
    disposeObject(group);
    scene.remove(group);
    [matDark, matDarkText, matLightText, matLight, matRim, matRing, matRole, matTag, matSkill, matLabel].forEach((m) => m.dispose());
  }

  return { group, setLayout, step, placeOverlays, buttons, layout, dispose, restoreOverlays };
}
