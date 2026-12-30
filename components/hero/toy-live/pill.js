import * as THREE from 'three';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { Font } from 'three/examples/jsm/loaders/FontLoader.js';
import { createSoftShadow } from './softshadow.js';

// Availability pill: one floating 3D object above the headline.
// It moves away from the pointer as a whole and springs back when the pointer leaves.
export async function createPill({ scene, camera, canvas, reduceMotion, signal }) {
  const res = await fetch('/fonts/typeface/Inter-Medium.typeface.json', signal ? { signal } : undefined);
  if (!res.ok) throw new Error('font Inter-Medium ' + res.status);
  const font = new Font(await res.json());
  const data = font.data;
  const anchor = document.getElementById('introTop');
  const text = (anchor?.querySelector('.pill')?.textContent || 'Available for freelance & part-time work').trim();

  const pill = new THREE.Group();
  pill.name = 'availabilityPill';
  const add = (geo, material) => {
    const m = new THREE.Mesh(geo, material);
    m.castShadow = false;
    m.receiveShadow = false;
    pill.add(m);
    return m;
  };

  const size = 0.09;
  const unit = size / data.resolution;
  const letters = new THREE.Group();
  pill.add(letters);
  const textMat = new THREE.MeshStandardMaterial({ color: '#6B5647', roughness: 0.5, metalness: 0 });
  let pen = 0, prev = null;
  const min = new THREE.Vector2(Infinity, Infinity), max = new THREE.Vector2(-Infinity, -Infinity);
  for (const ch of text) {
    const gl = data.glyphs[ch] || data.glyphs['?'];
    if (prev && data.kerning?.[prev]?.[ch]) pen += data.kerning[prev][ch] * unit;
    if (ch !== ' ' && gl?.o) {
      const geo = new TextGeometry(ch, { font, size, depth: 0.006, curveSegments: 10, bevelEnabled: false });
      geo.computeBoundingBox();
      const b = geo.boundingBox, m = new THREE.Mesh(geo, textMat);
      m.castShadow = false; m.receiveShadow = false;
      m.position.x = pen;
      letters.add(m);
      min.x = Math.min(min.x, pen + b.min.x); max.x = Math.max(max.x, pen + b.max.x);
      min.y = Math.min(min.y, b.min.y); max.y = Math.max(max.y, b.max.y);
    }
    pen += (gl ? gl.ha * unit : size * 0.3);
    prev = ch;
  }

  const textW = max.x - min.x;
  const H = 0.198, padL = 0.085, padR = 0.095, dotR = 0.025, gap = 0.045;
  const W = padL + dotR * 2 + gap + textW + padR;

  function slabShape(w, h) {
    const r = h / 2, x = -w / 2, y = -h / 2;
    const s = new THREE.Shape();
    s.moveTo(x + r, y);
    s.lineTo(-x - r, y);
    s.absarc(-x - r, 0, r, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(x + r, -y);
    s.absarc(x + r, 0, r, Math.PI / 2, Math.PI * 1.5, false);
    s.closePath();
    return s;
  }
  function slab(w, h, thickness, bevel) {
    // ExtrudeGeometry bevels expand the outline; compensate so the result has the requested size.
    const g = new THREE.ExtrudeGeometry(slabShape(w - bevel * 2, h - bevel * 2), {
      depth: thickness - bevel * 2, curveSegments: 24,
      bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4,
    });
    g.computeBoundingBox();
    return g;
  }

  const edge = add(slab(W, H, 0.066, 0.016),
    new THREE.MeshStandardMaterial({ color: '#D8C3A5', roughness: 0.5, metalness: 0 }));
  edge.position.z = -0.033 - edge.geometry.boundingBox.min.z;
  const edgeFront = edge.position.z + edge.geometry.boundingBox.max.z;

  const face = add(slab(W - 0.022, H - 0.022, 0.026, 0.010),
    new THREE.MeshStandardMaterial({ color: '#FBF9F6', roughness: 0.42, metalness: 0 }));
  face.position.z = edgeFront - 0.009 - face.geometry.boundingBox.min.z;
  const front = face.position.z + face.geometry.boundingBox.max.z;

  const textLeft = -W / 2 + padL + dotR * 2 + gap;
  letters.position.set(textLeft - min.x, -(min.y + max.y) / 2, front + 0.001);

  const dotMat = new THREE.MeshStandardMaterial({
    color: '#5FA35F', emissive: '#5FA35F', emissiveIntensity: 0.35, roughness: 0.38, metalness: 0,
  });
  const dot = add(new THREE.SphereGeometry(dotR, 32, 20), dotMat);
  dot.position.set(-W / 2 + padL + dotR, 0, front + 0.008);
  dot.scale.z = 0.7;

  // Soft local glow around the dot, confined to the pill (no cast shadow).
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = glowCanvas.height = 64;
  const ctx = glowCanvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(95,163,95,0.65)');
  grad.addColorStop(0.4, 'rgba(95,163,95,0.28)');
  grad.addColorStop(1, 'rgba(95,163,95,0)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 64, 64);
  const glowTex = new THREE.CanvasTexture(glowCanvas);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  const glow = add(new THREE.PlaneGeometry(0.105, 0.105),
    new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false }));
  glow.position.set(dot.position.x, 0, front + 0.0015);

  scene.add(pill);

  const home = new THREE.Vector3();
  const pos = new THREE.Vector3(), vel = new THREE.Vector3(), target = new THREE.Vector3();
  const rot = new THREE.Vector3(), rotVel = new THREE.Vector3(), rotTarget = new THREE.Vector3();
  const limits = { left: 0, right: 0, up: 0, down: 0 };
  let scale = 1, mode = '';

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 2.38);
  const hit = new THREE.Vector3();
  function screenToPlane(x, y, out = new THREE.Vector3()) {
    const r = canvas.getBoundingClientRect();
    ndc.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(plane, out);
  }

  // Match the original HTML pill: same wall rectangle, reprojected onto the floating plane.
  function setLayout(asp) {
    const html = anchor?.querySelector('.pill');
    mode = asp < 0.9 ? 'portrait' : asp < 1.45 ? 'tablet' : 'desktop';
    const portrait = mode === 'portrait', tablet = mode === 'tablet';
    const ppu = portrait ? 96 : 150;
    const wallW = (html?.offsetWidth || (portrait ? 307 : 306)) / ppu;
    const wallH = (html?.offsetHeight || (portrait ? 34 : 34)) / ppu;
    const wallTop = portrait ? 6.88 : tablet ? 3.07 : 3.04;
    const wallX = portrait ? 2.3 - wallW / 2 : tablet ? -3.20 : -3.62;
    const r = canvas.getBoundingClientRect();
    const project = (x, y) => {
      const v = new THREE.Vector3(x, y, -2.595).project(camera);
      return [(v.x + 1) / 2 * r.width + r.left, (1 - v.y) / 2 * r.height + r.top];
    };
    camera.updateMatrixWorld();
    const tl = project(wallX, wallTop);
    const br = project(wallX + wallW, wallTop - wallH);
    const a = screenToPlane(tl[0], tl[1]);
    const b = screenToPlane(br[0], br[1]);
    const center = screenToPlane((tl[0] + br[0]) / 2, (tl[1] + br[1]) / 2);
    scale = (b.x - a.x) / W;
    // Keep the pill comfortably within the viewport on narrow screens.
    const screenL = screenToPlane(r.left + 12, r.top + r.height / 2);
    const screenR = screenToPlane(r.right - 12, r.top + r.height / 2);
    scale = Math.min(scale, (screenR.x - screenL.x) / W);
    home.set(center.x, center.y, -2.38);
    pill.scale.setScalar(scale);

    // Screen-space clearance between the nav and the headline limits vertical travel.
    const halfW = W * scale / 2, halfH = H * scale / 2;
    const cy = (tl[1] + br[1]) / 2, cx = (tl[0] + br[0]) / 2;
    const worldPerPx = (a.y - b.y) / Math.max(1, (br[1] - tl[1]));
    const navBottom = document.querySelector('.nav')?.getBoundingClientRect().bottom || 0;
    const pillTop = cy - halfH / worldPerPx;
    const pillBottom = cy + halfH / worldPerPx;
    // Approximate top of the headline on the same plane.
    const headTop = portrait ? 6.37 : tablet ? 2.71 : 2.75;
    const headY = new THREE.Vector3(home.x, headTop, -2.38).project(camera);
    const headScreen = (1 - headY.y) / 2 * r.height + r.top;
    limits.up = Math.max(0.015, (pillTop - navBottom - 4) * worldPerPx);
    limits.down = Math.max(0.015, (headScreen - pillBottom - 5) * worldPerPx);
    limits.left = Math.max(0, home.x - halfW - screenL.x);
    limits.right = Math.max(0, screenR.x - (home.x + halfW));
    if (!pill.userData.ready) pill.position.copy(home);
    pill.userData.ready = true;
  }

  const ptr = { active: false, sx: 0, sy: 0, touch: false, releaseAt: -1 };
  const listen = signal ? { passive: true, signal } : { passive: true };
  window.addEventListener('pointermove', (e) => {
    if (document.body.classList.contains('toy-cube-drag')) { ptr.active = false; return; }
    ptr.sx = e.clientX; ptr.sy = e.clientY;
    if (e.pointerType === 'touch') { if (ptr.touch) ptr.active = true; }
    else ptr.active = true;
  }, listen);
  window.addEventListener('pointerdown', (e) => {
    if (document.body.classList.contains('toy-cube-drag')) return;
    ptr.sx = e.clientX; ptr.sy = e.clientY;
    ptr.active = true;
    if (e.pointerType !== 'mouse') { ptr.touch = true; ptr.releaseAt = -1; }
  }, listen);
  const release = (e) => {
    if (e.pointerType !== 'mouse') { ptr.touch = false; ptr.releaseAt = performance.now() + 650; }
  };
  window.addEventListener('pointerup', release, listen);
  window.addEventListener('pointercancel', release, listen);
  document.documentElement.addEventListener('pointerleave', () => { if (!ptr.touch) ptr.active = false; }, signal ? { signal } : undefined);
  window.addEventListener('blur', () => { ptr.active = false; ptr.touch = false; }, signal ? { signal } : undefined);

  const K = 90, DAMP = 2 * Math.sqrt(K);
  const KR = 80, DAMPR = 2 * Math.sqrt(KR);
  const AX = ['x', 'y', 'z'];
  const phase = 2.1;

  // Smoothly limit displacement, preserving direction near zero.
  function soft(v, limit) {
    if (limit <= 1e-6) return 0;
    return limit * Math.tanh(v / limit);
  }

  let acc = 0;
  function step(dt, t, reduce) {
    if (reduce) {
      pos.set(0, 0, 0); vel.set(0, 0, 0); rot.set(0, 0, 0); rotVel.set(0, 0, 0);
      target.set(0, 0, 0); rotTarget.set(0, 0, 0); acc = 0;
      pill.position.copy(home); pill.rotation.set(0, 0, 0);
      dotMat.emissiveIntensity = 0.35;
      glow.material.opacity = 0.25;
      return;
    }
    if (ptr.releaseAt > 0 && performance.now() > ptr.releaseAt) {
      ptr.active = false; ptr.releaseAt = -1;
    }
    target.set(0, 0, 0); rotTarget.set(0, 0, 0);
    const p = ptr.active && !document.body.classList.contains('toy-cube-drag') ? screenToPlane(ptr.sx, ptr.sy, hit) : null;
    if (p) {
      const hw = W * scale / 2, hh = H * scale / 2;
      const rx = mode === 'portrait' ? 2.1 : 1.35, ry = 0.52;
      // Elliptical field follows the wide shape of the pill.
      const dx = p.x - home.x, dy = p.y - home.y;
      const ex = hw * 0.65 + rx * 0.5;
      const d = Math.hypot(dx / ex, dy / (hh + ry));
      if (d < 1) {
        const f = 1 - d;
        const k = Math.min(1, f * 2.6);
        const strength = k * k * (3 - 2 * k);
        const vx = -dx / ex, vy = -dy / (hh + ry);
        const len = Math.hypot(vx, vy);
        let nx = 1, ny = 0;
        if (len > 1e-4) { nx = vx / len; ny = vy / len; }

        const s = mode === 'portrait' ? 1.35 : mode === 'tablet' ? 0.94 : 1;
        let mx = nx * 0.30 * s * strength;
        let my = ny * 0.10 * s * strength;

        mx = soft(mx, Math.max(0.018, mx < 0 ? limits.left : Math.min(limits.right, 0.42 * s)));
        my = soft(my, Math.max(0.010, (my > 0 ? limits.up : limits.down) - 0.060 * scale));
        target.set(mx, my, 0.035 * s * strength);
        rotTarget.set(-ny * 0.16 * strength, nx * 0.16 * strength, nx * 0.018 * strength);
      }
    }

    const fixed = 1 / 240;
    acc += Math.min(dt, 0.1);
    while (acc + 1e-10 >= fixed) {
      for (const a of AX) {
        vel[a] += (-K * (pos[a] - target[a]) - DAMP * vel[a]) * fixed;
        pos[a] += vel[a] * fixed;
        rotVel[a] += (-KR * (rot[a] - rotTarget[a]) - DAMPR * rotVel[a]) * fixed;
        rot[a] += rotVel[a] * fixed;
      }
      acc -= fixed;
    }

    const S = mode === 'portrait' ? 0.88 : mode === 'tablet' ? 0.94 : 1.16;
    pill.position.set(
      home.x + pos.x + Math.sin(t * 0.5 + phase * 1.7) * 0.008 * S,
      home.y + pos.y + Math.sin(t * 0.75 + phase) * 0.022 * S,
      home.z + pos.z + Math.sin(t * 0.6 + phase * 0.9) * 0.012 * S,
    );
    pill.rotation.set(
      rot.x + Math.sin(t * 0.65 + phase * 0.8) * 0.03,
      rot.y + Math.sin(t * 0.45 + phase * 0.8) * 0.025,
      rot.z + Math.sin(t * 0.55 + phase * 1.3) * 0.008,
    );
    const pulse = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 / 3.2);
    dotMat.emissiveIntensity = 0.18 + pulse * 0.65;
    glow.material.opacity = 0.12 + pulse * 0.30;
  }

  const softShadow = createSoftShadow(scene, pill, { plane: 'pill' });
  function stepWithShadow(dt, t, reduce) {
    step(dt, t, reduce);
    softShadow.update();
  }
  function dispose() {
    softShadow.dispose?.();
    scene.remove(pill);
    const geos = new Set();
    const mats = new Set();
    const texs = new Set();
    pill.traverse((o) => {
      if (o.geometry) geos.add(o.geometry);
      if (o.material) {
        mats.add(o.material);
        if (o.material.map) texs.add(o.material.map);
      }
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
  }
  return { pill, group: pill, setLayout, step: stepWithShadow, home, pos, limits, size: { W, H }, dot, shadow: softShadow.shadow, dispose };
}
