import * as THREE from 'three';

// Light purple hijab (tudung) for the toy avatar.
//
// Two pieces:
//  - head: the scarf wrapped around the head. Child of headG, so it follows her glance.
//    Built in headG-local coordinates (origin = head centre, avatar faces -z, camera at +z).
//  - drape: the shawl falling from the nape over the shoulders and upper back.
//    Child of the avatar group (avatar-local coordinates), so it leans with her body.
//
// The old brown "hijab" balls (head) and the brown neck lathe are hidden, not deleted.

// Hook in (scene.js):
//   import { createHijab } from './hijab.js';
//   const hijabParts = createHijab({ headG, avatar, torso }); // after building headG
//   hijabParts?.dispose(); // on cleanup, before the scene disposes its resources

const DEFAULTS = {
  color: '#B9A2FF',      // main fabric (material colour; renders as light lavender)
  foldColor: '#9B84DC',  // deeper lavender in the fold valleys
  edgeColor: '#A48FE6',  // slightly deeper hem / underscarf edge
  faceColor: '#F1C9A5',  // skin, only for the face patch inside the face opening
  roughness: 0.86,
};

// ---------------------------------------------------------------- small helpers
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
// Catmull-Rom through [x, y] keys (x ascending), returns y at x.
function curve(keys, x) {
  if (x <= keys[0][0]) return keys[0][1];
  if (x >= keys[keys.length - 1][0]) return keys[keys.length - 1][1];
  let i = 0;
  while (i < keys.length - 2 && x > keys[i + 1][0]) i++;
  const p0 = keys[Math.max(0, i - 1)], p1 = keys[i], p2 = keys[i + 1], p3 = keys[Math.min(keys.length - 1, i + 2)];
  const t = (x - p1[0]) / (p2[0] - p1[0]);
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
}
const hex = (h) => new THREE.Color(h); // three converts sRGB hex to linear working space

// ---------------------------------------------------------------- head scarf profile
// phi: 0 at the crown, PI at the bottom pole (tucked inside the neck).
// theta: 0 at the back (+z), +-PI at the face (-z).
const PHI_MAX = 2.62;
const HEAD_R = [
  [0.0, 0.0], [0.12, 0.064], [0.25, 0.128], [0.4, 0.198], [0.6, 0.264], [0.8, 0.306],
  [1.0, 0.331], [1.2, 0.341], [1.45, 0.338], [1.7, 0.322], [1.9, 0.296], [2.1, 0.258],
  [2.3, 0.214], [2.5, 0.15], [PHI_MAX, 0.09],
];
const HEAD_Y = [
  [0.0, 0.338], [0.2, 0.330], [0.4, 0.306], [0.6, 0.276], [0.8, 0.226], [1.0, 0.168],
  [1.2, 0.104], [1.4, 0.034], [1.6, -0.04], [1.8, -0.116], [2.0, -0.192], [2.2, -0.268],
  [2.4, -0.342], [PHI_MAX, -0.40],
];
// Face opening: half angular width (from the front meridian) as a function of phi.
// 0 above the forehead and below the chin, widest across the cheeks.
const FACE_W = [
  [0.0, 0.0], [0.8, 0.0], [0.86, 0.0], [0.98, 0.5], [1.12, 0.8], [1.3, 0.95],
  [1.5, 0.97], [1.7, 0.9], [1.86, 0.72], [2.0, 0.42], [2.1, 0.0], [PHI_MAX, 0.0],
];

function headPoint(phi, theta, out) {
  const back = Math.cos(theta); // 1 at back, -1 at front
  let r = curve(HEAD_R, phi);
  let y = curve(HEAD_Y, phi);
  // a touch fuller at the back of the crown, a little flatter toward the face
  r *= 1 + 0.025 * back * Math.sin(Math.min(phi, Math.PI) * 0.9);
  // gentle folds: shallow grooves running from the crown down toward the nape, only on the back half
  const backMask = smooth(-0.35, 0.55, back);
  const env = smooth(0.55, 1.25, phi) * (1 - smooth(2.15, 2.5, phi));
  const fold = Math.cos(theta * 5.0 + 0.4) * 0.5 + 0.5 * Math.cos(theta * 3.0 - 0.8);
  const d = 0.030 * fold * backMask * env;
  r += d;
  // slight vertical waviness so the folds are not perfectly straight
  y += 0.004 * Math.sin(theta * 4.0 + phi * 2.0) * backMask * env;
  const x = r * Math.sin(theta);
  const z = r * Math.cos(theta) + 0.012;
  out.set(x, y, z);
  return d * backMask * env; // fold depth (negative = valley)
}

function buildHeadGeometry() {
  const NP = 48;   // rows from crown to bottom
  const NT = 80;  // columns from the left face edge, around the back, to the right face edge
  const pos = [];
  const col = [];
  const idx = [];
  const base = hex(DEFAULTS.color);
  const foldC = hex(DEFAULTS.foldColor);
  const p = new THREE.Vector3();
  const cols = NT + 1;
  for (let i = 0; i <= NP; i++) {
    const phi = (i / NP) * PHI_MAX;
    const w = Math.max(0, curve(FACE_W, phi));
    // theta runs from the left edge of the face opening, around the back (theta 0), to the right edge
    const t0 = -(Math.PI - w);
    const t1 = Math.PI - w;
    for (let j = 0; j <= NT; j++) {
      const theta = lerp(t0, t1, j / NT);
      const fd = headPoint(phi, theta, p);
      pos.push(p.x, p.y, p.z);
      const back = Math.cos(theta);
      const k = clamp(-fd / 0.020, 0, 1) * 0.75;
      const c = base.clone().lerp(foldC, k);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < NP; i++) {
    for (let j = 0; j < NT; j++) {
      const a = i * cols + j, b = (i + 1) * cols + j, c = b + 1, d = a + 1;
      idx.push(a, b, c, a, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Face patch: a skin-coloured cap sitting just inside the scarf, visible only through the face opening.
function buildFaceGeometry() {
  const g = new THREE.SphereGeometry(0.292, 32, 20);
  g.scale(0.97, 1.02, 0.97);
  g.translate(0, -0.005, -0.012);
  return g;
}

// ---------------------------------------------------------------- bawal back (v2)
// One sheet of fabric: it lies on the back of the head from the crown, flows down over the nape
// without narrowing, spreads over the shoulders and falls to one point low in the centre of the back.
// Built in avatar-local coordinates (head centre at (0, 1.5, 0.01)); the mesh is a child of the avatar.
// Each row is a horizontal cut running from the left outline to the right outline.
// The upper part is blended toward headG every frame (see createHijab), so the sheet follows her glance
// at the crown and her body at the tip, with no seam in between.
//
// STYLE 'short': the point ends just above the top of the chair backrest.
// STYLE 'long':  the point falls over the outside of the backrest.
const STYLE = 'short';

const HC = [0, 1.5, 0.01];
const SHEET_R = 0.405;   // sheet radius on the head (the head scarf reaches about 0.365 at the back)
const BACK_Z = 0.214;    // torso back surface
const GAP = 0.145;
const Y_WIDE = 1.12;     // widest row, across the shoulders
const HALF_WIDE = 0.455;
const TIP_Y = 1.020;
const TIP_X = 0.012;     // slight asymmetry
const NU = 54;
const NV = 56;

// Fritsch-Carlson monotone cubic through [x, y] keys (x ascending).
function monotone(keys, x) {
  const n = keys.length;
  if (x <= keys[0][0]) return keys[0][1];
  if (x >= keys[n - 1][0]) return keys[n - 1][1];
  const dx = [], m = [], t = new Array(n);
  for (let i = 0; i < n - 1; i++) {
    dx[i] = keys[i + 1][0] - keys[i][0];
    m[i] = (keys[i + 1][1] - keys[i][1]) / dx[i];
  }
  t[0] = m[0];
  t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) {
    t[i] = m[i - 1] * m[i] <= 0 ? 0 : 0.5 * (m[i - 1] + m[i]);
  }
  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(m[i]) < 1e-12) { t[i] = 0; t[i + 1] = 0; continue; }
    const a = t[i] / m[i], b = t[i + 1] / m[i];
    const s = a * a + b * b;
    if (s > 9) {
      const tau = 3 / Math.sqrt(s);
      t[i] = tau * a * m[i];
      t[i + 1] = tau * b * m[i];
    }
  }
  let i = 0;
  while (i < n - 2 && x > keys[i + 1][0]) i++;
  const h = dx[i];
  const u = (x - keys[i][0]) / h;
  const u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;
  return h00 * keys[i][1] + h10 * h * t[i] + h01 * keys[i + 1][1] + h11 * h * t[i + 1];
}

// outline half-width on the head and nape: follows the head, then stays full instead of pinching at the neck
const HEAD_W = [
  [1.10, 0.352], [1.16, 0.356], [1.22, 0.358], [1.30, 0.362], [1.40, 0.366], [1.50, 0.366],
  [1.60, 0.356], [1.68, 0.330], [1.75, 0.282], [1.80, 0.214], [1.835, 0.130], [1.856, 0.0],
];
// one smooth half-width curve: round head, slight neck ease, rounded shoulder maximum,
// then a long clean diagonal into a slightly softened tip
const OUTLINE = [
  [1.020, 0.016], [1.08, 0.105], [1.15, 0.210], [1.22, 0.315],
  [1.28, 0.375], [1.36, 0.360], [1.44, 0.360], [1.50, 0.365],
];
function outlineHalfSmooth(y) {
  if (y >= 1.50) return curve(HEAD_W, y);
  return monotone(OUTLINE, y);
}

// centre depth: one smooth curve from the nape, over the upper back,
// then close to the backrest outer face (about z 0.620) with ~0.016 clearance
const DEPTH_LONG = [
  [0.62, 0.636], [0.78, 0.636], [0.88, 0.634], [0.93, 0.600],
  [0.965, 0.470], [1.00, 0.372], [1.06, 0.354], [1.16, 0.358],
];
// torso back surface (avatar space), measured; cloth sits about 0.02 outside it
const TORSO_BACK = [
  [0.96, 0.190], [1.05, 0.187], [1.10, 0.176], [1.15, 0.152], [1.20, 0.251],
  [1.25, 0.297], [1.30, 0.346], [1.35, 0.361], [1.40, 0.363], [1.45, 0.359],
];
function centreZ(y) {
  const dy = y - HC[1];
  const onHead = HC[2] + Math.sqrt(Math.max(0, SHEET_R * SHEET_R - dy * dy));
  // stay just outside the upper back; do not dive forward into the torso below the shoulders
  // hang nearly vertically from the nape: following the lower back inward turns the sheet into a shelf
  const body = 0.362;
  return lerp(body, onHead, smooth(1.26, 1.50, y));
}

// distance from (x, y) to the infinite line through a and b
function lineDist(x, y, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay;
  const len = Math.hypot(vx, vy) || 1;
  return ((x - ax) * vy - (y - ay) * vx) / len;
}

// 4 long diagonal ridges from the upper left of the nape down toward the right shoulder and the tip,
// plus one shorter opposite fold. Gaussian profiles about straight lines.
function foldField(x, y, u, W) {
  const ridges = [
    [-0.22, 1.40,  0.16, 1.04, 0.022, 0.070],
    [-0.04, 1.38,  0.26, 1.06, 0.020, 0.066],
    [ 0.22, 1.36, -0.06, 1.14, 0.016, 0.060],
  ];
  let ridge = 0;
  let valley = 0;
  for (const [ax, ay, bx, by, h, w] of ridges) {
    const d = lineDist(x, y, ax, ay, bx, by);
    ridge += h * Math.exp(-(d * d) / (w * w));
    const dv = d - w * 1.35;
    valley = Math.max(valley, Math.exp(-(dv * dv) / ((w * 0.9) * (w * 0.9))));
  }
  const edge = 1 - smooth(0.72, 0.96, Math.abs(u));
  const crown = 1 - smooth(1.30, 1.44, y);
  const tip = smooth(TIP_Y, TIP_Y + 0.10, y);
  const env = edge * crown * tip;
  return { h: ridge * env, valley: valley * env };
}

function sheetPoint(y, u, out) {
  const W = outlineHalfSmooth(y);
  const x = TIP_X * (1 - smooth(TIP_Y, 1.28, y)) + u * W;
  let z = centreZ(y);
  const headK = smooth(1.28, 1.52, y);
  if (headK > 0) {
    // sit just outside the head scarf so the crown stays round and the join is tight
    const rr = SHEET_R * SHEET_R - x * x - (y - HC[1]) * (y - HC[1]);
    const zs = HC[2] + Math.sqrt(Math.max(0.0004, rr));
    z = lerp(z, zs, headK);
  }
  // side edges curve forward around the shoulders and upper arms, flat near the tip
  const side = u * u;
  const shoulderBand = smooth(TIP_Y, TIP_Y + 0.10, y) * (1 - smooth(1.30, 1.48, y));
  z -= 0.006 * side * shoulderBand * (1 - headK);
  const fd = foldField(x, y, u, W);
  z += fd.h;
  out.set(x, y, z);
  return fd;
}

function buildSheetGeometry() {
  const pos = [], col = [], idx = [], blend = [];
  const base = hex(DEFAULTS.color), foldC = hex(DEFAULTS.foldColor), edgeC = hex(DEFAULTS.edgeColor);
  const p = new THREE.Vector3();
  const cols = NU + 1;
  const top = 1.903;
  for (let i = 0; i <= NV; i++) {
    const y = lerp(top, TIP_Y, i / NV);
    for (let j = 0; j <= NU; j++) {
      const u = -1 + (2 * j) / NU;
      const fd = sheetPoint(y, u, p);
      pos.push(p.x, p.y, p.z);
      const edge = smooth(0.94, 1.0, Math.abs(u)) * smooth(TIP_Y + 0.004, TIP_Y + 0.05, y);
      const k = clamp(fd.valley, 0, 1) * 0.62;
      const c = base.clone().lerp(foldC, k).lerp(edgeC, edge * 0.6);
      col.push(c.r, c.g, c.b);
      blend.push(smooth(1.25, 1.50, y));
    }
  }
  for (let i = 0; i < NV; i++) {
    for (let j = 0; j < NU; j++) {
      const a = i * cols + j, b = (i + 1) * cols + j, c = b + 1, d = a + 1;
      idx.push(a, b, c, a, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.userData.blend = new Float32Array(blend);
  return g;
}

/**
 * Create the hijab.
 * @param {object} o
 * @param {THREE.Object3D} o.headG   head group (head scarf is added here)
 * @param {THREE.Object3D} o.avatar  avatar group (bawal sheet is added here)
 * @param {THREE.Object3D} [o.torso] torso group, only used to find and hide the old brown neck wrap
 * @param {object} [o.colors]        optional overrides of DEFAULTS
 */
export function createHijab({ headG, avatar, torso = null, colors = {} }) {
  const P = { ...DEFAULTS, ...colors };
  const fabric = new THREE.MeshStandardMaterial({
    color: '#FFFFFF', vertexColors: true, roughness: P.roughness, metalness: 0, side: THREE.DoubleSide,
  });

  const head = new THREE.Group();
  head.name = 'hijabHead';
  const headGeo = buildHeadGeometry();
  const headMesh = new THREE.Mesh(headGeo, fabric);
  headMesh.name = 'hijabHeadScarf';
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  head.add(headMesh);

  const faceMat = new THREE.MeshStandardMaterial({ color: P.faceColor, roughness: 0.58, metalness: 0 });
  const face = new THREE.Mesh(buildFaceGeometry(), faceMat);
  face.name = 'hijabFace';
  face.castShadow = false;
  face.receiveShadow = true;
  head.add(face);
  headG.add(head);

  const drape = new THREE.Group();
  drape.name = 'hijabDrape';
  const sheetGeo = buildSheetGeometry();
  const drapeMesh = new THREE.Mesh(sheetGeo, fabric);
  drapeMesh.name = 'hijabBawal';
  drapeMesh.castShadow = true;
  drapeMesh.receiveShadow = true;
  drapeMesh.frustumCulled = false;
  drape.add(drapeMesh);
  avatar.add(drape);

  // hide the old brown hijab pieces
  const hidden = [];
  for (const m of headG.children) {
    if (m !== head && m.isMesh) { m.visible = false; hidden.push(m); }
  }
  if (torso) {
    for (const m of torso.children) {
      if (m.isMesh && m.geometry && m.geometry.type === 'LatheGeometry') { m.visible = false; hidden.push(m); }
    }
  }

  // ---- blend: upper sheet follows headG, lower sheet follows the avatar
  const rest = new Float32Array(sheetGeo.attributes.position.array);
  const headLocal = new Float32Array(rest.length);
  const blend = sheetGeo.userData.blend;
  const bindHeadInv = new THREE.Matrix4();
  const rel = new THREE.Matrix4();
  const v = new THREE.Vector3();
  let bound = false;
  let lastKey = '';

  function bind() {
    avatar.updateWorldMatrix(true, true);
    bindHeadInv.copy(headG.matrixWorld).invert();
    rel.multiplyMatrices(bindHeadInv, drape.matrixWorld);
    for (let i = 0; i < rest.length; i += 3) {
      v.set(rest[i], rest[i + 1], rest[i + 2]).applyMatrix4(rel);
      headLocal[i] = v.x; headLocal[i + 1] = v.y; headLocal[i + 2] = v.z;
    }
    bound = true;
  }

  function update() {
    if (!bound) bind();
    drape.updateWorldMatrix(true, false);
    headG.updateWorldMatrix(true, false);
    rel.multiplyMatrices(drape.matrixWorld.clone().invert(), headG.matrixWorld);
    const key = rel.elements.map((n) => n.toFixed(5)).join(',');
    if (key === lastKey) return;
    lastKey = key;
    const arr = sheetGeo.attributes.position.array;
    for (let n = 0, i = 0; n < blend.length; n++, i += 3) {
      const w = blend[n];
      if (w <= 0) { arr[i] = rest[i]; arr[i + 1] = rest[i + 1]; arr[i + 2] = rest[i + 2]; continue; }
      v.set(headLocal[i], headLocal[i + 1], headLocal[i + 2]).applyMatrix4(rel);
      arr[i] = rest[i] + (v.x - rest[i]) * w;
      arr[i + 1] = rest[i + 1] + (v.y - rest[i + 1]) * w;
      arr[i + 2] = rest[i + 2] + (v.z - rest[i + 2]) * w;
    }
    sheetGeo.attributes.position.needsUpdate = true;
    sheetGeo.computeVertexNormals();
  }
  drapeMesh.onBeforeRender = update;

  const tris = (headGeo.index.count + sheetGeo.index.count + face.geometry.index.count) / 3;
  return {
    head, drape, triangles: tris, style: STYLE,
    update,
    setVisible(val) { head.visible = val; drape.visible = val; },
    dispose() {
      drapeMesh.onBeforeRender = () => {};
      headG.remove(head);
      avatar.remove(drape);
      headGeo.dispose();
      sheetGeo.dispose();
      face.geometry.dispose();
      fabric.dispose();
      faceMat.dispose();
      for (const m of hidden) m.visible = true;
    },
  };
}
