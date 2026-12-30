import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createLiveScreens } from './live.js';
import { createLetters } from './letters.js';
import { createWallText } from './walltext.js';
import { createPill } from './pill.js';
import { createCatReactions } from './cats.js';
import { setupPlants } from './plants.js';
import { setupCube } from './cube.js';
import { createHijab } from './hijab.js';
import { createCubeLayers, rigArm, createCubeSolver } from './cubeSolve.js';

// Toy-style live hero: smooth primitives, matte materials, live screens, intro written on the wall (HTML locked to a wall rectangle).

const C = {
  wall: '#EFE4D4',
  band: '#D8C3A5',
  trim: '#E6D3B8',
  floor: '#D9B68E',
  floorLine: '#C9A47B',
  skin: '#F1C9A5',
  hijab: '#B08F7A',
  hijabDark: '#9A7866',
  blush: '#E8939A',
  gold: '#C9A24A',
  blazer: '#2E2B29',
  lapel: '#232120',
  trousers: '#2A2826',
  shoe: '#6E4729',
  desk: '#C8956A',
  deskDark: '#A8744D',
  drawer: '#8E5E3C',
  chair: '#B98A66',
  chairDark: '#8A5E40',
  metal: '#4A4440',
  bezel: '#2B2826',
  lamp: '#D9A85C',
  mug: '#F3E9DA',
  pot: '#B8653F',
  leaf: '#6F8F4E',
  leafDark: '#5C7A3F',
  ginger: '#E08A3C',
  gingerDark: '#C46F2A',
  pink: '#E7A1A0',
  eye: '#2B211C',
  key: '#E9DCCB',
};

export function init(canvas, loader = null) {
  let letters = null;
  let wallText = null;
  let pill = null;
  let disposed = false;
  let raf = 0;
  let firstFrameRaf = 0;
  const ac = new AbortController();
  const { signal } = ac;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.wall);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);

  const mats = {};
  function mat(color, opts = {}) {
    const key = color + JSON.stringify(opts);
    if (!mats[key]) mats[key] = new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0, ...opts });
    return mats[key];
  }
  const root = new THREE.Group();
  scene.add(root);
  function mesh(geo, material, parent = root) {
    const m = new THREE.Mesh(geo, material);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const sphere = (r, seg = 40) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.66));
  function ball(r, material, parent, pos = [0, 0, 0], scale = [1, 1, 1]) {
    const m = mesh(sphere(r), material, parent);
    m.position.set(...pos);
    m.scale.set(...scale);
    return m;
  }
  function rbox(w, h, d, r, material, parent, pos = [0, 0, 0], seg = 5) {
    r = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3);
    const m = mesh(new RoundedBoxGeometry(w, h, d, seg, r), material, parent);
    m.position.set(...pos);
    return m;
  }
  const UP = new THREE.Vector3(0, 1, 0);
  function limb(a, b, r, material, parent) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const len = A.distanceTo(B);
    const m = mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, len - 2 * r), 10, 28), material, parent);
    m.position.copy(A).add(B).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(UP, B.clone().sub(A).normalize());
    return m;
  }
  function cyl(rt, rb, h, material, parent, pos, seg = 40) {
    const m = mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material, parent);
    m.position.set(...pos);
    return m;
  }

  // ---------------------------------------------------------------- lights
  scene.add(new THREE.HemisphereLight('#FFF6EA', '#CDB294', 0.85));
  const key = new THREE.DirectionalLight('#FFF1DF', 2.2);
  key.position.set(-3, 6, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -8; key.shadow.camera.right = 8;
  key.shadow.camera.top = 8; key.shadow.camera.bottom = -3;
  key.shadow.camera.near = 1; key.shadow.camera.far = 25;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 4;
  scene.add(key);
  const rim = new THREE.DirectionalLight('#FFD9B0', 0.6);
  rim.position.set(5, 3, -2);
  scene.add(rim);

  // ---------------------------------------------------------------- room: wall, band, trim, floor
  const WALL_Z = -2.6;
  {
    const wall = mesh(new THREE.PlaneGeometry(60, 30), mat(C.wall, { roughness: 0.95 }), root);
    wall.name = 'backWall';
    wall.position.set(0, 12, WALL_Z);
    wall.castShadow = false;
    // lower tan band
    const band = mesh(new THREE.PlaneGeometry(60, 1.25), mat(C.band, { roughness: 0.9 }), root);
    band.position.set(0, 0.625, WALL_Z + 0.005);
    band.castShadow = false;
    // rounded trim rail on top of the band
    // trim rail runs along the right part of the wall only, so it never crosses the intro written on the left
    const trim = mesh(new THREE.CapsuleGeometry(0.045, 30, 6, 20), mat(C.trim, { roughness: 0.7 }), root);
    trim.rotation.z = Math.PI / 2;
    trim.position.set(15.3, 1.25, WALL_Z + 0.03);
    // skirting
    const skirt = rbox(60, 0.12, 0.05, 0.02, mat('#CDB494', { roughness: 0.8 }), root, [0, 0.06, WALL_Z + 0.025]);
    // floor: warm wood with plank lines
    const floor = mesh(new THREE.PlaneGeometry(60, 30), mat(C.floor, { roughness: 0.8 }), root);
    floor.name = 'floor';
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, WALL_Z + 15);
    floor.castShadow = false;
    for (let i = 0; i < 14; i++) {
      const z = WALL_Z + 0.35 + i * 0.55;
      const line = mesh(new THREE.PlaneGeometry(60, 0.012), mat(C.floorLine, { roughness: 0.9 }), root);
      line.rotation.x = -Math.PI / 2;
      line.position.set(0, 0.002, z);
      line.castShadow = false;
    }
    // staggered plank joints
    for (let i = 0; i < 14; i++) {
      const z = WALL_Z + 0.35 + i * 0.55;
      for (let j = -6; j <= 6; j++) {
        const x = j * 1.6 + (i % 2) * 0.8;
        const joint = mesh(new THREE.PlaneGeometry(0.012, 0.55), mat(C.floorLine, { roughness: 0.9 }), root);
        joint.rotation.x = -Math.PI / 2;
        joint.position.set(x, 0.002, z + 0.275);
        joint.castShadow = false;
      }
    }
  }

  // ---------------------------------------------------------------- wall decor: "pixel by pixel" sign + tile frame
  {
    const cv = document.createElement('canvas');
    cv.width = 1024; cv.height = 200;
    const c = cv.getContext('2d');
    const cols = ['#C98B6B', '#9CAF88', '#D9A85C', '#8B5E3C'];
    cols.forEach((col, i) => {
      c.fillStyle = col;
      const x = 20 + (i % 2) * 62, y = 40 + Math.floor(i / 2) * 62;
      c.beginPath(); c.roundRect(x, y, 52, 52, 12); c.fill();
    });
    c.fillStyle = '#6E4729';
    c.font = '700 120px "Space Grotesk", Inter, system-ui, sans-serif';
    c.textBaseline = 'middle';
    c.fillText('pixel by pixel', 170, 104);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const sign = mesh(new THREE.PlaneGeometry(2.3, 0.45), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8 }), root);
    sign.position.set(2.05, 2.9, WALL_Z + 0.012);
    sign.castShadow = false;

    // framed tile art
    const frame = new THREE.Group();
    frame.position.set(3.55, 2.9, WALL_Z + 0.03);
    frame.rotation.z = -0.04;
    root.add(frame);
    rbox(0.78, 0.78, 0.05, 0.04, mat('#4A2F1E', { roughness: 0.6 }), frame, [0, 0, 0]);
    rbox(0.66, 0.66, 0.02, 0.02, mat('#F4EBDD', { roughness: 0.9 }), frame, [0, 0, 0.025]);
    const tileCols = ['#9CAF88', '#E6D3B8', '#C98B6B', '#D9A85C', '#8B5E3C', '#B08F7A', '#6F8F5E', '#EFE4D4', '#A8856C'];
    tileCols.forEach((col, i) => {
      const x = ((i % 3) - 1) * 0.19, y = (1 - Math.floor(i / 3)) * 0.19;
      rbox(0.16, 0.16, 0.02, 0.03, mat(col, { roughness: 0.7 }), frame, [x, y, 0.04], 3);
    });
  }

  // ---------------------------------------------------------------- desk
  const DX = 2.3; // desk centre x
  const DESK_TOP = 0.78;
  const DESK_Z = -1.95; // desk centre z (depth 1.0 -> front edge -1.45, back -2.45)
  {
    const desk = new THREE.Group();
    desk.position.set(DX, 0, DESK_Z);
    root.add(desk);
    const deskTop = rbox(3.9, 0.08, 1.0, 0.035, mat(C.desk, { roughness: 0.55 }), desk, [0, DESK_TOP - 0.04, 0]);
    deskTop.name = 'deskTop';
    // drawer unit on the left
    rbox(0.78, 0.66, 0.86, 0.04, mat(C.drawer, { roughness: 0.6 }), desk, [-1.45, 0.35, -0.02]);
    for (const y of [0.5, 0.2]) {
      rbox(0.66, 0.25, 0.02, 0.01, mat('#9C6844', { roughness: 0.6 }), desk, [-1.45, y, 0.42], 2);
      rbox(0.2, 0.035, 0.03, 0.015, mat(C.gold, { roughness: 0.35, metalness: 0.7 }), desk, [-1.45, y, 0.44], 2);
    }
    // legs on the right
    for (const [x, z] of [[1.7, -0.38], [1.7, 0.38]] ) {
      cyl(0.045, 0.035, DESK_TOP - 0.08, mat(C.drawer, { roughness: 0.6 }), desk, [x, (DESK_TOP - 0.08) / 2, z], 24);
    }
  }

  // ---------------------------------------------------------------- live screen textures
  function canvasTex(w, h) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }
  const screens = {
    codeTex: canvasTex(512, 384), // big monitor (4:3)
    ipadTex: canvasTex(614, 384), // small monitor (~16:10), static design
    phoneTex: canvasTex(256, 512),
    tabTex: canvasTex(512, 344),
  };
  const live = createLiveScreens(screens, reduceMotion.matches);
  function screenMat(tex) {
    return new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  }
  function monitor(w, h, tex, parent, pos, tilt = -0.04) {
    const g = new THREE.Group();
    g.position.set(...pos);
    parent.add(g);
    // stand
    rbox(w * 0.28, 0.025, 0.2, 0.012, mat(C.bezel, { roughness: 0.5 }), g, [0, 0.012, 0.02]);
    rbox(0.06, h * 0.42, 0.04, 0.015, mat(C.bezel, { roughness: 0.5 }), g, [0, h * 0.21, -0.02]);
    const head = new THREE.Group();
    head.position.set(0, h * 0.42 + 0.04 + h / 2 - 0.02, 0);
    head.rotation.x = tilt;
    g.add(head);
    rbox(w + 0.05, h + 0.05, 0.045, 0.02, mat(C.bezel, { roughness: 0.45 }), head, [0, 0, 0]);
    const scr = mesh(new THREE.PlaneGeometry(w, h), screenMat(tex), head);
    scr.position.z = 0.024;
    scr.castShadow = false;
    return g;
  }

  // big code monitor (centre), small static design monitor (left), phone + tablet (right)
  const bigMon = monitor(1.5, 1.125, screens.codeTex, root, [DX + 0.05, DESK_TOP, -2.22]);
  bigMon.name = 'bigMonitor';
  const codeMon = monitor(0.78, 0.49, screens.ipadTex, root, [DX - 1.35, DESK_TOP, -2.12]);
  codeMon.name = 'codeMonitor';
  codeMon.rotation.y = 0.32;
  // tablet on a small stand, angled toward her
  {
    const g = new THREE.Group();
    g.position.set(DX + 1.2, DESK_TOP, -2.05);
    g.rotation.y = -0.3;
    g.name = 'tabletStand';
    root.add(g);
    rbox(0.62, 0.42, 0.025, 0.02, mat(C.bezel, { roughness: 0.45 }), g, [0, 0.22, 0]);
    const scr = mesh(new THREE.PlaneGeometry(0.58, 0.38), screenMat(screens.tabTex), g);
    scr.position.set(0, 0.22, 0.014);
    scr.castShadow = false;
    g.children[0].rotation.x = -0.12;
    scr.rotation.x = -0.12;
    rbox(0.3, 0.02, 0.16, 0.01, mat('#8A8178', { roughness: 0.5 }), g, [0, 0.01, 0.02]);
  }
  // phone standing on a dock
  {
    const g = new THREE.Group();
    g.position.set(DX + 0.78, DESK_TOP, -1.82);
    g.rotation.y = -0.2;
    g.name = 'phoneDock';
    root.add(g);
    const body = rbox(0.17, 0.34, 0.018, 0.02, mat(C.bezel, { roughness: 0.45 }), g, [0, 0.18, 0]);
    body.rotation.x = -0.12;
    const scr = mesh(new THREE.PlaneGeometry(0.15, 0.31), screenMat(screens.phoneTex), g);
    scr.position.set(0, 0.18, 0.0105);
    scr.rotation.x = -0.12;
    scr.castShadow = false;
    rbox(0.2, 0.025, 0.12, 0.01, mat('#8A8178', { roughness: 0.5 }), g, [0, 0.012, 0.02]);
  }

  // keyboard + mouse in front of her
  const keys = [];
  {
    const kb = new THREE.Group();
    kb.name = 'keyboard';
    kb.position.set(DX, DESK_TOP, -1.72);
    root.add(kb);
    rbox(1.02, 0.03, 0.26, 0.012, mat('#3A3531', { roughness: 0.6 }), kb, [0, 0.015, 0]);
    for (let r = 0; r < 4; r++) {
      for (let k = 0; k < 13; k++) {
        const m = rbox(0.046, 0.012, 0.046, 0.004, mat(C.key, { roughness: 0.6 }).clone(), kb, [-0.45 + k * 0.075, 0.034, -0.09 + r * 0.058], 2);
        m.castShadow = false;
        keys.push(m);
      }
    }
    ball(0.045, mat('#E9DCCB', { roughness: 0.5 }), root, [DX + 0.56, DESK_TOP + 0.025, -1.7], [0.8, 0.55, 1.25]).name = 'deskMouse';
  }

  // desk lamp (right), mug with steam, small plant
  const lampMats = [];
  let lampLight;
  {
    const lamp = new THREE.Group();
    lamp.name = 'deskLamp';
    lamp.position.set(DX + 1.68, DESK_TOP, -2.2);
    root.add(lamp);
    cyl(0.11, 0.12, 0.03, mat(C.drawer, { roughness: 0.5 }), lamp, [0, 0.015, 0]);
    cyl(0.018, 0.018, 0.62, mat(C.drawer, { roughness: 0.5 }), lamp, [0, 0.33, 0], 16);
    const arm = cyl(0.016, 0.016, 0.34, mat(C.drawer, { roughness: 0.5 }), lamp, [-0.12, 0.66, 0.06], 16);
    arm.rotation.z = 1.05;
    arm.rotation.x = -0.3;
    const shadePts = [[0, 0.2], [0.07, 0.2], [0.16, 0.0], [0.15, 0.0], [0.065, 0.19], [0, 0.19]].map(([x, y]) => new THREE.Vector2(x, y));
    const shadeMat = new THREE.MeshStandardMaterial({ color: '#E8B968', roughness: 0.5, side: THREE.DoubleSide, emissive: '#FFC98A', emissiveIntensity: 0.35 });
    const shade = mesh(new THREE.LatheGeometry(shadePts, 48), shadeMat, lamp);
    shade.position.set(-0.27, 0.5, 0.14);
    shade.rotation.x = 0.35;
    lampMats.push(shadeMat);
    const inner = new THREE.MeshStandardMaterial({ color: '#FFE7BF', emissive: '#FFD9A0', emissiveIntensity: 1.8, side: THREE.DoubleSide });
    const disc = mesh(new THREE.CircleGeometry(0.14, 40), inner, lamp);
    disc.position.set(-0.27, 0.505, 0.14);
    disc.rotation.x = Math.PI / 2 + 0.35;
    disc.castShadow = false;
    lampMats.push(inner);
    lampLight = new THREE.PointLight('#FFD9A0', 1.6, 3.2, 1.6);
    lampLight.position.set(-0.27, 0.46, 0.16);
    lamp.add(lampLight);
  }
  const steam = [];
  let mugPos;
  {
    const mug = new THREE.Group();
    mug.name = 'deskMug';
    mugPos = [DX + 1.45, DESK_TOP, -1.72];
    mug.position.set(...mugPos);
    root.add(mug);
    const pts = [[0, 0], [0.06, 0], [0.075, 0.012], [0.08, 0.05], [0.082, 0.14], [0.084, 0.16], [0.076, 0.162], [0.074, 0.15], [0.07, 0.03], [0, 0.025]].map(([x, y]) => new THREE.Vector2(x, y));
    mesh(new THREE.LatheGeometry(pts, 48), mat(C.mug, { roughness: 0.5, side: THREE.DoubleSide }), mug);
    const handle = mesh(new THREE.TorusGeometry(0.042, 0.011, 12, 32, Math.PI * 1.2), mat(C.mug, { roughness: 0.5 }), mug);
    handle.position.set(0.085, 0.085, 0);
    handle.rotation.z = -Math.PI * 0.6;
    const coffee = mesh(new THREE.CircleGeometry(0.07, 32), mat('#5A3A26', { roughness: 0.3 }), mug);
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.y = 0.135;
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(sphere(0.03, 16), new THREE.MeshBasicMaterial({ color: '#B9A38C', transparent: true, opacity: 0, depthWrite: false }));
      m.userData.ph = i / 6;
      root.add(m);
      steam.push(m);
    }
  }
  {
    const plant = new THREE.Group();
    plant.name = 'deskPlant';
    plant.position.set(DX + 1.05, DESK_TOP, -2.3);
    root.add(plant);
    const potPts = [[0, 0], [0.07, 0], [0.085, 0.02], [0.095, 0.15], [0.1, 0.16], [0.09, 0.16], [0, 0.15]].map(([x, y]) => new THREE.Vector2(x, y));
    mesh(new THREE.LatheGeometry(potPts, 40), mat(C.pot, { roughness: 0.75, side: THREE.DoubleSide }), plant);
    const defs = [[0.2, 0.2, 0.3], [1.6, 0.5, 0.26], [3.0, 0.3, 0.32], [4.4, 0.55, 0.25], [5.5, 0.25, 0.28]];
    for (const [yaw, tilt, len] of defs) {
      const g = new THREE.Group();
      g.position.y = 0.15;
      g.rotation.y = yaw;
      const t = new THREE.Group();
      t.name = 'plantStem';
      t.rotation.x = tilt;
      g.add(t);
      const leaf = ball(1, mat(yaw > 3 ? C.leafDark : C.leaf, { roughness: 0.55 }), t, [0, len * 0.55, 0], [len * 0.22, len * 0.55, 0.02]);
      plant.add(g);
    }
  }

  // ---------------------------------------------------------------- ginger cat asleep on the desk (left end)
  let catBody, catTail;
  let gingerCat, greyCat, brownCat;
  {
    const cat = new THREE.Group();
    cat.position.set(DX - 1.45, DESK_TOP, -1.72);
    cat.rotation.y = 0.5;
    root.add(cat);
    catBody = new THREE.Group();
    cat.add(catBody);
    const fur = mat(C.ginger, { roughness: 0.8 });
    const furD = mat(C.gingerDark, { roughness: 0.8 });
    ball(0.17, fur, catBody, [0, 0.11, 0], [1.35, 0.72, 1.0]);
    for (const x of [-0.1, 0.0, 0.1]) {
      const s = mesh(new THREE.TorusGeometry(0.17, 0.009, 8, 40, Math.PI * 0.7), furD, catBody);
      s.position.set(x, 0.11, 0);
      s.rotation.y = Math.PI / 2;
      s.rotation.z = Math.PI * 0.15;
      s.scale.set(1.0, 0.72, 1.35);
    }
    const h = new THREE.Group();
    h.position.set(0.2, 0.1, 0.06);
    h.rotation.y = 0.6;
    catBody.add(h);
    ball(0.115, fur, h, [0, 0, 0], [1.05, 0.9, 1]);
    for (const s of [-1, 1]) {
      const ear = mesh(new THREE.ConeGeometry(0.045, 0.08, 20), fur, h);
      ear.position.set(s * 0.065, 0.1, -0.01);
      ear.rotation.z = -s * 0.25;
      const inner = mesh(new THREE.ConeGeometry(0.025, 0.05, 16), mat(C.pink), h);
      inner.position.set(s * 0.065, 0.098, 0.004);
      inner.rotation.z = -s * 0.25;
    }
    for (const s of [-1, 1]) {
      const e = mesh(new THREE.TorusGeometry(0.024, 0.006, 8, 20, Math.PI), mat(C.eye), h);
      e.position.set(s * 0.045, 0.005, 0.108);
      e.rotation.z = Math.PI;
      e.castShadow = false;
    }
    ball(0.016, mat(C.pink), h, [0, -0.03, 0.115], [1.25, 0.85, 0.7]).castShadow = false;
    // tail grows out of the rear of the body and wraps around the front
    catTail = new THREE.Group();
    catBody.add(catTail);
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.15, 0.086, -0.03),
      new THREE.Vector3(-0.22, 0.068, 0.00),
      new THREE.Vector3(-0.245, 0.054, 0.09),
      new THREE.Vector3(-0.185, 0.050, 0.168),
      new THREE.Vector3(-0.09, 0.052, 0.188),
      new THREE.Vector3(-0.01, 0.060, 0.158),
    ]);
    mesh(new THREE.TubeGeometry(tailCurve, 48, 0.032, 14, false), fur, catTail);
    ball(0.034, fur, catTail, [-0.15, 0.086, -0.03]);
    ball(0.032, fur, catTail, [-0.01, 0.060, 0.158]);
    cat.name = 'gingerCat';
    gingerCat = { cat, body: catBody, head: h };
  }

  let bookshelf = null;
  let cubeDrag = null;
  let cubeLayers = null;
  let cubeSolver = null;
  // ---------------------------------------------------------------- room fill (30 Dec): burgundy rug, grey + brown cats, low bookshelf, floor plant
  // All static. Built from the same rounded primitives and cached materials as the rest of the scene.
  {
    // ---- deep burgundy rug under the desk and chair, reaching toward the camera
    const rug = new THREE.Group();
    rug.position.set(DX + 0.05, 0, -0.55);
    root.add(rug);
    const rugEdge = rbox(4.3, 0.022, 2.75, 0.011, mat('#8E3A4C', { roughness: 0.95 }), rug, [0, 0.011, 0], 3);
    rugEdge.castShadow = false;
    const rugTop = rbox(4.08, 0.03, 2.53, 0.014, mat('#6E2233', { roughness: 0.95 }), rug, [0, 0.017, 0], 3);
    rugTop.name = 'rugTop';
    rugTop.castShadow = false;
    const rugIn = rbox(3.7, 0.034, 2.15, 0.016, mat('#752637', { roughness: 0.95 }), rug, [0, 0.017, 0], 3);
    rugIn.castShadow = false;

    // ---- low bookshelf on the left, standing on the floor under the intro text
    const shelf = new THREE.Group();
    shelf.position.set(-1.95, 0, -2.33); // back flush against the left wall, in front of the skirting
    root.add(shelf);
    bookshelf = shelf;
    // small contact shadow where the shelf meets the floor and the skirting
    {
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
      const c = cv.getContext('2d');
      const g = c.createRadialGradient(128, 64, 10, 128, 64, 120);
      g.addColorStop(0, 'rgba(60,38,22,0.42)'); g.addColorStop(0.55, 'rgba(60,38,22,0.20)'); g.addColorStop(1, 'rgba(60,38,22,0)');
      c.fillStyle = g; c.fillRect(0, 0, 256, 128);
      const tex = new THREE.CanvasTexture(cv);
      const sh = mesh(new THREE.PlaneGeometry(3.0, 0.95), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }), shelf);
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(0, 0.004, 0.12);
      sh.castShadow = false; sh.receiveShadow = false;
    }
    const wood = mat('#B9855C', { roughness: 0.62 });
    const woodD = mat('#9C6A45', { roughness: 0.62 });
    rbox(2.6, 0.05, 0.46, 0.02, woodD, shelf, [0, 0.025, 0]);                 // plinth
    rbox(0.05, 0.36, 0.44, 0.018, wood, shelf, [-1.275, 0.21, 0]);            // left side
    rbox(0.05, 0.36, 0.44, 0.018, wood, shelf, [1.275, 0.21, 0]);             // right side
    const shelfTop = rbox(2.6, 0.045, 0.46, 0.018, wood, shelf, [0, 0.385, 0]); // top
    shelfTop.name = 'shelfTop';
    rbox(2.5, 0.31, 0.03, 0.01, mat('#8A5A3A', { roughness: 0.7 }), shelf, [0, 0.21, -0.2]); // back
    rbox(2.5, 0.025, 0.4, 0.01, woodD, shelf, [0, 0.2, 0.01]);                // middle shelf
    const bookCols = ['#8B5E3C', '#D8C3A5', '#9CAF88', '#C98B8B', '#A8744D', '#B08F7A', '#7E9A78', '#C9A27E'];
    // lower row of books
    let bx = -1.18;
    for (let i = 0; i < 7; i++) {
      const bw = 0.055 + (i % 3) * 0.012, bh = 0.12 + ((i * 5) % 3) * 0.012;
      const b = rbox(bw, bh, 0.3, 0.012, mat(bookCols[i % bookCols.length], { roughness: 0.7 }), shelf, [bx + bw / 2, 0.05 + bh / 2, 0.02], 2);
      if (i === 5) { b.rotation.z = -0.22; b.position.x += 0.02; }
      bx += bw + 0.006 + (i === 5 ? 0.03 : 0);
    }
    // two books lying flat at the end of the lower row
    rbox(0.3, 0.035, 0.26, 0.012, mat('#C98B8B', { roughness: 0.7 }), shelf, [-0.5, 0.068, 0.03], 2);
    rbox(0.27, 0.032, 0.24, 0.012, mat('#D8C3A5', { roughness: 0.7 }), shelf, [-0.49, 0.1, 0.03], 2).rotation.y = 0.12;
    // upper row: books on the left, small plant, Rubik's cube
    bx = -1.18;
    for (let i = 0; i < 6; i++) {
      const bw = 0.06 + ((i + 1) % 3) * 0.012, bh = 0.15 + ((i * 3) % 3) * 0.014;
      const b = rbox(bw, bh, 0.28, 0.012, mat(bookCols[(i + 3) % bookCols.length], { roughness: 0.7 }), shelf, [bx + bw / 2, 0.2125 + bh / 2, 0.0], 2);
      if (i === 4) { b.rotation.z = 0.2; }
      bx += bw + 0.006;
    }
    rbox(0.26, 0.03, 0.24, 0.012, mat('#9CAF88', { roughness: 0.7 }), shelf, [-0.42, 0.228, 0.02], 2);
    rbox(0.04, 0.31, 0.4, 0.012, wood, shelf, [-0.12, 0.21, 0.01]);                  // middle divider
    bx = 0.0;
    for (let i = 0; i < 6; i++) {
      const bw = 0.06 + (i % 3) * 0.012, bh = 0.13 + ((i * 7) % 3) * 0.012;
      rbox(bw, bh, 0.28, 0.012, mat(bookCols[(i + 5) % bookCols.length], { roughness: 0.7 }), shelf, [bx + bw / 2, 0.2125 + bh / 2, 0.0], 2);
      bx += bw + 0.006;
    }
    rbox(0.28, 0.034, 0.25, 0.012, mat('#B08F7A', { roughness: 0.7 }), shelf, [0.72, 0.23, 0.02], 2);
    rbox(0.25, 0.03, 0.23, 0.012, mat('#7E9A78', { roughness: 0.7 }), shelf, [0.73, 0.262, 0.02], 2).rotation.y = -0.1;
    bx = -0.02;
    for (let i = 0; i < 8; i++) {
      const bw = 0.055 + ((i + 2) % 3) * 0.012, bh = 0.115 + ((i * 4) % 3) * 0.012;
      const b = rbox(bw, bh, 0.3, 0.012, mat(bookCols[(i + 2) % bookCols.length], { roughness: 0.7 }), shelf, [bx + bw / 2, 0.05 + bh / 2, 0.02], 2);
      if (i === 7) { b.rotation.z = 0.24; b.position.x -= 0.015; }
      bx += bw + 0.006;
    }
    // small woven basket on the lower right
    rbox(0.34, 0.13, 0.3, 0.035, mat('#C9A27E', { roughness: 0.9 }), shelf, [0.95, 0.115, 0.02], 3);
    // small potted plant on top
    {
      const p = new THREE.Group();
      p.name = 'shelfPlant';
      p.position.set(1.12, 0.4075, 0.02); p.scale.setScalar(0.85); // moved to the right end so it stays clear of the skills line
      shelf.add(p);
      const potPts = [[0, 0], [0.06, 0], [0.072, 0.015], [0.08, 0.11], [0.084, 0.12], [0.074, 0.12], [0, 0.11]].map(([x, y]) => new THREE.Vector2(x, y));
      mesh(new THREE.LatheGeometry(potPts, 28), mat('#E8D8C3', { roughness: 0.7, side: THREE.DoubleSide }), p);
      const defs = [[0.3, 0.35, 0.11], [1.7, 0.55, 0.10], [3.1, 0.3, 0.12], [4.6, 0.6, 0.09], [5.6, 0.2, 0.10]]; // shorter leaves, clear of the skills line
      for (const [yaw, tilt, len] of defs) {
        const g = new THREE.Group();
        g.position.y = 0.11;
        g.rotation.y = yaw;
        const t = new THREE.Group();
        t.name = 'plantStem';
        t.rotation.x = tilt;
        g.add(t);
        ball(1, mat(yaw > 3 ? C.leafDark : C.leaf, { roughness: 0.55 }), t, [0, len * 0.55, 0], [len * 0.3, len * 0.55, 0.018]);
        p.add(g);
      }
    }
    // little Rubik's cube on top
    {
      const cube = new THREE.Group();
      cube.name = 'rubiksCube';
      cube.position.set(0.95, 0.4075 + 0.065, 0.02);
      cube.rotation.y = 0.35;
      shelf.add(cube);
      // 26 small pieces so each layer can turn; built solved, then scrambled.
      const pitch = 0.13 / 3;
      const bodyGeo = new RoundedBoxGeometry(pitch, pitch, pitch, 2, 0.005);
      const bodyMat = mat('#2B2826', { roughness: 0.5 });
      const hs = 0.0172, cr = 0.005;
      const tile = new THREE.Shape();
      tile.moveTo(-hs + cr, -hs);
      tile.lineTo(hs - cr, -hs); tile.quadraticCurveTo(hs, -hs, hs, -hs + cr);
      tile.lineTo(hs, hs - cr); tile.quadraticCurveTo(hs, hs, hs - cr, hs);
      tile.lineTo(-hs + cr, hs); tile.quadraticCurveTo(-hs, hs, -hs, hs - cr);
      tile.lineTo(-hs, -hs + cr); tile.quadraticCurveTo(-hs, -hs, -hs + cr, -hs);
      const tileGeo = new THREE.ShapeGeometry(tile, 3);
      const faces = [
        [[0, 1, 0], '#F3E9DA'], [[0, 0, 1], '#C8453A'], [[0, -1, 0], '#D9A85C'],
        [[-1, 0, 0], '#6F8F4E'], [[1, 0, 0], '#4A78B5'], [[0, 0, -1], '#E08A3C'],
      ].map(([n, col]) => ({ n: new THREE.Vector3(...n), m: mat(col, { roughness: 0.45 }) }));
      const front = new THREE.Vector3(0, 0, 1);
      const cubePieces = [];
      for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
        if (!x && !y && !z) continue;
        const piece = new THREE.Group();
        piece.position.set(x * pitch, y * pitch, z * pitch);
        mesh(bodyGeo, bodyMat, piece);
        for (const { n, m } of faces) {
          if (n.x * x + n.y * y + n.z * z !== 1) continue;
          const s = mesh(tileGeo, m, piece);
          s.name = 'cubeSticker';
          s.position.copy(n).multiplyScalar(pitch / 2 + 0.0006);
          s.quaternion.setFromUnitVectors(front, n);
          s.castShadow = false;
        }
        cube.add(piece);
        cubePieces.push(piece);
      }
      cubeLayers = createCubeLayers(cube, cubePieces);
      root.attach(cube);
    }

    // ---- grey marble cat asleep on a round plush bed, left of the chair, in front of the bookshelf
    {
      const gx = -0.55, gz = -0.25;
      const bed = new THREE.Group();
      bed.name = 'greyBed';
      bed.position.set(gx, 0, gz);
      root.add(bed);
      const plush = mat('#E4D2BA', { roughness: 0.95 });
      const plushIn = mat('#D2BCA0', { roughness: 0.95 });
      cyl(0.46, 0.48, 0.07, plush, bed, [0, 0.035, 0], 48);
      const rim = mesh(new THREE.TorusGeometry(0.4, 0.075, 16, 56), plush, bed);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.1;
      rim.scale.z = 0.9;
      const cushion = cyl(0.36, 0.36, 0.03, plushIn, bed, [0, 0.075, 0], 40);
      cushion.castShadow = false;

      const cat = new THREE.Group();
      cat.position.set(gx, 0.085, gz);
      cat.rotation.y = 0.55;
      root.add(cat);
      const fur = mat('#A3A6AB', { roughness: 0.85 });
      const furD = mat('#6E7178', { roughness: 0.85 });
      const white = mat('#F6F1E8', { roughness: 0.85 });
      const greyBodyStart = cat.children.length;
      // curled body: a rounded ring of fur
      const body = ball(0.2, fur, cat, [-0.03, 0.1, -0.02], [1.25, 0.62, 1.1]);
      // marble stripes across the back
      for (const [x, rz] of [[-0.17, 0.25], [-0.07, 0.1], [0.03, -0.05]]) {
        const s = mesh(new THREE.TorusGeometry(0.2, 0.011, 8, 40, Math.PI * 0.62), furD, cat);
        s.position.set(x, 0.1, -0.02);
        s.rotation.y = Math.PI / 2;
        s.rotation.z = Math.PI * 0.19 + rz;
        s.scale.set(1.0, 0.62, 1.25);
      }
      // white tummy peeking out at the front
      ball(0.1, white, cat, [0.02, 0.07, 0.15], [1.3, 0.5, 0.55]).castShadow = false;
      const greyBodyParts = cat.children.slice(greyBodyStart);
      // head resting on the paws, turned toward the camera
      const h = new THREE.Group();
      h.position.set(0.15, 0.12, 0.1);
      h.rotation.y = 0.75;
      h.rotation.z = 0.08;
      cat.add(h);
      ball(0.115, fur, h, [0, 0, 0], [1.08, 0.88, 1]);
      for (const s of [-1, 1]) {
        const ear = mesh(new THREE.ConeGeometry(0.045, 0.085, 20), fur, h);
        ear.position.set(s * 0.066, 0.1, -0.01);
        ear.rotation.z = -s * 0.28;
        const inner = mesh(new THREE.ConeGeometry(0.025, 0.052, 16), mat(C.pink), h);
        inner.position.set(s * 0.066, 0.098, 0.004);
        inner.rotation.z = -s * 0.28;
      }
      // forehead stripes
      for (const s of [-1, 0, 1]) {
        const st = rbox(0.012, 0.05, 0.012, 0.005, furD, h, [s * 0.028, 0.075, 0.078], 2);
        st.rotation.x = -0.55;
        st.castShadow = false;
      }
      // closed sleeping eyes
      for (const s of [-1, 1]) {
        const e = mesh(new THREE.TorusGeometry(0.024, 0.006, 8, 20, Math.PI), mat(C.eye), h);
        e.position.set(s * 0.046, 0.004, 0.108);
        e.rotation.z = Math.PI;
        e.castShadow = false;
      }
      // white muzzle and chest
      ball(0.05, white, h, [0, -0.038, 0.092], [1.35, 0.75, 0.6]).castShadow = false;
      ball(0.014, mat(C.pink), h, [0, -0.026, 0.128], [1.25, 0.85, 0.7]).castShadow = false;
      ball(0.07, white, cat, [0.17, 0.07, 0.2], [1.0, 0.6, 0.7]);
      // white front paws tucked under the chin (white socks)
      const greyPaws = [];
      for (const s of [-1, 1]) {
        const paw = ball(0.042, white, cat, [0.2 + s * 0.012, 0.045, 0.2 + s * 0.055], [1.35, 0.62, 0.9]);
        paw.rotation.y = 0.5;
        greyPaws.push(paw);
      }
      // tail wrapped around the outside of the body, grey with painted bands and a darker tip
      const tailCurvePoints = [
        [-0.24, 0.07, -0.10],
        [-0.285, 0.065, 0.0],
        [-0.27, 0.065, 0.10],
        [-0.19, 0.065, 0.20],
        [-0.07, 0.065, 0.265],
        [0.06, 0.07, 0.275],
      ].map(([x, y, z]) => new THREE.Vector3(x, y, z));
      const tailCurve = new THREE.CatmullRomCurve3(tailCurvePoints);
      const tailMat = fur.clone();
      tailMat.name = 'greyTailFur';
      tailMat.onBeforeCompile = (shader) => {
        shader.vertexShader = 'varying float vTailU;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace(
          '#include <uv_vertex>',
          '#include <uv_vertex>\n vTailU = uv.x;'
        );
        shader.fragmentShader = 'varying float vTailU;\n' + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          {
            float band = 0.0;
            for (int i = 0; i < 4; i++) {
              float center = 0.16 + float(i) * 0.20;
              band = max(band, 1.0 - smoothstep(0.028, 0.048, abs(vTailU - center)));
            }
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.4314, 0.4431, 0.4706), band);
          }`
        );
      };
      tailMat.customProgramCacheKey = () => 'greyTailBands';
      const tail = mesh(new THREE.TubeGeometry(tailCurve, 72, 0.04, 16, false), tailMat, cat);
      tail.userData.curvePoints = tailCurvePoints;
      const tailRoot = ball(0.04, fur, cat, [-0.24, 0.07, -0.10]);
      const tip = ball(0.042, furD, cat, [0.06, 0.07, 0.275]);
      cat.name = 'greyCat';
      greyCat = { cat, bodyParts: greyBodyParts, head: h, chest: cat.children.find(o => o.isMesh && o.material === white && o.geometry.type === 'SphereGeometry' && o.geometry.parameters.radius === 0.07), paws: greyPaws, tailParts: [tail, tip, tailRoot], fur, white };
    }

    // ---- small toy cat tree beside the right end of the desk, with the fluffy brown cat sitting on top
    {
      const tx = 4.02, tz = -1.02; // in front of the desk's right end, stays in frame on tablet
      const tree = new THREE.Group();
      tree.name = 'catTree';
      tree.position.set(tx, 0, tz);
      root.add(tree);
      rbox(0.5, 0.05, 0.46, 0.022, mat('#C9A27E', { roughness: 0.75 }), tree, [0, 0.025, 0]);
      cyl(0.062, 0.066, 0.62, mat('#D9C2A0', { roughness: 0.95 }), tree, [0, 0.35, 0], 28); // sisal post
      for (let i = 0; i < 7; i++) {
        const ring = mesh(new THREE.TorusGeometry(0.066, 0.006, 6, 28), mat('#C4A983', { roughness: 0.95 }), tree);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.1 + i * 0.085;
        ring.castShadow = false;
      }
      // top platform with a soft cushion
      const topY = 0.68;
      cyl(0.25, 0.25, 0.045, mat('#C9A27E', { roughness: 0.75 }), tree, [0, topY, 0], 40);
      const cush = cyl(0.22, 0.23, 0.035, mat('#E4D2BA', { roughness: 0.95 }), tree, [0, topY + 0.038, 0], 40);

      const cat = new THREE.Group();
      const seatY = topY + 0.055;
      cat.position.set(tx, seatY, tz + 0.01);
      cat.rotation.y = -0.35; // faces toward the camera, slightly left
      root.add(cat);
      const fur = mat('#8A5632', { roughness: 0.9 });
      const furD = mat('#4E2E1B', { roughness: 0.9 });
      const fluff = mat('#9A6440', { roughness: 0.95 });
      // sitting cat, same toy style as the ginger and grey cats: slim upright pear body, separate round head
      // haunches: two tucked lobes at the back/sides of the base
      for (const sd of [-1, 1]) {
        ball(0.088, fur, cat, [sd * 0.088, 0.085, -0.045], [1.0, 0.95, 1.12]);
      }
      ball(0.1, fur, cat, [0, 0.075, -0.075], [1.25, 0.8, 0.9]);            // rump between the haunches
      // pear body: narrow chest on top, a little wider toward the hips
      ball(0.125, fur, cat, [0, 0.15, -0.01], [0.92, 1.3, 0.86]);
      ball(0.09, fur, cat, [0, 0.25, 0.005], [0.9, 0.95, 0.82]);
      // slightly fluffier chest ruff (medium-long fur only here, on the cheeks and tail)
      ball(0.062, fluff, cat, [0, 0.225, 0.062], [1.0, 1.15, 0.55]);
      ball(0.04, fluff, cat, [-0.03, 0.19, 0.075], [1.0, 0.9, 0.5]).castShadow = false;
      ball(0.04, fluff, cat, [0.03, 0.19, 0.075], [1.0, 0.9, 0.5]).castShadow = false;
      // dark brown stripes across the back and sides
      for (const [y, rx, rz] of [[0.1, 0.118, 0.108], [0.17, 0.116, 0.106], [0.235, 0.1, 0.092]]) {
        const st = mesh(new THREE.TorusGeometry(1, 0.0095, 8, 40, Math.PI * 0.62), furD, cat);
        st.position.set(0, y, -0.012);
        st.rotation.x = Math.PI / 2;
        st.rotation.z = Math.PI * 0.69;
        st.scale.set(rx, rz, 1);
        st.castShadow = false;
      }
      // haunch stripes
      for (const sd of [-1, 1]) {
        const st = mesh(new THREE.TorusGeometry(0.088, 0.008, 8, 32, Math.PI * 0.6), furD, cat);
        st.position.set(sd * 0.088, 0.085, -0.045);
        st.rotation.y = sd * Math.PI / 2;
        st.rotation.z = Math.PI * 0.25;
        st.scale.set(1.12, 0.95, 1);
        st.castShadow = false;
      }
      // front legs straight down to neat paws
      for (const sd of [-1, 1]) {
        limb([sd * 0.042, 0.2, 0.07], [sd * 0.046, 0.035, 0.098], 0.027, fur, cat);
        ball(0.034, fur, cat, [sd * 0.046, 0.026, 0.112], [1.0, 0.62, 1.25]);
        const toe = rbox(0.004, 0.012, 0.004, 0.0015, furD, cat, [sd * 0.046, 0.03, 0.15], 1);
        toe.castShadow = false;
      }
      // short neck
      limb([0, 0.28, 0.0], [0, 0.35, 0.012], 0.052, fur, cat);
      // separate round head
      const h = new THREE.Group();
      h.position.set(0, 0.405, 0.02);
      cat.add(h);
      ball(0.112, fur, h, [0, 0, 0], [1.06, 0.94, 0.98]);
      for (const sd of [-1, 1]) {
        ball(0.042, fluff, h, [sd * 0.092, -0.042, -0.005], [0.8, 0.72, 0.8]); // soft cheek fluff
        const ear = mesh(new THREE.ConeGeometry(0.044, 0.092, 20), fur, h);
        ear.position.set(sd * 0.064, 0.108, -0.012);
        ear.rotation.z = -sd * 0.28;
        const inner = mesh(new THREE.ConeGeometry(0.024, 0.056, 16), mat(C.pink), h);
        inner.position.set(sd * 0.064, 0.105, 0.003);
        inner.rotation.z = -sd * 0.28;
      }
      for (const sd of [-1, 0, 1]) {
        const st = rbox(0.012, 0.05, 0.012, 0.005, furD, h, [sd * 0.027, 0.074, 0.078], 2);
        st.rotation.x = -0.55;
        st.castShadow = false;
      }
      // cheek stripes
      for (const sd of [-1, 1]) {
        const st = rbox(0.034, 0.009, 0.01, 0.004, furD, h, [sd * 0.088, 0.0, 0.062], 1);
        st.rotation.z = sd * 0.25;
        st.castShadow = false;
      }
      // open eyes looking at the camera
      for (const sd of [-1, 1]) {
        const e = ball(0.024, mat('#C9A24A', { roughness: 0.3 }), h, [sd * 0.045, 0.012, 0.1], [1, 1.1, 0.5]);
        e.castShadow = false;
        const p = ball(0.012, mat(C.eye, { roughness: 0.3 }), h, [sd * 0.045, 0.012, 0.111], [0.8, 1.2, 0.5]);
        p.castShadow = false;
        const gl = ball(0.0045, mat('#FFFFFF', { roughness: 0.2 }), h, [sd * 0.045 + 0.006, 0.019, 0.117]);
        gl.castShadow = false;
      }
      // small muzzle
      ball(0.036, mat('#A56E44', { roughness: 0.9 }), h, [0, -0.036, 0.092], [1.3, 0.72, 0.62]).castShadow = false;
      ball(0.012, mat(C.pink), h, [0, -0.026, 0.118], [1.25, 0.85, 0.7]).castShadow = false;
      // fluffy tail curled from the back, around the side and in front of the paws
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, 0.06, -0.15),
        new THREE.Vector3(0.13, 0.045, -0.12),
        new THREE.Vector3(0.18, 0.04, 0.0),
        new THREE.Vector3(0.13, 0.038, 0.12),
        new THREE.Vector3(0.02, 0.036, 0.165),
        new THREE.Vector3(-0.08, 0.036, 0.15),
      ]);
      mesh(new THREE.TubeGeometry(tailCurve, 48, 0.03, 14, false), fur, cat);
      ball(0.03, fur, cat, [0.0, 0.06, -0.15]);
      const tailTip = ball(0.032, furD, cat, [-0.085, 0.036, 0.148]);
      // darker rings on the tail
      for (const [x, z, ry] of [[0.165, -0.05, 0.3], [0.15, 0.07, 1.0]]) {
        const ring = mesh(new THREE.TorusGeometry(0.03, 0.007, 8, 20), furD, cat);
        ring.position.set(x, 0.041, z);
        ring.rotation.y = ry;
        ring.castShadow = false;
      }
      cat.name = 'brownCat';
      const brownBody = new THREE.Group();
      brownBody.name = 'brownBody';
      for (const part of [...cat.children]) if (part !== h) brownBody.add(part);
      cat.add(brownBody);
      brownCat = { cat, body: brownBody, head: h };
    }

    // ---- tall monstera-like floor plant in the right corner
    {
      const fp = new THREE.Group();
      fp.name = 'monsteraPlant';
      fp.position.set(4.85, 0, -2.33);
      root.add(fp);
      const potPts = [[0, 0], [0.17, 0], [0.2, 0.03], [0.22, 0.34], [0.235, 0.37], [0.21, 0.37], [0.2, 0.33], [0, 0.32]].map(([x, y]) => new THREE.Vector2(x, y));
      mesh(new THREE.LatheGeometry(potPts, 40), mat('#E3D3BE', { roughness: 0.75, side: THREE.DoubleSide }), fp);
      cyl(0.2, 0.2, 0.02, mat('#5A3E2B', { roughness: 0.9 }), fp, [0, 0.33, 0], 32).castShadow = false;
      // Fan upward and to the right so every stem and leaf stays beside the desk.
      // leaf-base offset x, height above soil, offset z, leaf size, dark?
      const defs = [
        [-0.29, 0.72, -0.08, 0.27, 1],
        [-0.22, 1.02,  0.02, 0.29, 0],
        [-0.10, 1.24, -0.06, 0.33, 0],
        [ 0.08, 1.20, -0.10, 0.34, 1],
        [ 0.20, 1.04, -0.03, 0.31, 0],
        [ 0.29, 0.74,  0.04, 0.29, 1],
        [ 0.23, 0.39,  0.13, 0.28, 0],
        [ 0.10, 0.72,  0.16, 0.30, 1],
        [-0.30, 0.42,  0.08, 0.26, 0],
      ];
      for (const [x, y, z, size, dark] of defs) {
        const sl = Math.hypot(x, y, z);
        const yaw = Math.atan2(x, z);
        const lean = Math.acos(y / sl);
        const g = new THREE.Group();
        g.position.y = 0.33;
        g.rotation.y = yaw;
        fp.add(g);
        const t = new THREE.Group();
        t.name = 'plantStem';
        t.rotation.x = lean; // lean outward
        g.add(t);
        limb([0, 0, 0], [0, sl, 0], 0.013, mat(C.leafDark, { roughness: 0.6 }), t);
        const lg = new THREE.Group(); // face the blades toward the camera
        lg.position.y = sl;
        // cancel the stem rotation so the leaf can be aimed independently
        const stemQ = g.quaternion.clone().multiply(t.quaternion);
        lg.quaternion.copy(stemQ).invert().multiply(
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0, -Math.atan2(x, y) * 0.85))
        );
        t.add(lg);
        ball(1, mat(dark ? '#4F6E38' : '#62843F', { roughness: 0.55 }), lg, [0, size * 0.5, 0], [size * 0.5, size * 0.62, 0.03]);
        const vein = rbox(0.012, size * 0.9, 0.008, 0.003, mat('#4A6634', { roughness: 0.6 }), lg, [0, size * 0.5, 0.028], 2);
        vein.castShadow = false;
        for (const sd of [-1, 1]) for (const yy of [0.32, 0.55, 0.76]) {
          const slit = rbox(size * 0.2, 0.014, 0.01, 0.004, mat('#3F5A2C', { roughness: 0.6 }), lg, [sd * size * 0.36, size * yy, 0.026], 2);
          slit.rotation.z = sd * 0.45;
          slit.castShadow = false;
        }
      }
    }
  }

  // ---------------------------------------------------------------- chair + avatar (seen from behind, facing the monitors)
  const AX = DX;
  const AZ = -0.78; // seat centre
  const FWD = 0.28; // avatar sits forward on the seat so her back never sinks into the backrest, even at full lean-back
  {
    const chair = new THREE.Group();
    chair.name = 'chair';
    chair.position.set(AX, 0, AZ);
    root.add(chair);
    // base
    rbox(0.5, 0.04, 0.5, 0.02, mat(C.metal, { roughness: 0.5 }), chair, [0, 0.02, 0]);
    cyl(0.035, 0.035, 0.36, mat(C.metal, { roughness: 0.4, metalness: 0.4 }), chair, [0, 0.21, 0], 20);
    // seat
    rbox(0.56, 0.1, 0.52, 0.045, mat(C.chair, { roughness: 0.7 }), chair, [0, 0.43, 0]);
    // backrest (between camera and her back)
    const back = rbox(0.5, 0.42, 0.1, 0.045, mat(C.chair, { roughness: 0.7 }), chair, [0, 0.72, 0.27]);
    back.rotation.x = -0.06;
    rbox(0.38, 0.3, 0.03, 0.015, mat('#C89A74', { roughness: 0.7 }), chair, [0, 0.72, 0.325]);
    cyl(0.03, 0.03, 0.16, mat(C.metal), chair, [0, 0.52, 0.25], 16);
    // armrests
    for (const s of [-1, 1]) {
      rbox(0.06, 0.035, 0.34, 0.015, mat(C.chairDark, { roughness: 0.6 }), chair, [s * 0.32, 0.66, 0.02]);
      cyl(0.018, 0.018, 0.2, mat(C.metal), chair, [s * 0.32, 0.56, 0.06], 12);
    }
  }

  const avatar = new THREE.Group(); // everything that leans back
  avatar.name = 'avatar';
  avatar.position.set(AX, 0, AZ - FWD);
  root.add(avatar);
  const hands = [];
  let headG;
  let hijabParts;
  {
    const skin = mat(C.skin, { roughness: 0.58 });
    const hijab = mat(C.hijab, { roughness: 0.8 });
    const blazer = mat(C.blazer, { roughness: 0.7 });
    const trousers = mat(C.trousers, { roughness: 0.75 });
    const shoe = mat(C.shoe, { roughness: 0.55 });
    // local coords: avatar faces -z (monitors), camera is at +z
    for (const s of [-1, 1]) {
      limb([s * 0.12, 0.52, 0.02], [s * 0.13, 0.5, -0.42], 0.095, trousers, avatar); // thigh
      limb([s * 0.13, 0.48, -0.44], [s * 0.13, 0.1, -0.4], 0.075, trousers, avatar); // shin
      ball(0.08, shoe, avatar, [s * 0.13, 0.06, -0.5], [1, 0.6, 1.6]);
    }
    rbox(0.44, 0.18, 0.32, 0.08, trousers, avatar, [0, 0.53, 0.0], 6);
    // torso
    const torso = new THREE.Group();
    torso.position.set(0, 0.5, 0.02);
    avatar.add(torso);
    rbox(0.52, 0.66, 0.32, 0.14, blazer, torso, [0, 0.36, 0], 8);
    // back seam hint
    rbox(0.012, 0.5, 0.01, 0.004, mat(C.lapel), torso, [0, 0.32, 0.162], 2);
    // neck wrap (back of hijab going into the blazer)
    const neckPts = [[0, 0], [0.13, 0], [0.12, 0.08], [0.12, 0.18], [0.13, 0.22], [0, 0.22]].map(([x, y]) => new THREE.Vector2(x, y));
    mesh(new THREE.LatheGeometry(neckPts, 40), hijab, torso).position.set(0, 0.6, -0.01);
    // head
    headG = new THREE.Group();
    headG.position.set(0, 1.0, -0.01);
    torso.add(headG);
    ball(0.33, hijab, headG, [0, 0.0, 0.0], [1, 1.05, 1]);
    // subtle darker fold at the back of the hijab
    ball(0.3, mat(C.hijabDark, { roughness: 0.82 }), headG, [0, -0.1, 0.1], [0.9, 0.7, 0.85]);
    ball(0.305, hijab, headG, [0, -0.02, 0.06], [0.98, 0.98, 0.95]);
    hijabParts = createHijab({ headG, avatar, torso });
  }

  // arms: from shoulders forward to the keyboard; separate groups so they can bob
  const armGroups = [];
  const armRigs = [];
  {
    const blazer = mat(C.blazer, { roughness: 0.7 });
    const skin = mat(C.skin, { roughness: 0.58 });
    for (const s of [-1, 1]) {
      const g = new THREE.Group();
      avatar.add(g);
      armGroups.push(g);
      const shoulder = [s * 0.28, 1.08, 0.0];
      const elbow = [s * 0.42, 0.82, -0.2];
      const wrist = [s < 0 ? s * 0.33 : s * 0.42, 0.85, -0.76];
      const upper = limb(shoulder, elbow, 0.075, blazer, g);
      const fore = limb(elbow, wrist, 0.062, blazer, g);
      const hg = new THREE.Group();
      hg.position.set(s < 0 ? s * 0.31 : s * 0.40, 0.855, -0.82);
      g.add(hg);
      ball(0.075, skin, hg, [0, 0, 0], [1.0, 0.62, 1.2]);
      hands.push(hg);
      armRigs.push(rigArm({ group: g, upper, fore, hand: hg, shoulder, elbow, side: s, jointMaterial: blazer }));
    }
  }

  // ---------------------------------------------------------------- dust motes
  const DN = 90;
  const dustGeo = new THREE.BufferGeometry();
  const dustP = new Float32Array(DN * 3);
  for (let j = 0; j < DN; j++) {
    dustP[j * 3] = -4 + Math.random() * 10;
    dustP[j * 3 + 1] = Math.random() * 4;
    dustP[j * 3 + 2] = -2.4 + Math.random() * 3.5;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustP, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: '#FFF1D6', size: 0.025, transparent: true, opacity: 0.7, depthWrite: false }));
  root.add(dust);

  // ---------------------------------------------------------------- camera
  const camP = new THREE.Vector3();
  const camT = new THREE.Vector3();
  function layout() {
    const w = canvas.clientWidth || canvas.parentElement.clientWidth;
    const h = canvas.clientHeight || canvas.parentElement.clientHeight;
    renderer.setSize(w, h, false);
    const asp = w / h;
    camera.clearViewOffset();
    camera.aspect = asp;
    camera.fov = 32;
    // near front-on, slightly from the right and above
    camP.set(1.3, 5.6, 7.4);
    camT.set(0.6, 1.1, -1.6);
    if (asp >= 1.45) {
      // desktop: straight-on at the back wall; lens shift shows the floor without tilting
      camera.fov = 19.2;
      camP.set(0.88, 6.6, 15.4);
      camT.set(0.88, 6.6, -2.6);
      if (asp < 1.6) {
        camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(9.6)) * 1.6 / asp));
        camera.setViewOffset(w, h, 0, 0.905 * h * (asp / 1.6), w, h);
      } else {
        camera.setViewOffset(w, h, 0, 0.905 * h, w, h);
      }
    } else if (asp < 0.9) {
      // portrait: desk in the lower part, under the intro
      camP.set(2.3, 2.6, 12.5);
      camT.set(2.3, 3.3, -1.6);
    } else {
      const k = 1.45 / asp;
      camP.sub(camT).multiplyScalar(k).add(camT);
      camT.x -= 0.25;
      camP.x -= 0.25;
    }
    camera.updateProjectionMatrix();
    if (bookshelf) bookshelf.visible = asp >= 0.9; // portrait/mobile: left floor is off-frame
    if (cubeSolver) cubeSolver.setPortrait(asp < 0.9);
    if (cubeDrag) cubeDrag.setPortrait(asp < 0.9);
    if (cubeDrag) cubeDrag.onResize();
    if (letters) letters.setLayout(asp);
    if (wallText) wallText.setLayout(asp);
    if (pill) {
      placeNeutralCamera();
      pill.setLayout(asp);
    }
  }
  function placeNeutralCamera() {
    camera.position.copy(camP);
    camera.lookAt(camT);
    camera.updateMatrixWorld(true);
  }
  layout();
  window.addEventListener('resize', layout, { signal });

  // ---------------------------------------------------------------- pointer
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', (e) => {
    ptr.tx = (e.clientX / window.innerWidth) * 2 - 1;
    ptr.ty = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true, signal });

  const plants = setupPlants({ scene, camera, renderer });
  const catReactions = createCatReactions({ scene, camera, canvas, reduceMotion, ginger: gingerCat, grey: greyCat, brown: brownCat, signal });
  cubeDrag = setupCube({ scene, camera, canvas, root, bookshelf, reduceMotion, signal });
  cubeSolver = createCubeSolver({ scene, camera, avatar, headG, arms: armRigs, layers: cubeLayers, cubeDrag, reduceMotion, signal, deskTop: DESK_TOP });
  layout();

  // ---------------------------------------------------------------- animation
  let time = 0;
  // The avatar's own clock holds still while she solves the cube.
  let avatarTime = 0;
  let cycleShift = 0;
  let sitUp = 0;      // 0..1, eases her out of a lean-back
  let typeK = 1;      // typing motion amount, eased around a solve
  let typingActive = false;
  const tmp = new THREE.Vector3();
  function setTyping(next) {
    if (next === typingActive) return;
    typingActive = next;
    window.dispatchEvent(new CustomEvent('toy:typing', { detail: { active: next } }));
  }
  function update(dt) {
    if (disposed) return;
    const reduce = reduceMotion.matches;
    if (!reduce) time += dt;
    const t = time;
    // typing cycle: every 6.5 s, a ~1.6 s pause where she leans back and glances at the big (code) monitor
    const CYC = 6.5;
    const solving = cubeSolver.busy();
    if (!solving && sitUp > 0) {
      // Resume typing from an upright point in the cycle.
      const held = (avatarTime + cycleShift) % CYC;
      cycleShift += CYC - held;
      sitUp = 0;
    }
    if (!reduce && !solving) avatarTime += dt;
    const at = avatarTime;
    const cyc = (at + cycleShift) % CYC;
    const easeK = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
    // pause window 4.6 .. 6.3, with 0.6 s eased ramps in and out
    const leanK = cyc < 4.6 ? 0 : cyc < 5.2 ? easeK((cyc - 4.6) / 0.6) : cyc < 5.7 ? 1 : cyc < 6.3 ? 1 - easeK((cyc - 5.7) / 0.6) : 0;
    if (solving) {
      sitUp = leanK > 0 ? Math.min(1, sitUp + dt / 0.6) : 1;
      typeK = Math.max(0, typeK - dt / 0.2);
    } else {
      typeK = Math.min(1, typeK + dt / 0.4);
    }
    const pauseK = sitUp > 0 ? leanK * (1 - easeK(sitUp)) : leanK;
    const resting = pauseK >= 0.5 || solving;
    live.update(reduce ? 0 : dt, t, resting);
    if (!reduce) {
      ptr.x += (ptr.tx - ptr.x) * (1 - Math.exp(-dt * 3));
      ptr.y += (ptr.ty - ptr.y) * (1 - Math.exp(-dt * 3));
    } else { ptr.x = ptr.y = 0; }
    const viewAsp = (canvas.clientWidth || 1) / (canvas.clientHeight || 1);
    if (viewAsp >= 1.45) {
      // desktop: keep the wall square; lookAt after a shifted position would slant it
      camera.position.copy(camP);
      camera.lookAt(camT);
    } else {
      // gentle wall parallax
      tmp.copy(camT).sub(camP);
      const right = new THREE.Vector3(-tmp.z, 0, tmp.x).normalize();
      camera.position.copy(camP).addScaledVector(right, -ptr.x * 0.12);
      camera.position.y += -ptr.y * 0.07;
      camera.lookAt(camT);
    }

    if (!reduce) {
      const active = live.typing() && !resting;
      setTyping(active);
      const RATE = 22; // rad/s -> ~3.5 presses per second per hand, slow and relaxed
      const moving = active || (solving && typeK > 0 && live.typing() && leanK < 0.5);
      const amp = easeK(typeK);
      armGroups.forEach((g, i) => {
        const ph = i * Math.PI; // alternating hands
        // smooth 0..1..0 curve (smoothstep of a raised sine), no sharp strike
        const sn = 0.5 + 0.5 * Math.sin(at * RATE + ph);
        const press = moving ? sn * sn * (3 - 2 * sn) * amp : 0;
        g.position.y = press * 0.04 - pauseK * 0.10; // ~60% of the old bob
        g.position.z = -pauseK * 0.15 - press * 0.008;
        g.rotation.x = 0;
        hands[i].rotation.x = press * 0.22;
      });
      avatar.rotation.x = pauseK * 0.14; // lean back
      avatar.position.z = AZ - FWD + pauseK * 0.07;
      // slight rhythmic shoulder/head sway while typing
      const sway = moving ? Math.sin(at * RATE * 0.5) * amp : 0;
      avatar.rotation.z = sway * 0.011;
      avatar.position.y = moving ? (0.5 + 0.5 * Math.sin(at * RATE * 0.5)) * 0.005 * amp : 0;
      headG.rotation.y = Math.sin(at * 0.4) * 0.03 + sway * 0.03 - pauseK * 0.12; // glance toward the big (code) monitor straight ahead
      headG.rotation.x = Math.sin(at * 1.3) * 0.015 + (moving ? (0.5 + 0.5 * sway) * 0.018 * amp : 0) - pauseK * 0.08;
      headG.rotation.z = pauseK * 0.05 + sway * 0.015;
      cubeSolver.applyLook(false);
      // key flashes
      const fi = active ? Math.floor(at * 9) % keys.length : -1;
      keys.forEach((m, j) => {
        const on = active && (j === fi || j === (fi * 7 + 3) % keys.length);
        m.material.color.set(on ? '#D9A85C' : C.key);
        m.position.y = on ? 0.03 : 0.034;
      });
      // cat is static (no breathing, no tail flick)
      // steam: slow, gentle rise (half the old speed)
      steam.forEach((m) => {
        const u = (t * 0.2 + m.userData.ph) % 1;
        m.position.set(mugPos[0] + Math.sin(u * 9 + m.userData.ph * 6) * 0.045, mugPos[1] + 0.17 + u * 0.42, mugPos[2] + 0.02);
        m.material.opacity = 0.6 * Math.sin(u * Math.PI);
        m.scale.setScalar(1.1 + u * 1.9);
      });
      // dust
      for (let j = 0; j < DN; j++) {
        dustP[j * 3 + 1] += dt * 0.03;
        dustP[j * 3] += Math.sin(t * 0.3 + j) * dt * 0.03;
        if (dustP[j * 3 + 1] > 4) dustP[j * 3 + 1] = 0;
      }
      dustGeo.attributes.position.needsUpdate = true;
      // lamp flicker
      const fl = Math.sin(t * 3.1) * 0.05 + Math.sin(t * 7.3) * 0.02;
      lampLight.intensity = 1.6 + fl;
      lampMats[1].emissiveIntensity = 1.8 + fl * 2;
    }
    if (reduce) setTyping(false);
    if (reduce && solving) {
      headG.rotation.set(0, 0, 0);
      cubeSolver.applyLook(true);
    }
    if (letters) letters.step(dt, t, reduce);
    if (wallText) wallText.step(Math.min(dt, 0.05));
    if (pill) pill.step(dt, t, reduce);
    catReactions.step(dt, reduce);
    plants.update(dt);
    cubeDrag.update(dt);
    cubeSolver.update(dt, solving && sitUp >= 1 && typeK <= 0);
    renderer.render(scene, camera);
    if (letters) placeIntroPieces(); else lockIntro();
    if (wallText) wallText.placeOverlays();
  }

  // ---------------------------------------------------------------- 3D floating intro letters (30 Dec)
  // Only "Hi, I'm Fatin" is extruded 3D and floats in front of the left wall.
  // All other intro text is flat HTML, locked to fixed positions on the wall plane below.
  const pieces = {
    top: document.getElementById('introTop'),
    mid: document.getElementById('introMid'),
    tag: document.getElementById('introTag'),
    bottom: document.getElementById('introBottom'),
  };

  const lettersReady = createLetters({ scene, camera, canvas, reduceMotion, signal }).then((L) => {
    if (disposed) { L.dispose(); return; }
    letters = L;
    const w = canvas.clientWidth || canvas.parentElement.clientWidth;
    const h = canvas.clientHeight || canvas.parentElement.clientHeight;
    letters.setLayout(w / h);
    document.body.classList.add('letters-ready');
  }).catch((e) => {
    if (disposed || e?.name === 'AbortError') return;
    console.error('3D intro letters failed, showing the flat intro instead', e);
    document.body.classList.add('letters-fallback');
  }).finally(() => { if (!disposed) loader?.fontPart('letters'); });

  // ---------------------------------------------------------------- floating 3D availability pill
  const pillReady = createPill({ scene, camera, canvas, reduceMotion, signal }).then((P) => {
    if (disposed) { P.dispose(); return; }
    pill = P;
    camera.updateMatrixWorld();
    placeNeutralCamera(); 
    pill.setLayout((canvas.clientWidth || 1) / (canvas.clientHeight || 1));
    pill.step(0, time, reduceMotion.matches);
    document.body.classList.add('pill3d');
  }).catch((e) => {
    if (disposed || e?.name === 'AbortError') return;
    console.error('3D availability pill failed, showing the flat pill instead', e);
  }).finally(() => { if (!disposed) loader?.fontPart('pill'); });

  // ---------------------------------------------------------------- raised wall lettering + 3D buttons (later 30 Dec pass)
  const wallTextReady = createWallText({ scene, camera, canvas, reduceMotion, signal }).then((W) => {
    if (disposed) { W.dispose(); return; }
    wallText = W;
    const w = canvas.clientWidth || canvas.parentElement.clientWidth;
    const h = canvas.clientHeight || canvas.parentElement.clientHeight;
    wallText.setLayout(w / h);
    // the real links become invisible, focusable overlays placed over the 3D buttons
    for (const b of wallText.buttons) if (b.anchor) { b.anchor.classList.add('wall-hit'); document.body.appendChild(b.anchor); }
    document.body.classList.add("wall3d");
  }).catch((e) => {
    if (disposed || e?.name === 'AbortError') return;
    console.error('3D wall lettering failed, showing the flat intro text instead', e);
  }).finally(() => { if (!disposed) loader?.fontPart('walltext'); });

  // ---------------------------------------------------------------- intro locked to the wall
  // The HTML intro (#introHost) is mapped onto a rectangle on the wall plane with a CSS
  // homography (matrix3d), recomputed every frame after the camera moved, so it stays
  // glued to the wall during the pointer parallax, exactly like the "pixel by pixel" sign.
  const introEl = document.getElementById('introHost');
  const introCanvasRect = () => canvas.getBoundingClientRect();
  function solve8(A, b) {
    const n = 8;
    for (let col = 0; col < n; col++) {
      let piv = col;
      for (let r = col + 1; r < n; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
      [A[col], A[piv]] = [A[piv], A[col]];
      [b[col], b[piv]] = [b[piv], b[col]];
      const d = A[col][col];
      if (Math.abs(d) < 1e-12) return null;
      for (let r = 0; r < n; r++) {
        if (r === col) continue;
        const f = A[r][col] / d;
        for (let c = col; c < n; c++) A[r][c] -= f * A[col][c];
        b[r] -= f * b[col];
      }
    }
    return b.map((v, i) => v / A[i][i]);
  }
  // homography mapping src quad -> dst quad, each [tl, tr, br, bl]
  function homography(src, dst) {
    const A = [], b = [];
    for (let i = 0; i < 4; i++) {
      const [x, y] = src[i], [u, v] = dst[i];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    return solve8(A, b);
  }
  const pv = new THREE.Vector3();
  function projectWall(x, y, cr) {
    pv.set(x, y, WALL_Z).project(camera);
    return [(pv.x + 1) / 2 * cr.width + cr.left, (1 - pv.y) / 2 * cr.height + cr.top];
  }
  // Map an HTML element's own box onto a rectangle of the wall, keeping perspective.
  const BAND_Z = WALL_Z + 0.005;       // face of the lower tan band
  const WALL_SPLIT_Y = 1.25;           // top edge of the lower tan band
  function lockToWall(el, x0, y1, ww, z = WALL_Z) {
    if (!el) return;
    const cr = canvas.getBoundingClientRect();
    const hr = el.parentElement.getBoundingClientRect();
    const W = el.offsetWidth, H = el.offsetHeight;
    if (!W || !H) return;
    const wh = ww * H / W;
    const x1 = x0 + ww, y0 = y1 - wh;
    const dst = [[x0, y1], [x1, y1], [x1, y0], [x0, y0]].map(([x, y]) => {
      pv.set(x, y, z).project(camera);
      return [(pv.x + 1) / 2 * cr.width + cr.left - hr.left, (1 - pv.y) / 2 * cr.height + cr.top - hr.top];
    });
    const h = homography([[0, 0], [W, 0], [W, H], [0, H]], dst);
    if (!h) return;
    const [a, b, c, d, e, f, g, i] = h;
    el.style.transform = 'matrix3d(' + [a, d, 0, g, b, e, 0, i, 0, 0, 1, 0, c, f, 0, 1].map((v) => +v.toFixed(8)).join(',') + ')';
    el.classList.add('placed');
  }

  // Fractional offset of the tagline's baseline from the top of its piece, unaffected by the transform.
  let baselineCache = null;
  const invalidateBaseline = () => { baselineCache = null; };
  document.fonts.addEventListener('loadingdone', invalidateBaseline, { signal });
  window.addEventListener('resize', invalidateBaseline, { signal });
  function tagBaseline(el) {
    const p = el.querySelector('.tagline');
    const key = getComputedStyle(p).fontSize + '|' + p.offsetHeight;
    if (baselineCache && baselineCache.key === key) return baselineCache.y;
    const mark = el.querySelector('.baseline-mark');
    const saved = el.style.transform;
    el.style.transform = 'none';
    const y = mark.getBoundingClientRect().bottom - el.getBoundingClientRect().top;
    el.style.transform = saved;
    baselineCache = { key, y };
    return y;
  }

  function placeIntroPieces() {
    const asp = canvas.clientWidth / (canvas.clientHeight || 1);
    document.body.classList.toggle('intro-portrait', asp < 0.9);
    document.body.classList.toggle('intro-tablet', asp >= 0.9 && asp < 1.45);
    if (asp < 0.9) {
      // portrait: stacked, centred column at the top of the wall (the separator is behind the desk here)
      const ppu = 96, cx = 2.3;
      const put = (el, top) => {
        if (!el) return top;
        const ww = el.offsetWidth / ppu;
        lockToWall(el, cx - ww / 2, top, ww, BAND_Z);
        return top - el.offsetHeight / ppu;
      };
      put(pieces.top, 6.88);
      let y = put(pieces.mid, 5.40);
      y = put(pieces.tag, y - 0.12);
      put(pieces.bottom, y - 0.28);
      return;
    }
    const tablet = asp < 1.45;
    const ppu = 150;
    const x = tablet ? -3.20 : -3.62;
    const put = (el, top) => { if (el) lockToWall(el, x, top, el.offsetWidth / ppu, BAND_Z); };
    put(pieces.top, tablet ? 3.07 : 3.04);
    put(pieces.mid, tablet ? 1.80 : 1.79);
    if (pieces.tag) put(pieces.tag, WALL_SPLIT_Y + tagBaseline(pieces.tag) / ppu);
    put(pieces.bottom, 1.075);
  }

  function lockIntro() {
    if (!introEl) return;
    const cr = introCanvasRect();
    const hr = introEl.parentElement.getBoundingClientRect();
    const W = introEl.offsetWidth, H = introEl.offsetHeight;
    if (!W || !H) return;
    const aspect = cr.width / cr.height;
    // wall rectangle: [cx, cy, width] in world units; height follows the intro's aspect
    let cx, cy, ww;
    if (aspect < 0.9) { cx = 2.3; ww = 3.75; cy = 5.05; }          // portrait: top of the wall
    else if (aspect < 1.45) { cx = -1.75; ww = 2.75; cy = 2.12; }  // tablet
    else { cx = -1.95; ww = 3.35; cy = 1.62; }                     // desktop: left half
    const wh = ww * H / W;
    const x0 = cx - ww / 2, x1 = cx + ww / 2, y1 = cy + wh / 2, y0 = cy - wh / 2;
    const dst = [projectWall(x0, y1, cr), projectWall(x1, y1, cr), projectWall(x1, y0, cr), projectWall(x0, y0, cr)]
      .map(([x, y]) => [x - hr.left, y - hr.top]);
    const src = [[0, 0], [W, 0], [W, H], [0, H]];
    const h = homography(src, dst);
    if (!h) return;
    const [a, b, c, d, e, f, g, i] = h;
    introEl.style.transform = 'matrix3d(' + [a, d, 0, g, b, e, 0, i, 0, 0, 1, 0, c, f, 0, 1].map((v) => +v.toFixed(6)).join(',') + ')';
    introEl.classList.add('wall-locked');
  }

  let last = performance.now();
  const manual = false;
  let firstFrame = true;
  function loop(now) {
    if (manual || disposed) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    try {
      update(dt);
    } catch (e) {
      if (loader && firstFrame) {
        console.error(e);
        loader.fail();
        return;
      }
      throw e;
    }
    if (firstFrame) {
      firstFrame = false;
      firstFrameRaf = requestAnimationFrame(() => {
        if (!disposed) loader?.firstFrame();
      });
    }
    raf = requestAnimationFrame(loop);
  }

  document.body.classList.add('gl-ready');

  if (!loader) {
    raf = requestAnimationFrame(loop);
  } else {
    loader.set('scene', 1);
    (async () => {
      await loader.gate(650);
      if (disposed) return;
      await Promise.all([lettersReady, pillReady, wallTextReady, loader.webFonts]);
      if (disposed) return;
      await loader.gate();
      if (disposed) return;
      await renderer.compileAsync(scene, camera);
      if (disposed) return;
      loader.set('shaders', 1);
      await loader.gate();
      if (disposed) return;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    })().catch((e) => {
      if (disposed) return;
      console.error(e);
      loader.fail();
    });
  }

  function disposeMaterial(material, seenMat, seenTex) {
    if (!material || seenMat.has(material)) return;
    seenMat.add(material);
    for (const value of Object.values(material)) {
      if (value && value.isTexture && !seenTex.has(value)) {
        seenTex.add(value);
        value.dispose();
      }
    }
    material.dispose();
  }

  function disposeScene() {
    hijabParts?.dispose();
    const seenMat = new Set();
    const seenGeo = new Set();
    const seenTex = new Set();
    scene.traverse((obj) => {
      if (obj.geometry && !seenGeo.has(obj.geometry)) {
        seenGeo.add(obj.geometry);
        obj.geometry.dispose();
      }
      if (obj.material) {
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        list.forEach((material) => disposeMaterial(material, seenMat, seenTex));
      }
    });
    Object.values(mats).forEach((material) => disposeMaterial(material, seenMat, seenTex));
    Object.values(screens).forEach((texture) => {
      if (texture && !seenTex.has(texture)) {
        seenTex.add(texture);
        texture.dispose();
      }
    });
  }

  const speechPoint = new THREE.Vector3();
  const speechCorner = new THREE.Vector3();
  function toScreen(point, rect) {
    speechPoint.copy(point).project(camera);
    return {
      x: (speechPoint.x * 0.5 + 0.5) * rect.width + rect.left,
      y: (-speechPoint.y * 0.5 + 0.5) * rect.height + rect.top,
      visible: speechPoint.z < 1,
    };
  }
  function projectBox(object) {
    if (!object) return null;
    object.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(object);
    if (box.isEmpty()) return null;
    const rect = canvas.getBoundingClientRect();
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const x of [box.min.x, box.max.x]) {
      for (const y of [box.min.y, box.max.y]) {
        for (const z of [box.min.z, box.max.z]) {
          const p = toScreen(speechCorner.set(x, y, z), rect);
          minX = Math.min(minX, p.x);
          minY = Math.min(minY, p.y);
          maxX = Math.max(maxX, p.x);
          maxY = Math.max(maxY, p.y);
        }
      }
    }
    return { left: minX, top: minY, right: maxX, bottom: maxY };
  }

  function destroy() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    cancelAnimationFrame(firstFrameRaf);
    ac.abort();
    setTyping(false);
    catReactions.reset();
    catReactions.dispose();
    plants.dispose();
    cubeSolver?.dispose();
    cubeDrag?.dispose();
    letters?.dispose();
    pill?.dispose();
    wallText?.dispose();
    letters = null;
    pill = null;
    wallText = null;

    for (const el of [pieces.top, pieces.mid, pieces.tag, pieces.bottom, introEl]) {
      if (!el) continue;
      el.style.transform = '';
      el.classList.remove('placed', 'wall-locked');
    }

    disposeScene();
    renderer.dispose();
    renderer.forceContextLoss?.();

    document.body.classList.remove(
      'gl-ready',
      'letters-ready',
      'pill3d',
      'wall3d',
      'intro-portrait',
      'intro-tablet',
      'no-gl',
      'letters-fallback',
    );
    canvas.style.cursor = '';
  }

  return {
    destroy,
    projectSpeechAnchor() {
      if (disposed || !headG) return null;
      headG.updateWorldMatrix(true, false);
      headG.getWorldPosition(speechCorner);
      speechCorner.y += 0.42;
      return toScreen(speechCorner, canvas.getBoundingClientRect());
    },
    cubeMoved() {
      return cubeDrag.hasMoved();
    },
    projectCatAnchor(cat) {
      if (disposed) return null;
      const heads = { waffle: 'gingerHead', cookie: 'greyHead', tiramisu: 'brownHead' };
      const head = scene.getObjectByName(heads[cat]);
      if (!head) return null;
      camera.updateMatrixWorld();
      head.updateWorldMatrix(true, true);
      const box = new THREE.Box3().setFromObject(head);
      if (box.isEmpty()) {
        head.getWorldPosition(speechCorner);
        speechCorner.y += 0.12;
      } else {
        speechCorner.set(
          (box.min.x + box.max.x) / 2,
          box.max.y + 0.035,
          (box.min.z + box.max.z) / 2,
        );
      }
      return toScreen(speechCorner, canvas.getBoundingClientRect());
    },
    projectHeadlineRect() {
      if (disposed) return null;
      const lettersGroup = scene.getObjectByName('introLetters');
      if (lettersGroup) return projectBox(lettersGroup);
      const fallback = document.querySelector('#introHost h1, .hero h1.sr-only');
      if (!fallback) return null;
      const r = fallback.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return null;
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    },
  };
}
