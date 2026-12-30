import * as THREE from 'three';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { Font } from 'three/examples/jsm/loaders/FontLoader.js';
import { createSoftShadow } from './softshadow.js';

// 3D floating intro letters: only "Hi, I'm Fatin" floats; it scatters away from the pointer
// and springs back into formation. Everything else in the intro is flat HTML on the wall.

const LINES = [
  { text: "Hi, I'm Fatin", font: 'bold', size: 0.50, color: '#8B5E3C', depth: 0.085 },
];

async function loadFont(url, signal) {
  const res = await fetch(url, signal ? { signal } : undefined);
  if (!res.ok) throw new Error('font ' + url + ' ' + res.status);
  return new Font(await res.json());
}

export async function createLetters({ scene, camera, canvas, reduceMotion, signal }) {
  const bold = await loadFont('/fonts/typeface/fraunces-extrabold.typeface.json', signal);
  const fonts = { bold };
  const group = new THREE.Group();
  group.name = 'introLetters';
  scene.add(group);

  const geoCache = new Map();
  const letters = [];
  const lineInfo = [];

  LINES.forEach((L, li) => {
    const font = fonts[L.font];
    const data = font.data;
    const unit = L.size / data.resolution;
    const mat = new THREE.MeshStandardMaterial({ color: L.color, roughness: 0.48, metalness: 0 });
    const bevel = L.size * 0.022;
    let pen = 0, prev = null;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    const lineLetters = [];
    for (const ch of L.text) {
      const g = data.glyphs[ch] || data.glyphs['?'];
      if (prev && data.kerning && data.kerning[prev] && data.kerning[prev][ch]) pen += data.kerning[prev][ch] * unit;
      if (ch !== ' ' && g && g.o) {
        const key = L.font + '|' + ch + '|' + L.size;
        let geo = geoCache.get(key);
        if (!geo) {
          geo = new TextGeometry(ch, {
            font, size: L.size, depth: L.depth, curveSegments: 5,
            bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.9, bevelSegments: 3,
          });
          geo.computeBoundingBox();
          const bb = geo.boundingBox;
          const c = bb.getCenter(new THREE.Vector3());
          geo.translate(-c.x, -c.y, -c.z);
          geo.userData.center = c.clone();
          geo.userData.size = bb.getSize(new THREE.Vector3());
          geoCache.set(key, geo);
        }
        const c = geo.userData.center, s = geo.userData.size;
        const m = new THREE.Mesh(geo, mat);
        m.castShadow = false;
        m.receiveShadow = false;
        group.add(m);
        const L2 = {
          mesh: m, line: li, ch,
          cx: pen + c.x, cy: c.y, // centre in line-local coords (baseline at 0)
          w: s.x, h: s.y,
          home: new THREE.Vector3(), pos: new THREE.Vector3(), vel: new THREE.Vector3(),
          rot: new THREE.Vector3(), rotVel: new THREE.Vector3(), rotTarget: new THREE.Vector3(),
          phase: letters.length * 1.37 + li * 0.6,
          push: new THREE.Vector3(),
          soundId: String(letters.length),
          soundMoving: false,
        };
        letters.push(L2);
        lineLetters.push(L2);
        minX = Math.min(minX, pen + c.x - s.x / 2); maxX = Math.max(maxX, pen + c.x + s.x / 2);
        minY = Math.min(minY, c.y - s.y / 2); maxY = Math.max(maxY, c.y + s.y / 2);
      }
      pen += g ? g.ha * unit : L.size * 0.3;
      prev = ch;
    }
    lineInfo.push({ ...L, letters: lineLetters, minX, maxX, minY, maxY, width: maxX - minX });
  });

  // ---------------------------------------------------------------- layout (per breakpoint)
  // Coordinates are on the letter plane. x0 = left edge of the text block.
  const layout = { mode: 'desktop', x0: 0, z: -2.1, scale: 1, baselines: [0] };
  function setLayout(asp) {
    let x0, scale, b1, align, m;
    const z = -2.38;
    if (asp < 0.9) {         // portrait / mobile: top of the wall, centred
      m = 'portrait'; x0 = 2.3; scale = 0.88; b1 = 5.97; align = 'center';
    } else if (asp < 1.45) { // tablet
      m = 'tablet'; x0 = -3.12; scale = 0.94; b1 = 2.29; align = 'left';
    } else {                 // desktop
      m = 'desktop'; x0 = -3.52; scale = 1.16; b1 = 2.26; align = 'left';
    }
    layout.mode = m;
    layout.x0 = x0; layout.z = z; layout.scale = scale; layout.align = align;
    layout.baselines = [b1];
    group.position.z = z;
    lineInfo.forEach((li, i) => {
      const left = align === 'center' ? x0 - (li.width * scale) / 2 : x0 - li.minX * scale;
      li.left = left + li.minX * scale;
      li.letters.forEach((l) => {
        l.home.set(left + l.cx * scale, layout.baselines[i] + l.cy * scale, 0);
      });
    });
  }

  // ---------------------------------------------------------------- pointer
  const ptr = { active: false, x: 0, y: 0, sx: -1e4, sy: -1e4, touch: false, releaseAt: -1 };
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3();
  function pointerToPlane() {
    const r = canvas.getBoundingClientRect();
    ndc.set(((ptr.sx - r.left) / r.width) * 2 - 1, -((ptr.sy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    plane.constant = -group.position.z; // plane z = group.position.z (normal +z)
    return ray.ray.intersectPlane(plane, hit) ? hit : null;
  }
  function onMove(e) {
    if (document.body.classList.contains('toy-cube-drag')) { ptr.active = false; return; }
    ptr.sx = e.clientX; ptr.sy = e.clientY;
    if (e.pointerType === 'touch') { if (ptr.touch) ptr.active = true; }
    else ptr.active = true;
  }
  const listen = signal ? { passive: true, signal } : { passive: true };
  window.addEventListener('pointermove', onMove, listen);
  window.addEventListener('pointerdown', (e) => {
    if (document.body.classList.contains('toy-cube-drag')) return;
    ptr.sx = e.clientX; ptr.sy = e.clientY;
    if (e.pointerType !== 'mouse') { ptr.touch = true; ptr.active = true; ptr.releaseAt = -1; }
  }, listen);
  const release = (e) => {
    if (e.pointerType !== 'mouse') { ptr.touch = false; ptr.releaseAt = performance.now() + 650; }
  };
  window.addEventListener('pointerup', release, listen);
  window.addEventListener('pointercancel', release, listen);
  document.documentElement.addEventListener('pointerleave', () => { if (!ptr.touch) ptr.active = false; }, signal ? { signal } : undefined);
  window.addEventListener('blur', () => { ptr.active = false; ptr.touch = false; }, signal ? { signal } : undefined);

  // ---------------------------------------------------------------- physics
  // Snappier springs: the pointer is read directly every frame (no smoothing). Stiffness 90 (omega ~9.5 rad/s),
  // near-critical damping: letters move away at once and are back in formation within about 0.7 s, no overshoot.
  // Fixed 1/240 s sub-steps keep it smooth and frame-rate independent.
  const K = 90, DAMP = 2 * Math.sqrt(K) * 1.0;
  const KR = 80, DAMPR = 2 * Math.sqrt(KR) * 1.0;
  let scatterAmt = 0;
  function step(dt, t, reduce) {
    if (ptr.releaseAt > 0 && performance.now() > ptr.releaseAt) { ptr.active = false; ptr.releaseAt = -1; }
    let p = null;
    if (ptr.active && !reduce && !document.body.classList.contains('toy-cube-drag')) p = pointerToPlane();
    const S = layout.scale;
    const R = 0.95 * S;           // influence radius
    const strength = 0.62 * S;    // max push distance
    // is the pointer anywhere near the intro block? (used only for early-out)
    let anyPush = 0;
    const sub = Math.max(1, Math.ceil(Math.min(dt, 0.1) / (1 / 240)));
    const h = dt / sub;
    for (const l of letters) {
      l.push.set(0, 0, 0);
      l.rotTarget.set(0, 0, 0);
      if (p) {
        const dx = l.home.x - p.x, dy = l.home.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d < R) {
          const f = 1 - d / R;
          const k = f * f * (3 - 2 * f) * strength;
          const nx = d > 1e-4 ? dx / d : 0, ny = d > 1e-4 ? dy / d : 1;
          l.push.set(nx * k, ny * k, k * 0.55);
          // tumble: rotate around the axis perpendicular to the push direction
          const tumble = (k / strength) * 0.9;
          l.rotTarget.set(-ny * tumble * 0.6, nx * tumble, (nx * 0.6 - ny * 0.3) * tumble * (((l.phase * 7) % 2) - 1));
          anyPush = Math.max(anyPush, k);
        }
      }
    }
    scatterAmt = anyPush;
    for (let s = 0; s < sub; s++) {
      for (const l of letters) {
        const tx = l.push.x, ty = l.push.y, tz = l.push.z;
        l.vel.x += (-K * (l.pos.x - tx) - DAMP * l.vel.x) * h;
        l.vel.y += (-K * (l.pos.y - ty) - DAMP * l.vel.y) * h;
        l.vel.z += (-K * (l.pos.z - tz) - DAMP * l.vel.z) * h;
        l.pos.addScaledVector(l.vel, h);
        for (const ax of ['x', 'y', 'z']) {
          l.rotVel[ax] += (-KR * (l.rot[ax] - l.rotTarget[ax]) - DAMPR * l.rotVel[ax]) * h;
          l.rot[ax] += l.rotVel[ax] * h;
        }
      }
    }
    for (const l of letters) {
      const m = l.mesh;
      let bx = 0, by = 0, bz = 0, rx = 0, ry = 0, rz = 0;
      if (!reduce) {
        const ph = l.phase;
        by = Math.sin(t * 0.75 + ph) * 0.022 * S;
        bx = Math.sin(t * 0.5 + ph * 1.7) * 0.008 * S;
        bz = Math.sin(t * 0.6 + ph * 0.9) * 0.012 * S;
        rz = Math.sin(t * 0.55 + ph * 1.3) * 0.025;
        ry = Math.sin(t * 0.45 + ph) * 0.05;
        rx = Math.sin(t * 0.65 + ph * 0.8) * 0.03;
      }
      m.position.set(l.home.x + l.pos.x + bx, l.home.y + l.pos.y + by, l.pos.z + bz);
      m.rotation.set(rx + l.rot.x, ry + l.rot.y, rz + l.rot.z);
      if (!reduce) {
        const disp = l.pos.length();
        const speed = l.vel.length();
        const pushed = l.push.length() > 0.012 * S || disp > 0.04 * S;
        if (pushed && !l.soundMoving) {
          l.soundMoving = true;
          window.dispatchEvent(new CustomEvent('toy:letter-scrape', {
            detail: { id: l.soundId, speed, size: disp },
          }));
        } else if (l.soundMoving && !pushed && disp < 0.014 * S && speed < 0.12) {
          l.soundMoving = false;
          window.dispatchEvent(new CustomEvent('toy:letter-tock', {
            detail: { id: l.soundId, speed },
          }));
        }
      }
    }
  }

  const shadows = letters.map((l) => createSoftShadow(scene, l.mesh));
  function stepWithShadows(dt, t, reduce) {
    step(dt, t, reduce);
    for (const s of shadows) s.update();
  }
  function dispose() {
    for (const s of shadows) s.dispose?.();
    scene.remove(group);
    for (const geo of geoCache.values()) geo.dispose();
    geoCache.clear();
    const mats = new Set();
    group.traverse((o) => {
      if (o.material) mats.add(o.material);
    });
    mats.forEach((m) => m.dispose());
  }
  return { group, letters, lineInfo, setLayout, step: stepWithShadows, layout, shadows, dispose };
}
