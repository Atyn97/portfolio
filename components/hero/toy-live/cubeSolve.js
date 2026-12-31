import * as THREE from 'three';

// The avatar solves the Rubik's cube when it is put on her desk.
// All timing runs from update(dt), driven by the scene loop.

const SIZE = 0.13;
const HALF = SIZE / 2;
const PITCH = SIZE / 3;
const REACH_T = 0.6;
const SOLVE_T = 3;
const RETURN_T = 0.6;
const DONE_T = 5;
const TURN_LIFT = 0.028; // room for the corners of a turning side layer

// [axis, layer, quarter turns]
const SCRAMBLE = [
  ['x', 1, 1], ['y', 1, -1], ['z', 1, 1], ['x', -1, -1], ['y', -1, 1],
  ['z', -1, -1], ['y', 1, 1], ['x', 1, -1], ['z', 1, -1],
];
const AXES = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const easeSoft = (u) => { u = clamp(u, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); };

// ---------------------------------------------------------------- turning layers
export function createCubeLayers(cube, pieces) {
  const pivot = new THREE.Group();
  cube.add(pivot);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  let remaining = 0;
  let turning = null;

  const layerOf = ([axis, layer]) => pieces.filter((p) => Math.round(p.position[axis] / PITCH) === layer);

  function snap(p, axis, turns) {
    q.setFromAxisAngle(AXES[axis], (turns * Math.PI) / 2);
    p.position.applyQuaternion(q);
    p.position.set(Math.round(p.position.x / PITCH) * PITCH, Math.round(p.position.y / PITCH) * PITCH, Math.round(p.position.z / PITCH) * PITCH);
    p.quaternion.premultiply(q);
    const e = m4.makeRotationFromQuaternion(p.quaternion).elements;
    for (let i = 0; i < 16; i++) e[i] = Math.round(e[i]);
    p.quaternion.setFromRotationMatrix(m4);
    p.updateMatrix();
  }

  for (const move of SCRAMBLE) for (const p of layerOf(move)) snap(p, move[0], move[2]);
  remaining = SCRAMBLE.length;

  function begin() {
    const move = SCRAMBLE[remaining - 1];
    const list = layerOf(move);
    pivot.quaternion.identity();
    for (const p of list) pivot.add(p);
    turning = { move, list };
  }
  function end() {
    const { move, list } = turning;
    for (const p of list) { cube.add(p); snap(p, move[0], -move[2]); }
    pivot.quaternion.identity();
    turning = null;
    remaining -= 1;
  }

  return {
    isSolved: () => remaining === 0,
    // u in 0..1 across the whole solve.
    // Returns the index of the turn started by this call, or -1. Skipped turns are not reported.
    progress(u) {
      const total = SCRAMBLE.length;
      const at = clamp(u, 0, 1) * total;
      const done = Math.min(total, Math.floor(at));
      while (total - remaining < done) { if (!turning) begin(); end(); }
      if (remaining === 0) return -1;
      const started = turning ? -1 : done;
      if (!turning) begin();
      const [axis, , turns] = turning.move;
      pivot.quaternion.setFromAxisAngle(AXES[axis], -turns * (Math.PI / 2) * ease(at - done));
      return started;
    },
    finish() {
      while (remaining > 0) { if (!turning) begin(); end(); }
    },
  };
}

// ---------------------------------------------------------------- jointed arm
// Re-parents the existing limb meshes under a shoulder and an elbow joint.
// With both joints at rest the meshes sit exactly where they were built.
export function rigArm({ group, upper, fore, hand, shoulder, elbow, side, jointMaterial }) {
  const S = new THREE.Vector3(...shoulder);
  const E = new THREE.Vector3(...elbow);
  const H = hand.position.clone();
  const shoulderJ = new THREE.Group();
  shoulderJ.name = side < 0 ? 'leftShoulder' : 'rightShoulder';
  shoulderJ.position.copy(S);
  const elbowJ = new THREE.Group();
  elbowJ.name = side < 0 ? 'leftElbow' : 'rightElbow';
  elbowJ.position.subVectors(E, S);
  group.add(shoulderJ);
  shoulderJ.add(elbowJ);
  shoulderJ.add(upper); upper.position.sub(S);
  elbowJ.add(fore); fore.position.sub(E);
  elbowJ.add(hand); hand.position.sub(E);

  // Fills the elbow while the arm bends; hidden in the typing pose.
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.062, 24, 16), jointMaterial);
  cap.castShadow = true;
  cap.receiveShadow = true;
  cap.visible = false;
  elbowJ.add(cap);

  const up0 = E.clone().sub(S), fore0 = H.clone().sub(E);
  const L1 = up0.length(), L2 = fore0.length();
  up0.normalize(); fore0.normalize();
  const dir0 = H.clone().sub(S).normalize();
  const pole0 = E.clone().sub(S);
  pole0.addScaledVector(dir0, -pole0.dot(dir0)).normalize();

  const dir = new THREE.Vector3(), perp = new THREE.Vector3(), pole = new THREE.Vector3();
  const tgt = new THREE.Vector3(), el = new THREE.Vector3(), a1 = new THREE.Vector3(), a2 = new THREE.Vector3();
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), qh = new THREE.Quaternion(), qt = new THREE.Quaternion();
  const UP = new THREE.Vector3(0, 1, 0);
  const yaw0 = Math.atan2(fore0.x, fore0.z);

  function solve(target, k, outE, outH) {
    tgt.lerpVectors(H, target, k);
    tgt.y += Math.sin(k * Math.PI) * 0.07;
    dir.subVectors(tgt, S);
    const d = clamp(dir.length(), Math.abs(L1 - L2) + 0.05, (L1 + L2) * 0.995);
    dir.normalize();
    const along = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, L1 * L1 - along * along));
    // Elbow points outward and a little down, staying above the desk.
    pole.set(side * 0.8, -0.6, 0.5).normalize().lerp(pole0, 1 - k).normalize();
    perp.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
    outE.copy(S).addScaledVector(dir, along).addScaledVector(perp, h);
    outH.copy(S).addScaledVector(dir, d);
  }

  const end = new THREE.Vector3();
  return {
    group, side, S, H, reach: L1 + L2,
    sample: solve,
    pose(target, k) {
      solve(target, k, el, end);
      a1.subVectors(el, S).normalize();
      a2.subVectors(end, el).normalize();
      q1.setFromUnitVectors(up0, a1);
      q2.setFromUnitVectors(fore0, a2);
      shoulderJ.quaternion.copy(q1);
      elbowJ.quaternion.copy(q1).invert().multiply(q2);
      // Keep the palm level, following only the forearm's heading.
      qh.setFromAxisAngle(UP, Math.atan2(a2.x, a2.z) - yaw0);
      // Tip the back of the hand toward the camera so it reads clearly.
      qt.setFromAxisAngle(AXES.x, 0.55 * k).multiply(qh);
      qh.copy(qt);
      hand.quaternion.copy(q2).invert().multiply(qh);
      cap.visible = true;
      cap.scale.setScalar(0.6 + 0.4 * ease(k * 3));
      group.userData.noObstacle = true;
    },
    reset() {
      shoulderJ.quaternion.identity();
      elbowJ.quaternion.identity();
      hand.quaternion.identity();
      cap.visible = false;
      group.userData.noObstacle = false;
    },
  };
}

// ---------------------------------------------------------------- interaction
export function createCubeSolver({ scene, camera, avatar, headG, arms, layers, cubeDrag, reduceMotion, signal, deskTop }) {
  const cube = scene.getObjectByName('rubiksCube');
  const home = avatar.position.clone(); // upright position
  const [left, right] = arms;
  const ray = new THREE.Raycaster();
  const v = new THREE.Vector3(), v2 = new THREE.Vector3();
  const target = new THREE.Vector3();
  const contact = new THREE.Vector3();
  const spot = new THREE.Vector3(), from = new THREE.Vector3(), pos = new THREE.Vector3();
  const sE = new THREE.Vector3(), sH = new THREE.Vector3(), sP = new THREE.Vector3();

  let phase = 'idle'; // idle | wait | prepare | slide | reach | solve | return
  let t = 0;
  let arm = right;
  let slideT = 0.5, slideLift = 0;
  let look = 0, lookYaw = 0;
  let speech = null, speechT = 0;
  let obstacles = [];
  let turnSound = false;

  const stopTurnSound = () => {
    if (!turnSound) return;
    turnSound = false;
    window.dispatchEvent(new Event('toy:cube-turn-stop'));
  };

  const say = (kind) => {
    if (speech === kind) return;
    speech = kind;
    speechT = 0;
    window.dispatchEvent(new CustomEvent('toy:cube-speech', { detail: { say: kind } }));
  };

  const busy = () => phase !== 'idle' && phase !== 'wait';

  function shown(o) { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; }

  const OBSTACLES = ['gingerCat', 'bigMonitor', 'codeMonitor', 'tabletStand', 'phoneDock', 'deskLamp', 'deskMug', 'deskPlant', 'deskMouse', 'keyboard'];
  function collect() {
    scene.updateMatrixWorld(true);
    obstacles = [];
    for (const name of OBSTACLES) {
      const o = scene.getObjectByName(name);
      if (!o || !shown(o)) continue;
      const box = new THREE.Box3();
      o.traverse((c) => { if (c.isMesh && shown(c) && c.material.visible !== false) box.expandByObject(c); });
      if (!box.isEmpty()) obstacles.push({ name, box, obj: o });
    }
  }

  function nearer(p) {
    const l = v.set(left.H.x + home.x, left.H.y, left.H.z + home.z).distanceTo(p);
    const r = v2.set(right.H.x + home.x, right.H.y, right.H.z + home.z).distanceTo(p);
    return l < r - 1e-6 ? left : right;
  }

  // Hand centre for touching the upper edge on the side facing her, nudged back
  // so the front of the cube stays open to the camera.
  function contactFor(a, p, out) {
    const yaw = cube.rotation.y;
    const ext = HALF * (Math.abs(Math.cos(yaw)) + Math.abs(Math.sin(yaw)));
    return out.set(p.x - a.side * (ext + 0.03) - home.x, p.y + HALF + 0.03, p.z - 0.01 - home.z);
  }

  function armClear(a, p) {
    const c = contactFor(a, p, new THREE.Vector3());
    if (c.distanceTo(a.S) > a.reach * 0.97) return false;
    if (c.distanceTo(a.S) < 0.4) return false;
    for (const k of [0.5, 0.75, 1]) {
      a.sample(c, k, sE, sH);
      for (let i = 0; i <= 8; i++) {
        const u = i / 8;
        if (u < 0.4) sP.lerpVectors(a.S, sE, u / 0.4); else sP.lerpVectors(sE, sH, (u - 0.4) / 0.6);
        sP.x += home.x; sP.z += home.z;
        const r = 0.06;
        if (sP.z < -1.45 && sP.y - r < deskTop - 0.03) return false;
        for (const o of obstacles) {
          if (o.name === 'keyboard' || o.name === 'deskMouse') continue;
          if (o.box.distanceToPoint(sP) < r) return false;
        }
      }
    }
    return true;
  }

  function cubeClear(p) {
    for (const o of obstacles) {
      if (o.name !== 'deskMouse') continue;
      const b = o.box, m = 0.085;
      if (p.x + m > b.min.x && p.x - m < b.max.x && p.z + m > b.min.z && p.z - m < b.max.z) return false;
    }
    return true;
  }

  function visible(p) {
    const cam = camera.getWorldPosition(new THREE.Vector3());
    const blockers = [avatar, scene.getObjectByName('chair'), ...obstacles.map((o) => o.obj)].filter(Boolean);
    const pts = [[0, 0, 0], [-0.05, 0.05, 0.05], [0.05, 0.05, 0.05], [-0.05, -0.04, 0.05], [0.05, -0.04, 0.05]];
    let seen = 0;
    for (const [x, y, z] of pts) {
      const w = new THREE.Vector3(p.x + x, p.y + y, p.z + z);
      const ndc = w.clone().project(camera);
      if (Math.abs(ndc.x) > 0.96 || Math.abs(ndc.y) > 0.96) return false;
      const d = w.sub(cam); const len = d.length();
      ray.set(cam, d.normalize()); ray.far = len - 0.02;
      const hit = ray.intersectObjects(blockers, true).some((h) => shown(h.object) && h.object.material.visible !== false);
      if (!hit) seen++;
    }
    ray.far = Infinity;
    return seen >= 4;
  }

  function usable(p) {
    const a = nearer(p);
    if (Math.abs(p.x - home.x) < 0.5) return false;
    return cubeClear(p) && armClear(a, p) && visible(p);
  }

  function findSpot(p) {
    collect();
    if (usable(p)) return p.clone();
    const y = deskTop + HALF;
    const cands = [];
    for (const s of [-1, 1]) {
      for (let dx = 0.56; dx <= 1.2; dx += 0.03) {
        for (let z = -1.52; z >= -2.3; z -= 0.03) {
          const c = new THREE.Vector3(home.x + s * dx, y, z);
          cands.push({ c, d: Math.hypot(c.x - p.x, c.z - p.z) });
        }
      }
    }
    cands.sort((a, b) => a.d - b.d);
    cubeDrag.refreshObstacles();
    for (const { c } of cands) if (cubeDrag.isFree(c) && usable(c)) return c;
    return null;
  }

  function startReach() {
    contactFor(arm, spot, contact);
    phase = 'reach'; t = 0;
    if (reduceMotion.matches) { phase = 'solve'; arm.pose(contact, 1); look = 1; }
  }

  function prepare() {
    from.copy(cubeDrag.restPosition());
    const found = findSpot(from);
    if (!found) { phase = 'idle'; return; }
    spot.copy(found);
    arm = nearer(spot);
    lookYaw = -arm.side * clamp(0.1 + Math.abs(spot.x - home.x) * 0.12, 0.14, 0.22);
    cubeDrag.lock(true);
    const dist = from.distanceTo(spot);
    if (dist < 1e-3) { startReach(); return; }
    if (reduceMotion.matches) { cubeDrag.place(spot); startReach(); return; }
    // Hop over anything standing in the way.
    let top = 0;
    const seg = new THREE.Ray(from.clone(), spot.clone().sub(from).normalize());
    const hitP = new THREE.Vector3();
    for (const o of obstacles) {
      const b = o.box.clone().expandByScalar(0.06);
      if (b.containsPoint(from) || seg.intersectBox(b, hitP)) {
        if (b.containsPoint(from) || hitP.distanceTo(from) < dist) top = Math.max(top, o.box.max.y - deskTop);
      }
    }
    if ((from.x - home.x) * (spot.x - home.x) < 0) top = Math.max(top, 0.2);
    slideLift = top > 0 ? Math.min(0.45, top + 0.06) : 0.01;
    slideT = clamp(0.45 + dist * 0.45, 0.5, 1.3);
    phase = 'slide'; t = 0;
  }

  function solved() {
    layers.finish();
    cubeDrag.place(spot);
    cubeDrag.lock(false);
  }

  function resetBody() {
    stopTurnSound();
    for (const a of arms) a.reset();
    look = 0;
    phase = 'idle'; t = 0;
    if (reduceMotion.matches) { headG.rotation.set(0, 0, 0); }
  }

  window.addEventListener('toy:cube-picked', () => {
    if (phase === 'wait') phase = 'idle';
    if (layers.isSolved()) { say(null); return; }
    say('invite');
  }, { signal });

  window.addEventListener('toy:cube-landed', (e) => {
    if (speech === 'invite') say(null);
    if (layers.isSolved() || busy()) return;
    phase = e.detail && e.detail.surface === 'desk' && cube.visible ? 'wait' : 'idle';
  }, { signal });

  // upright: true once she has sat up from a lean-back.
  function update(dt, upright) {
    dt = Math.max(0, dt);
    const reduce = reduceMotion.matches;
    if (speech === 'done') { speechT += dt; if (speechT >= DONE_T) say(null); }
    // A double-click sends the cube home without a landing in between.
    if (speech === 'invite' && !cubeDrag.isHeld()) say(null);

    if (phase === 'idle') return;
    if (phase === 'wait') {
      if (!cubeDrag.isSettled()) return;
      phase = 'prepare'; t = 0;
      cubeDrag.lock(true);
    }
    t += dt;
    if (phase === 'prepare') {
      if (!upright && !reduce) return;
      prepare();
      if (phase === 'idle') { cubeDrag.lock(false); return; }
    } else if (phase === 'slide') {
      const u = easeSoft(t / slideT);
      pos.lerpVectors(from, spot, u);
      pos.y += Math.sin(clamp(t / slideT, 0, 1) * Math.PI) * slideLift;
      cubeDrag.place(pos, true);
      if (t >= slideT) { cubeDrag.place(spot); startReach(); }
    } else if (phase === 'reach') {
      const k = easeSoft(t / REACH_T);
      look = k;
      if (t >= REACH_T) { phase = 'solve'; t = 0; look = 1; }
      arm.pose(toLocal(contact, 0), k);
    } else if (phase === 'solve') {
      const u = clamp(t / SOLVE_T, 0, 1);
      if (!reduce) {
        const lift = TURN_LIFT * ease(Math.min(u, 1 - u) * 12);
        pos.copy(spot); pos.y += lift;
        cubeDrag.place(pos, true);
        const index = layers.progress(u);
        if (index >= 0) {
          const total = SCRAMBLE.length;
          turnSound = true;
          window.dispatchEvent(new CustomEvent('toy:cube-turn', { detail: { index, total, duration: SOLVE_T / total } }));
        }
        const wiggle = Math.sin(u * Math.PI * 2 * SCRAMBLE.length * 0.5) * 0.006 * Math.sin(u * Math.PI);
        arm.pose(toLocal(contact, lift + wiggle), 1);
      } else {
        stopTurnSound();
      }
      if (t >= SOLVE_T) {
        turnSound = false; // let the last click ring out
        solved();
        if (reduce) { resetBody(); say('done'); return; }
        phase = 'return'; t = 0;
      }
    } else if (phase === 'return') {
      const k = 1 - easeSoft(t / RETURN_T);
      look = k;
      arm.pose(toLocal(contact, 0), k);
      if (t >= RETURN_T) { resetBody(); say('done'); }
    }
  }

  // contact is in upright avatar space; follow the small body lean.
  function toLocal(c, lift) {
    target.set(c.x + home.x, c.y + lift, c.z + home.z);
    avatar.updateMatrixWorld(true);
    return avatar.worldToLocal(target);
  }

  function applyLook(reduce) {
    if (look <= 0) return;
    headG.rotation.y += lookYaw * look;
    headG.rotation.x -= 0.07 * look;
    if (!reduce) avatar.rotation.z -= arm.side * 0.012 * look;
  }

  function setPortrait(on) {
    if (!on) return;
    if (busy()) {
      if (phase !== 'prepare' && phase !== 'return') solved();
      else cubeDrag.lock(false);
      if (phase === 'prepare') layers.finish();
      resetBody();
    }
    phase = 'idle';
    say(null);
  }

  return {
    update, applyLook, setPortrait, busy,
    dispose() { resetBody(); speech = null; },
  };
}
