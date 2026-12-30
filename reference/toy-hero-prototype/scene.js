import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ---------------------------------------------------------------------------
// Toy-style hero scene for fatinnooraina.com
// Smooth primitives only, matte materials, soft light. No scroll interaction.
// ---------------------------------------------------------------------------

const C = {
  bg: '#F7F3EE',
  skin: '#F1C9A5',
  hijab: '#B08F7A',
  hijabDark: '#9A7866',
  blush: '#E8939A',
  gold: '#C9A24A',
  blazer: '#2E2B29',
  lapel: '#232120',
  trousers: '#2A2826',
  shoe: '#6E4729',
  sofa: '#B9835A',
  sofaDark: '#A8744D',
  cushion: '#EAD7BC',
  wood: '#9A6B47',
  woodDark: '#86593A',
  laptop: '#1E1D1C',
  laptopBase: '#2A2927',
  red: '#E2231A',
  cup: '#EFE3D0',
  rug: '#6E2E26',
  rugRing: '#5A241E',
  pole: '#7A4E2E',
  shade: '#F4E3C3',
  glow: '#FFD9A0',
  pot: '#B8653F',
  leaf: '#6F8F4E',
  leafDark: '#5C7A3F',
  book1: '#A0523A',
  book2: '#E8D8C0',
  book3: '#6E7F5B',
  ginger: '#E08A3C',
  gingerDark: '#C46F2A',
  grey: '#8E8E92',
  greyDark: '#5E5E62',
  white: '#F4F1EC',
  brown: '#5A3E2B',
  brownLight: '#9C7A5A',
  pink: '#E7A1A0',
  eye: '#2B211C',
};

const canvas = document.getElementById('scene');
const stage = document.getElementById('stage');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(C.bg);

const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

// ---------------------------------------------------------------- materials
const mats = {};
function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!mats[key]) mats[key] = new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.0, ...opts });
  return mats[key];
}

// ---------------------------------------------------------------- helpers
const root = new THREE.Group();
scene.add(root);

function mesh(geo, material, parent = root) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
const sphere = (r, seg = 48) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.66));
function ball(r, material, parent, pos = [0, 0, 0], scale = [1, 1, 1]) {
  const m = mesh(sphere(r), material, parent);
  m.position.set(...pos);
  m.scale.set(...scale);
  return m;
}
function capsule(r, len, material, parent, pos = [0, 0, 0]) {
  const m = mesh(new THREE.CapsuleGeometry(r, len, 12, 32), material, parent);
  m.position.set(...pos);
  return m;
}
function rbox(w, h, d, r, material, parent, pos = [0, 0, 0], seg = 6) {
  const m = mesh(new RoundedBoxGeometry(w, h, d, seg, r), material, parent);
  m.position.set(...pos);
  return m;
}
const UP = new THREE.Vector3(0, 1, 0);
// capsule/cylinder whose axis goes from a to b
function limb(a, b, r, material, parent, capScale = 1) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const len = A.distanceTo(B);
  const m = mesh(new THREE.CapsuleGeometry(r, Math.max(len - 0.0, 0.001), 12, 32), material, parent);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, B.clone().sub(A).normalize());
  m.scale.set(capScale, 1, capScale);
  return m;
}

// ---------------------------------------------------------------- lights
scene.add(new THREE.HemisphereLight('#FFF6EA', '#D8C3AC', 0.75));
const key = new THREE.DirectionalLight('#FFF1DF', 2.3);
key.position.set(-3.5, 6, 5);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -4; key.shadow.camera.right = 4;
key.shadow.camera.top = 4; key.shadow.camera.bottom = -4;
key.shadow.camera.near = 0.5; key.shadow.camera.far = 20;
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.02;
key.shadow.radius = 6;
scene.add(key);
const rim = new THREE.DirectionalLight('#FFD2A6', 1.1);
rim.position.set(4, 3.5, -4);
scene.add(rim);
const fill = new THREE.DirectionalLight('#FFFFFF', 0.35);
fill.position.set(3, 2, 5);
scene.add(fill);

// ---------------------------------------------------------------- floor (same colour as background => seamless)
const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ color: '#5A3E2B', opacity: 0.16 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// soft contact shadow blob texture
function blobTexture() {
  const s = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(70,45,30,0.42)');
  g.addColorStop(0.55, 'rgba(70,45,30,0.22)');
  g.addColorStop(1, 'rgba(70,45,30,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const blobTex = blobTexture();
function contactBlob(x, z, sx, sz, opacity = 1, y = 0.003) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.scale.set(sx, sz, 1);
  m.renderOrder = 1;
  scene.add(m);
  return m;
}

// ---------------------------------------------------------------- rug
const rug = new THREE.Group();
root.add(rug);
{
  const base = mesh(new THREE.CylinderGeometry(1.95, 1.97, 0.035, 128), mat(C.rug, { roughness: 0.95 }), rug);
  base.position.y = 0.0175;
  base.castShadow = false;
  for (const [r, w] of [[1.55, 0.05], [1.05, 0.05]]) {
    const ring = mesh(new THREE.TorusGeometry(r, w, 12, 160), mat(C.rugRing, { roughness: 0.95 }), rug);
    ring.rotation.x = Math.PI / 2;
    ring.scale.z = 0.22; // flatten the tube so it sits as a thin inlay
    ring.position.y = 0.035;
    ring.castShadow = false;
  }
  rug.position.set(0.05, 0, 0.35);
  rug.scale.set(1.12, 1, 0.92);
}
contactBlob(0.05, 0.45, 5.2, 4.3, 0.55, 0.001);

// ---------------------------------------------------------------- sofa
const SEAT_TOP = 0.62;
const sofa = new THREE.Group();
root.add(sofa);
{
  const sofaMat = mat(C.sofa, { roughness: 0.78 });
  // base
  rbox(2.5, 0.34, 1.02, 0.1, sofaMat, sofa, [0, 0.25, -0.62]);
  // seat cushion
  rbox(1.92, 0.2, 0.92, 0.09, mat('#C08C62', { roughness: 0.8 }), sofa, [0, SEAT_TOP - 0.1, -0.56]);
  // backrest
  const back = rbox(2.5, 0.92, 0.34, 0.15, sofaMat, sofa, [0, 0.98, -1.12]);
  back.rotation.x = -0.04;
  // arms: integrated rounded blocks, flush with the ends
  for (const s of [-1, 1]) {
    rbox(0.3, 0.62, 1.06, 0.14, sofaMat, sofa, [s * 1.1, 0.6, -0.6]);
  }
  // little feet
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const f = mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.1, 20), mat(C.woodDark), sofa);
    f.position.set(sx * 1.05, 0.05, -0.62 + sz * 0.38);
  }
  // two cream cushions in the back corners
  for (const s of [-1, 1]) {
    const c = rbox(0.46, 0.44, 0.16, 0.075, mat(C.cushion, { roughness: 0.9 }), sofa, [s * 0.72, 0.93, -0.9], 8);
    c.rotation.x = -0.14;
    c.rotation.z = s * 0.08;
    c.rotation.y = -s * 0.18;
  }
}

// ---------------------------------------------------------------- coffee table
const TABLE_TOP = 0.64;
const table = new THREE.Group();
root.add(table);
const TABLE_POS = new THREE.Vector3(-0.2, 0, 0.8);
{
  table.position.copy(TABLE_POS);
  const top = mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.06, 96), mat(C.wood, { roughness: 0.55 }), table);
  top.position.y = TABLE_TOP - 0.03;
  // rounded rim
  const rimT = mesh(new THREE.TorusGeometry(0.555, 0.03, 16, 128), mat(C.wood, { roughness: 0.55 }), table);
  rimT.rotation.x = Math.PI / 2;
  rimT.position.y = TABLE_TOP - 0.03;
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 3 + Math.PI / 3;
    const leg = mesh(new THREE.CylinderGeometry(0.038, 0.026, TABLE_TOP - 0.06, 24), mat(C.woodDark, { roughness: 0.6 }), table);
    const rr = 0.4;
    leg.position.set(Math.cos(a) * rr, (TABLE_TOP - 0.06) / 2, Math.sin(a) * rr);
    leg.rotation.z = Math.cos(a) * -0.08;
    leg.rotation.x = Math.sin(a) * 0.08;
  }
}

// ---------------------------------------------------------------- laptop (ThinkPad): lid back faces the camera
const laptop = new THREE.Group();
root.add(laptop);
const KEY_Y = TABLE_TOP + 0.045;
{
  laptop.position.set(-0.2, TABLE_TOP, 0.62);
  laptop.rotation.y = -0.6;
  const base = rbox(0.66, 0.03, 0.44, 0.012, mat(C.laptopBase, { roughness: 0.5 }), laptop, [0, 0.015, 0]);
  // keyboard deck (slightly lighter inset) on the side facing her (-z)
  const kb = rbox(0.56, 0.006, 0.2, 0.003, mat('#171615', { roughness: 0.7 }), laptop, [0, 0.031, -0.08], 2);
  // lid: hinged at the edge closer to the camera (+z), leaning back toward the camera
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.03, 0.2);
  lidPivot.rotation.x = -0.28;
  laptop.add(lidPivot);
  const lid = rbox(0.66, 0.42, 0.022, 0.01, mat(C.laptop, { roughness: 0.55 }), lidPivot, [0, 0.21, 0.0]);
  // red TrackPoint-style dot logo on the back of the lid, upper area
  const dot = mesh(new THREE.SphereGeometry(0.018, 24, 16), new THREE.MeshStandardMaterial({ color: C.red, roughness: 0.35 }), lidPivot);
  dot.position.set(0.24, 0.34, 0.013);
  dot.scale.z = 0.35;
}
// cream cup on the left of the table
{
  const pts = [
    [0.0, 0.0], [0.06, 0.0], [0.075, 0.012], [0.08, 0.05], [0.082, 0.13], [0.084, 0.15], [0.076, 0.152], [0.074, 0.14], [0.07, 0.03], [0.0, 0.025],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const cup = mesh(new THREE.LatheGeometry(pts, 48), mat(C.cup, { roughness: 0.5, side: THREE.DoubleSide }), root);
  cup.position.set(-0.62, TABLE_TOP, 0.98);
  const handle = mesh(new THREE.TorusGeometry(0.042, 0.011, 12, 32, Math.PI * 1.2), mat(C.cup, { roughness: 0.5 }), root);
  handle.position.set(-0.695, TABLE_TOP + 0.08, 0.98);
  handle.rotation.z = Math.PI * 0.9;
  // coffee surface
  const coffee = mesh(new THREE.CircleGeometry(0.07, 32), mat('#5A3A26', { roughness: 0.3 }), root);
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.set(-0.62, TABLE_TOP + 0.125, 0.98);
}

// ---------------------------------------------------------------- floor lamp
const lampGlowMats = [];
{
  const lamp = new THREE.Group();
  lamp.position.set(1.66, 0, -1.05);
  root.add(lamp);
  const base = mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.04, 48), mat(C.pole, { roughness: 0.5 }), lamp);
  base.position.y = 0.02;
  const pole = mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.95, 24), mat(C.pole, { roughness: 0.5 }), lamp);
  pole.position.y = 1.0;
  const shadePts = [
    [0.0, 0.36], [0.17, 0.36], [0.185, 0.34], [0.25, 0.02], [0.255, 0.0], [0.245, 0.0], [0.17, 0.33], [0.0, 0.34],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const shadeMat = new THREE.MeshStandardMaterial({ color: C.shade, roughness: 0.85, side: THREE.DoubleSide, emissive: new THREE.Color('#FFC98A'), emissiveIntensity: 0.25 });
  const shade = mesh(new THREE.LatheGeometry(shadePts, 64), shadeMat, lamp);
  shade.position.y = 1.86;
  lampGlowMats.push(shadeMat);
  // glowing inside disc
  const innerMat = new THREE.MeshStandardMaterial({ color: '#FFE7BF', emissive: new THREE.Color(C.glow), emissiveIntensity: 1.6, roughness: 0.8, side: THREE.DoubleSide });
  const inner = mesh(new THREE.CircleGeometry(0.235, 48), innerMat, lamp);
  inner.rotation.x = Math.PI / 2;
  inner.position.y = 1.875;
  inner.castShadow = false;
  lampGlowMats.push(innerMat);
  const bulb = ball(0.045, new THREE.MeshStandardMaterial({ color: '#FFF3DC', emissive: new THREE.Color('#FFD9A0'), emissiveIntensity: 2.5 }), lamp, [0, 1.95, 0]);
  bulb.castShadow = false;
  const pl = new THREE.PointLight(C.glow, 2.2, 4.5, 1.6);
  pl.position.set(0, 1.84, 0);
  lamp.add(pl);
  lamp.userData.point = pl;
  root.userData.lamp = lamp;
  contactBlob(1.66, -1.05, 0.7, 0.7, 0.6);
}

// ---------------------------------------------------------------- plant
const plantLeaves = [];
{
  const plant = new THREE.Group();
  plant.position.set(1.8, 0, 0.42);
  root.add(plant);
  const potPts = [
    [0, 0], [0.15, 0], [0.17, 0.03], [0.2, 0.3], [0.225, 0.33], [0.225, 0.37], [0.2, 0.37], [0.19, 0.34], [0, 0.33],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  mesh(new THREE.LatheGeometry(potPts, 64), mat(C.pot, { roughness: 0.75, side: THREE.DoubleSide }), plant);
  const soil = mesh(new THREE.CircleGeometry(0.19, 32), mat('#4A3326', { roughness: 1 }), plant);
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.335;
  // broad smooth leaves: flattened spheres on stems
  const leafGeo = sphere(1, 32);
  const defs = [
    // [yaw, tilt (from vertical), length, colour]
    [0.3, 0.15, 0.62, C.leafDark],
    [1.4, 0.45, 0.55, C.leaf],
    [2.4, 0.3, 0.66, C.leafDark],
    [3.5, 0.55, 0.52, C.leaf],
    [4.4, 0.25, 0.6, C.leaf],
    [5.4, 0.6, 0.5, C.leafDark],
    [0.9, 0.9, 0.46, C.leaf],
    [3.9, 0.95, 0.44, C.leafDark],
    // the leaf the cat sniffs: low, pointing forward-left toward the cat
    [2.0, 1.25, 0.42, C.leaf],
  ];
  for (const [yaw, tilt, len, col] of defs) {
    const g = new THREE.Group();
    g.position.set(0, 0.34, 0);
    g.rotation.y = yaw;
    const t = new THREE.Group();
    t.rotation.x = tilt;
    g.add(t);
    const stem = mesh(new THREE.CylinderGeometry(0.008, 0.011, len * 0.55, 8), mat(C.leafDark), t);
    stem.position.y = len * 0.27;
    const leaf = mesh(leafGeo, mat(col, { roughness: 0.55 }), t);
    leaf.scale.set(len * 0.2, len * 0.5, 0.025);
    leaf.position.y = len * 0.62;
    plant.add(g);
    plantLeaves.push(g);
  }
  plant.userData.sniffLeaf = plantLeaves[plantLeaves.length - 1];
  root.userData.plant = plant;
  contactBlob(1.8, 0.42, 0.8, 0.8, 0.6);
}

// ---------------------------------------------------------------- books
{
  const books = new THREE.Group();
  books.position.set(1.62, 0, 1.18);
  books.rotation.y = -0.35;
  root.add(books);
  const defs = [
    [0.5, 0.07, 0.38, C.book3, 0.0],
    [0.46, 0.065, 0.35, C.book2, 0.06],
    [0.42, 0.06, 0.32, C.book1, -0.05],
  ];
  let y = 0.0;
  for (const [w, h, d, col, rot] of defs) {
    const b = rbox(w, h, d, 0.018, mat(col, { roughness: 0.7 }), books, [0, y + h / 2, 0], 4);
    b.rotation.y = rot;
    // pages
    const p = rbox(w - 0.03, h * 0.62, d - 0.025, 0.006, mat('#F6EFE3', { roughness: 0.9 }), b, [0.012, 0, 0], 2);
    y += h;
  }
  contactBlob(1.62, 1.18, 0.9, 0.75, 0.5);
}

// ---------------------------------------------------------------- avatar
// Built in WORLD coordinates (avatar group at origin). She sits slightly left of the sofa centre.
const avatar = new THREE.Group();
root.add(avatar);
const hands = [];
{
  const AX = -0.2;
  const skin = mat(C.skin, { roughness: 0.58 });
  const hijab = mat(C.hijab, { roughness: 0.8 });
  const blazer = mat(C.blazer, { roughness: 0.7 });
  const lapel = mat(C.lapel, { roughness: 0.65 });
  const trousers = mat(C.trousers, { roughness: 0.75 });
  const shoe = mat(C.shoe, { roughness: 0.55 });

  // legs: thighs forward on the seat, knees at the sofa front, shins down to the rug
  for (const s of [-1, 1]) {
    const x = AX + s * 0.14;
    limb([x, 0.73, -0.78], [x, 0.72, -0.2], 0.115, trousers, avatar); // thigh
    limb([x, 0.7, -0.17], [x, 0.13, -0.02], 0.09, trousers, avatar); // shin
    ball(0.1, shoe, avatar, [x, 0.075, 0.08], [1.0, 0.62, 1.6]); // shoe
  }
  // hips
  rbox(0.52, 0.2, 0.36, 0.09, trousers, avatar, [AX, 0.72, -0.76], 6);

  // torso (blazer), leaning slightly forward
  const torso = new THREE.Group();
  torso.position.set(AX, 0.7, -0.8);
  torso.rotation.x = 0.08;
  avatar.add(torso);
  rbox(0.6, 0.68, 0.38, 0.16, blazer, torso, [0, 0.36, 0], 8);

  // hijab chest panel tucked under the blazer: a V shape inside the lapels
  const vShape = new THREE.Shape();
  vShape.moveTo(-0.13, 0.66);
  vShape.lineTo(0.13, 0.66);
  vShape.lineTo(0.0, 0.36);
  vShape.closePath();
  const vGeo = new THREE.ExtrudeGeometry(vShape, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 4, curveSegments: 8 });
  const panel = mesh(vGeo, hijab, torso);
  panel.position.z = 0.175;

  // lapels: darker strips along the V edges, on top of the panel edges
  for (const s of [-1, 1]) {
    const top = new THREE.Vector3(s * 0.15, 0.68, 0.215);
    const bot = new THREE.Vector3(s * 0.012, 0.35, 0.215);
    const l = rbox(0.07, top.distanceTo(bot) + 0.04, 0.03, 0.014, lapel, torso, [0, 0, 0], 3);
    l.position.copy(top).add(bot).multiplyScalar(0.5);
    l.rotation.z = Math.atan2(bot.x - top.x, bot.y - top.y) * -1;
  }
  // collar band of the blazer at the neck sides
  for (const s of [-1, 1]) {
    ball(0.1, blazer, torso, [s * 0.17, 0.66, 0.1], [1.1, 0.5, 0.9]);
  }

  // neck wrap: short hijab tube from under the head into the blazer opening
  const neckPts = [
    [0.0, 0.0], [0.14, 0.0], [0.13, 0.06], [0.125, 0.14], [0.14, 0.22], [0.0, 0.22],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const neck = mesh(new THREE.LatheGeometry(neckPts, 48), hijab, torso);
  neck.position.set(0, 0.6, 0.0);

  // head group
  const head = new THREE.Group();
  head.position.set(0, 1.0, 0.0);
  head.rotation.x = 0.1;
  torso.add(head);
  ball(0.34, hijab, head, [0, 0.01, -0.025], [1.0, 1.05, 1.0]); // hijab shell
  ball(0.29, skin, head, [0, -0.005, 0.08], [0.93, 1.0, 1.0]); // skin face poking through -> oval opening

  const blushMat = mat(C.blush, { roughness: 0.7 });
  for (const s of [-1, 1]) {
    const b = ball(0.046, blushMat, head, [s * 0.14, -0.075, 0.335], [1.15, 0.7, 0.25]);
    b.castShadow = false;
  }
  const gold = new THREE.MeshStandardMaterial({ color: C.gold, roughness: 0.3, metalness: 0.85 });
  const gz = 0.36;
  for (const s of [-1, 1]) {
    const ring = mesh(new THREE.TorusGeometry(0.074, 0.0085, 12, 64), gold, head);
    ring.position.set(s * 0.09, 0.035, gz - 0.012);
    ring.rotation.y = s * 0.22;
    const arm = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 8), gold, head);
    arm.rotation.x = Math.PI / 2;
    arm.position.set(s * 0.205, 0.05, 0.21);
    arm.rotation.y = s * 0.35;
  }
  const bridge = mesh(new THREE.TorusGeometry(0.03, 0.007, 8, 24, Math.PI), gold, head);
  bridge.position.set(0, 0.042, gz + 0.004);

  // arms: shoulder -> elbow (down at the sides) -> forearm forward over the lap -> hand on the keyboard
  // laptop is yawed -0.6 so the keyboard shows on the right; hands rest on the visible keyboard
  const handTargets = { '-1': [0.04, 0.58], '1': [0.18, 0.66] };
  for (const s of [-1, 1]) {
    const [tx, tz] = handTargets[String(s)];
    const shoulder = [AX + s * 0.31, 1.27, -0.78];
    const elbow = [AX + s * 0.37, 0.93, -0.62];
    const wrist = [tx, KEY_Y + 0.075, tz - 0.13];
    limb(shoulder, elbow, 0.08, blazer, avatar);
    limb(elbow, wrist, 0.068, blazer, avatar);
    const hg = new THREE.Group();
    hg.position.set(tx, KEY_Y + 0.035, tz);
    avatar.add(hg);
    ball(0.065, skin, hg, [0, 0, 0], [1.0, 0.7, 1.25]);
    hands.push({ g: hg, y0: hg.position.y });
  }
}

// ---------------------------------------------------------------- cats
function catFace(parent, pos, scale = 1, eyes = 'closed') {
  const eyeMat = mat(C.eye, { roughness: 0.5 });
  const g = new THREE.Group();
  g.position.set(...pos);
  parent.add(g);
  for (const s of [-1, 1]) {
    const e = mesh(new THREE.TorusGeometry(0.03 * scale, 0.007 * scale, 8, 20, Math.PI), eyeMat, g);
    e.position.set(s * 0.07 * scale, 0.005 * scale, 0);
    e.rotation.z = Math.PI; // arc opens downward: a content, closed eye
    e.castShadow = false;
  }
  const nose = ball(0.021 * scale, mat(C.pink, { roughness: 0.5 }), g, [0, -0.04 * scale, 0.01 * scale], [1.25, 0.85, 0.7]);
  nose.castShadow = false;
  // tiny mouth: two small arcs under the nose
  for (const s of [-1, 1]) {
    const m = mesh(new THREE.TorusGeometry(0.014 * scale, 0.004 * scale, 6, 14, Math.PI), eyeMat, g);
    m.position.set(s * 0.014 * scale, -0.062 * scale, 0.004 * scale);
    m.rotation.z = Math.PI;
    m.castShadow = false;
  }
  return g;
}
function catEars(parent, color, pos, size = 1) {
  for (const s of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(0.07 * size, 0.12 * size, 24), mat(color, { roughness: 0.7 }), parent);
    ear.position.set(pos[0] + s * 0.095 * size, pos[1], pos[2]);
    ear.rotation.z = -s * 0.28;
    const inner = mesh(new THREE.ConeGeometry(0.04 * size, 0.08 * size, 20), mat(C.pink, { roughness: 0.7 }), ear);
    inner.position.set(0, -0.01 * size, 0.028 * size);
  }
}
// tabby stripe: a thin arc lying on the upper back of a body (partial torus)
function stripe(parent, material, pos, radius, arc, rotY, scale, tube = 0.011) {
  const s = mesh(new THREE.TorusGeometry(radius, tube, 8, 40, arc), material, parent);
  s.position.set(...pos);
  s.rotation.y = rotY;
  s.rotation.z = Math.PI / 2 - arc / 2;
  s.scale.set(...scale);
  return s;
}

const breathers = [];

// ginger cat: curled asleep on her lap (solid orange, a few darker bands, no white)
const ginger = new THREE.Group();
{
  root.add(ginger);
  const fur = mat(C.ginger, { roughness: 0.75 });
  const furD = mat(C.gingerDark, { roughness: 0.78 });
  ginger.position.set(-0.2, 0.84, -0.3);
  const bodyG = new THREE.Group();
  ginger.add(bodyG);
  ball(0.22, fur, bodyG, [0.02, 0.02, -0.02], [1.3, 0.8, 1.0]); // loaf body
  for (const x of [-0.08, 0.04, 0.16]) stripe(bodyG, furD, [x, 0.02, -0.02], 0.2, Math.PI * 0.8, Math.PI / 2, [1.0, 0.8, 1.3], 0.012);
  // head resting forward, facing the camera
  const h = new THREE.Group();
  h.position.set(-0.12, 0.07, 0.15);
  h.rotation.y = -0.25;
  h.rotation.z = 0.08;
  bodyG.add(h);
  ball(0.145, fur, h, [0, 0, 0], [1.08, 0.95, 1]);
  catEars(h, C.ginger, [0, 0.115, -0.01], 0.95);
  catFace(h, [0, 0.005, 0.135], 0.9);
  ball(0.05, fur, h, [0, -0.045, 0.125], [1.4, 0.8, 0.7]);
  // front paws tucked under the chin
  for (const s of [-1, 1]) ball(0.045, fur, bodyG, [-0.12 + s * 0.05, -0.05, 0.24], [1, 0.7, 1.3]);
  // tail wrapped around the front of the body
  const tail = mesh(new THREE.TorusGeometry(0.24, 0.036, 12, 64, Math.PI * 1.1), fur, bodyG);
  tail.rotation.x = Math.PI / 2;
  tail.rotation.z = 0.3;
  tail.position.set(0.02, -0.1, 0.02);
  tail.scale.set(1.2, 1.0, 1);
  breathers.push({ obj: bodyG, phase: 0 });
}

// grey tabby: lying on its side asleep on the rug, right of the table
const grey = new THREE.Group();
{
  root.add(grey);
  const fur = mat(C.grey, { roughness: 0.78 });
  const furD = mat(C.greyDark, { roughness: 0.8 });
  const white = mat(C.white, { roughness: 0.8 });
  grey.position.set(0.8, 0.035, 0.86);
  grey.rotation.y = -0.5;
  const bodyG = new THREE.Group();
  grey.add(bodyG);
  ball(0.19, fur, bodyG, [-0.04, 0.15, 0], [1.6, 0.8, 1.0]);
  ball(0.14, white, bodyG, [-0.02, 0.1, 0.1], [1.35, 0.55, 0.55]); // white belly
  // stripes only on the upper back (short arcs), not full rings
  for (const x of [-0.2, -0.08, 0.04]) stripe(bodyG, furD, [x, 0.15, 0], 0.192, Math.PI * 0.55, Math.PI / 2, [1.0, 0.8, 1.6], 0.012);
  const h = new THREE.Group();
  h.position.set(0.3, 0.17, 0.07);
  h.rotation.y = 0.75; // turned toward the camera
  h.rotation.z = -0.08;
  bodyG.add(h);
  ball(0.15, fur, h, [0, 0, 0], [1.05, 0.95, 1]);
  ball(0.1, fur, h, [0.1, -0.03, -0.02], [0.8, 0.8, 0.9]);
  ball(0.1, fur, h, [-0.1, -0.03, -0.02], [0.8, 0.8, 0.9]);
  catEars(h, C.grey, [0, 0.12, -0.01], 0.95);
  catFace(h, [0, 0.0, 0.14], 0.9);
  ball(0.052, white, h, [0, -0.05, 0.13], [1.4, 0.8, 0.7]); // white muzzle
  for (const x of [-0.035, 0, 0.035]) {
    const st = ball(0.012, furD, h, [x, 0.105, 0.095], [0.55, 1.8, 0.4]);
    st.castShadow = false;
  }
  // white paws (socks) stretched out in front
  limb([0.08, 0.1, 0.14], [0.27, 0.06, 0.22], 0.04, white, bodyG);
  limb([0.1, 0.06, 0.06], [0.3, 0.045, 0.12], 0.04, white, bodyG);
  // tail curled around the back
  const tail = mesh(new THREE.TorusGeometry(0.19, 0.034, 12, 48, Math.PI * 1.15), fur, bodyG);
  tail.rotation.x = Math.PI / 2;
  tail.position.set(-0.24, 0.06, -0.1);
  tail.rotation.z = 2.2;
  breathers.push({ obj: bodyG, phase: 2.1 });
  contactBlob(0.8, 0.86, 1.1, 0.8, 0.45, 0.04);
}

// fluffy dark brown cat: standing by the plant, head lowered, nose touching a leaf
const brownCat = new THREE.Group();
let brownTail;
{
  root.add(brownCat);
  const fur = mat(C.brown, { roughness: 0.85 });
  const furL = mat(C.brownLight, { roughness: 0.85 });
  brownCat.position.set(1.3, 0.035, 0.02);
  brownCat.rotation.y = 0.55; // side-on to the camera, facing the plant on its right
  const bodyG = new THREE.Group();
  brownCat.add(bodyG);
  // fluffy body from overlapping spheres
  ball(0.21, fur, bodyG, [0, 0.3, -0.06], [1.0, 0.95, 1.35]);
  ball(0.17, fur, bodyG, [0, 0.35, -0.24], [1.05, 1.0, 1.0]);
  ball(0.15, fur, bodyG, [0.1, 0.27, 0.0], [0.9, 1, 1.15]);
  ball(0.15, fur, bodyG, [-0.1, 0.27, 0.0], [0.9, 1, 1.15]);
  ball(0.14, fur, bodyG, [0, 0.21, -0.1], [1.2, 0.85, 1.25]);
  ball(0.13, fur, bodyG, [0, 0.33, 0.16], [1.05, 1.05, 0.85]); // chest fluff
  // lighter bands lying flat across the back (flattened, hugging the fur)
  for (const z of [-0.06, -0.17, -0.27]) {
    const b = ball(0.2, furL, bodyG, [0, 0.36, z], [1.0, 0.62, 0.07]);
    b.castShadow = false;
  }
  for (const s of [-1, 1]) {
    limb([s * 0.085, 0.24, 0.13], [s * 0.085, 0.05, 0.16], 0.045, fur, bodyG);
    limb([s * 0.095, 0.22, -0.24], [s * 0.095, 0.05, -0.25], 0.052, fur, bodyG);
    ball(0.05, fur, bodyG, [s * 0.085, 0.04, 0.18], [1, 0.7, 1.25]);
  }
  // head lowered toward the leaf
  const h = new THREE.Group();
  h.position.set(0, 0.34, 0.31);
  h.rotation.x = 0.3;
  h.rotation.y = 0; // turn the face toward the camera (three-quarter view)
  bodyG.add(h);
  ball(0.155, fur, h, [0, 0, 0], [1.08, 0.95, 1]);
  ball(0.11, fur, h, [0.1, -0.03, -0.02], [0.85, 0.95, 0.9]); // cheek fluff
  ball(0.11, fur, h, [-0.1, -0.03, -0.02], [0.85, 0.95, 0.9]);
  catEars(h, C.brown, [0, 0.125, -0.01], 1.0);
  catFace(h, [0, 0.0, 0.145], 0.95);
  ball(0.05, fur, h, [0, -0.05, 0.135], [1.4, 0.8, 0.7]);
  // bushy tail: smooth tapered tube along a curve, plus fluff spheres
  brownTail = new THREE.Group();
  brownTail.position.set(0, 0.36, -0.36);
  bodyG.add(brownTail);
  // bushy tail: thick, curving up and out to the side so it reads from the camera
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.02, 0), new THREE.Vector3(0.02, -0.1, -0.14), new THREE.Vector3(0.08, -0.2, -0.24),
    new THREE.Vector3(0.18, -0.24, -0.26), new THREE.Vector3(0.26, -0.16, -0.2),
  ]);
  mesh(new THREE.TubeGeometry(curve, 40, 0.07, 20, false), fur, brownTail);
  for (const [tt, r] of [[0.3, 0.085], [0.55, 0.095], [0.8, 0.09]]) {
    const p = curve.getPoint(tt);
    ball(r, fur, brownTail, [p.x, p.y, p.z]);
  }
  const tip = curve.getPoint(1);
  ball(0.075, furL, brownTail, [tip.x, tip.y, tip.z]);
  breathers.push({ obj: bodyG, phase: 4.2 });
  contactBlob(1.36, 0.36, 1.0, 1.0, 0.45, 0.04);
}

// ---------------------------------------------------------------- camera framing
const FIT_PADDING = 64; // leaves room for the lamp shadow on the right (>= 48px visible) // px, spec asks >= 48
const viewDir = new THREE.Vector3(0.2, 0.2, 1).normalize(); // slightly from the right and above
const target = new THREE.Vector3();
let basePos = new THREE.Vector3();

function sceneBounds() {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  // include the key-light shadow cast to the right of the lamp, which lies outside the geometry bounds
  box.max.x += 0.32;
  return box;
}

function fitCamera() {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const box = sceneBounds();
  box.getCenter(target);
  target.y -= 0.02;
  const corners = [];
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z));
  const padX = Math.min(FIT_PADDING, w * 0.16) / (w / 2);
  const padY = Math.min(FIT_PADDING, h * 0.16) / (h / 2);
  const limX = 1 - padX, limY = 1 - padY;
  let lo = 1, hi = 60;
  const cam = camera.clone();
  for (let i = 0; i < 40; i++) {
    const d = (lo + hi) / 2;
    cam.position.copy(target).addScaledVector(viewDir, d);
    cam.lookAt(target);
    cam.updateMatrixWorld(true);
    cam.updateProjectionMatrix();
    let ok = true;
    for (const c of corners) {
      const p = c.clone().project(cam);
      if (Math.abs(p.x) > limX || Math.abs(p.y) > limY) { ok = false; break; }
    }
    if (ok) hi = d; else lo = d;
  }
  basePos.copy(target).addScaledVector(viewDir, hi);
  camera.position.copy(basePos);
  camera.lookAt(target);
  camera.updateProjectionMatrix();
}

// ---------------------------------------------------------------- animation
const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
window.addEventListener('pointermove', (e) => {
  pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
}, { passive: true });

const clock = new THREE.Timer();
const lampPoint = root.userData.lamp.userData.point;
const sph = new THREE.Spherical();
const offset = new THREE.Vector3();

function animate() {
  clock.update();
  const t = clock.getElapsed();
  const motion = !reduceMotion.matches;
  if (motion) {
    for (const b of breathers) {
      const s = 1 + 0.015 * (1 + Math.sin((t / 3) * Math.PI * 2 + b.phase));
      b.obj.scale.set(1 + (s - 1) * 0.6, s, 1 + (s - 1) * 0.6);
    }
    brownTail.rotation.z = Math.sin(t * 0.9) * 0.22;
    brownTail.rotation.x = Math.sin(t * 0.6) * 0.05;
    hands.forEach((h, i) => {
      h.g.position.y = h.y0 + Math.max(0, Math.sin(t * 7 + i * 1.7)) * 0.012;
    });
    const pulse = 0.5 + 0.5 * Math.sin(t * 1.3);
    lampGlowMats[0].emissiveIntensity = 0.22 + pulse * 0.08;
    lampGlowMats[1].emissiveIntensity = 1.45 + pulse * 0.35;
    lampPoint.intensity = 2.0 + pulse * 0.4;
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
  } else {
    pointer.x = pointer.y = 0;
    for (const b of breathers) b.obj.scale.set(1, 1, 1);
  }
  // parallax: orbit camera around target by up to ±2°
  offset.copy(basePos).sub(target);
  sph.setFromVector3(offset);
  const maxA = THREE.MathUtils.degToRad(2);
  sph.theta += pointer.x * maxA;
  sph.phi = THREE.MathUtils.clamp(sph.phi + pointer.y * maxA * 0.6, 0.05, Math.PI - 0.05);
  camera.position.copy(target).add(offset.setFromSpherical(sph));
  camera.lookAt(target);
  renderer.render(scene, camera);
}

fitCamera();
renderer.setAnimationLoop(animate);
stage.classList.add('ready');

const ro = new ResizeObserver(() => fitCamera());
ro.observe(stage);
window.addEventListener('load', () => fitCamera());
document.fonts?.ready.then(() => fitCamera());

// debug helper for screenshots
window.__hero = { scene, camera, root, renderer, fitCamera, THREE };
