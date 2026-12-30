import * as THREE from 'three';

const COOLDOWN = 0.3;
const SETTLE_EPS = 0.0008;
const WALL_Z = -2.6;
const DESK_BOX = new THREE.Box3(
  new THREE.Vector3(0.35, 0.7, -2.45),
  new THREE.Vector3(4.25, 0.82, -1.45),
);

const PLANTS = [
  { name: 'deskPlant', id: 'desk', maxAngle: 0.18, hitPad: 0.07 },
  { name: 'shelfPlant', id: 'shelf', maxAngle: 0.18, hitPad: 0.07 },
  { name: 'monsteraPlant', id: 'monstera', maxAngle: 0.12, hitPad: 0.1, clampWorld: true },
];

function shown(obj) {
  for (let p = obj; p; p = p.parent) if (!p.visible) return false;
  return true;
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

export function setupPlants({ scene, camera, renderer }) {
  const canvas = renderer.domElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const ac = new AbortController();
  const { signal } = ac;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const hitPoint = new THREE.Vector3();
  const stemWorld = new THREE.Vector3();
  const leafWorld = new THREE.Vector3();
  const away = new THREE.Vector3();
  const localAway = new THREE.Vector3();
  const invParent = new THREE.Quaternion();
  const leafBox = new THREE.Box3();

  const plants = [];
  const hitMeshes = [];

  scene.updateMatrixWorld(true);

  for (const spec of PLANTS) {
    const root = scene.getObjectByName(spec.name);
    if (!root) continue;

    const stems = [];
    const leaves = [];
    root.traverse((obj) => {
      if (obj.name !== 'plantStem') return;
      const restX = obj.rotation.x;
      const restZ = obj.rotation.z;
      const leafMeshes = [];
      obj.traverse((child) => {
        if (child.isMesh) leafMeshes.push(child);
      });
      leaves.push(...leafMeshes);
      const omega = 7.4 + stems.length * 0.55 + (stems.length % 3) * 0.35;
      stems.push({
        stem: obj,
        restX,
        restZ,
        rx: 0,
        rz: 0,
        vx: 0,
        vz: 0,
        delay: 0,
        pendingX: 0,
        pendingZ: 0,
        omega,
        damp: 2 * 0.36 * omega,
        strength: 0.82 + (stems.length % 4) * 0.07,
        leafMeshes,
        swayT: 0,
        swayDur: 0,
        swayX: 0,
        swayZ: 0,
      });
    });

    if (!stems.length) continue;

    const box = new THREE.Box3();
    for (const mesh of leaves) box.expandByObject(mesh);
    if (box.isEmpty()) box.setFromObject(root);
    box.expandByScalar(spec.hitPad);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const worldScale = new THREE.Vector3();
    root.getWorldScale(worldScale);
    size.divide(worldScale);
    root.worldToLocal(center);
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(size.x, 0.08), Math.max(size.y, 0.08), Math.max(size.z, 0.08)),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hit.name = `${spec.name}Hit`;
    hit.position.copy(center);
    hit.castShadow = false;
    hit.receiveShadow = false;
    root.add(hit);
    hitMeshes.push(hit);

    plants.push({
      ...spec,
      root,
      stems,
      leaves,
      hit,
      cooldown: 0,
      moving: false,
    });
  }

  let hovered = null;
  let setCursor = false;
  let lastX = 0;
  let lastY = 0;
  // Cursor tracking for the rustle sound only; the sway does not use it.
  const trail = { x: 0, y: 0, t: -1, speed: 0, step: 0, plant: null, soundX: 0, soundY: 0 };

  function trackCursor(e) {
    const now = e.timeStamp;
    const gap = now - trail.t;
    trail.step = trail.t < 0 ? Infinity : Math.hypot(e.clientX - trail.x, e.clientY - trail.y);
    if (trail.t < 0 || gap > 250) {
      trail.speed = 0;
      // Measure any new movement from where the cursor came to rest.
      trail.soundX = trail.x;
      trail.soundY = trail.y;
    } else if (trail.step > 0) {
      const v = (trail.step / Math.max(gap, 8)) * 1000;
      trail.speed = trail.speed ? trail.speed * 0.5 + v * 0.5 : v;
    }
    if (trail.step > 0 || trail.t < 0) trail.t = now;
    trail.x = e.clientX;
    trail.y = e.clientY;
  }

  function touchDetail(plant, e) {
    const tap = e.type === 'pointerdown';
    const fresh = tap || trail.plant !== plant;
    const travel = Math.hypot(e.clientX - trail.soundX, e.clientY - trail.soundY);
    const resting = !tap && (trail.step === 0 || (!fresh && travel <= 6));
    if (!resting) {
      trail.plant = plant;
      trail.soundX = e.clientX;
      trail.soundY = e.clientY;
    }
    return { name: plant.name, plant: plant.id, speed: tap ? null : Math.round(trail.speed), resting };
  }

  function cursor(on) {
    if (on) {
      canvas.style.cursor = 'pointer';
      setCursor = true;
    } else if (setCursor) {
      canvas.style.cursor = '';
      setCursor = false;
    }
  }

  function setNdc(e) {
    const r = canvas.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return false;
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    camera.updateMatrixWorld();
    scene.updateMatrixWorld();
    raycaster.setFromCamera(ndc, camera);
    return true;
  }

  function pick(e) {
    const target = e.target;
    if (target && target.closest && target.closest('a, button, input, select, textarea, .nav, .wall-hit')) return null;
    if (!setNdc(e)) return null;

    let best = null;
    let bestD = Infinity;
    for (const plant of plants) {
      if (!shown(plant.root)) continue;
      const hits = raycaster.intersectObjects([...plant.leaves, plant.hit], false);
      if (!hits.length) continue;
      if (hits[0].distance < bestD) {
        best = { plant, point: hits[0].point.clone() };
        bestD = hits[0].distance;
      }
    }
    return best;
  }

  function impulseFor(leaf, plant, point, maxAngle) {
    leaf.stem.updateWorldMatrix(true, false);
    leaf.stem.getWorldPosition(stemWorld);
    leafWorld.copy(stemWorld);
    if (leaf.leafMeshes[0]) leaf.leafMeshes[0].getWorldPosition(leafWorld);

    away.copy(leafWorld).sub(point);
    if (away.lengthSq() < 1e-8) away.set(0.2, 0.1, 0.3);
    away.normalize();

    const dist = leafWorld.distanceTo(point);
    const reach = plant.name === 'monsteraPlant' ? 0.85 : 0.38;
    const proximity = clamp(1 - dist / reach, 0.28, 1);

    leaf.stem.parent.getWorldQuaternion(invParent).invert();
    localAway.copy(away).applyQuaternion(invParent);

    const mag = maxAngle * proximity * leaf.strength;
    return {
      x: clamp(localAway.z * mag * 1.15, -maxAngle, maxAngle),
      z: clamp(-localAway.x * mag * 1.15, -maxAngle, maxAngle),
      proximity,
    };
  }

  function touch(hit, e) {
    if (!hit) return;
    const plant = hit.plant;
    if (plant.cooldown > 0) return;

    const reduce = reduceMotion.matches;
    const maxAngle = reduce ? 0.03 : plant.maxAngle;
    hitPoint.copy(hit.point);

    plant.stems.forEach((leaf, i) => {
      const impulse = impulseFor(leaf, plant, hitPoint, maxAngle);
      const delay = reduce ? 0 : (i * 0.027 + (i % 3) * 0.018) % 0.121;
      if (reduce) {
        leaf.swayT = 0;
        leaf.swayDur = 0.42;
        leaf.swayX = impulse.x;
        leaf.swayZ = impulse.z;
        leaf.delay = 0;
        leaf.pendingX = 0;
        leaf.pendingZ = 0;
      } else {
        const kick = plant.moving ? 0.55 : 1;
        leaf.delay = delay;
        leaf.pendingX = impulse.x * leaf.omega * kick;
        leaf.pendingZ = impulse.z * leaf.omega * kick;
      }
    });

    plant.cooldown = COOLDOWN;
    plant.moving = true;
    lastX = e.clientX;
    lastY = e.clientY;
    window.dispatchEvent(new CustomEvent('toy:plant-touched', { detail: touchDetail(plant, e) }));
  }

  function applyStem(leaf) {
    leaf.stem.rotation.x = leaf.restX + leaf.rx;
    leaf.stem.rotation.z = leaf.restZ + leaf.rz;
  }

  function restStem(leaf) {
    leaf.rx = 0;
    leaf.rz = 0;
    leaf.vx = 0;
    leaf.vz = 0;
    leaf.delay = 0;
    leaf.pendingX = 0;
    leaf.pendingZ = 0;
    leaf.swayT = 0;
    leaf.swayDur = 0;
    applyStem(leaf);
  }

  function clampMonstera(plant) {
    if (!plant.clampWorld) return;
    plant.root.updateWorldMatrix(true, true);
    for (const leaf of plant.stems) {
      for (let n = 0; n < 6; n++) {
        let blocked = false;
        for (const mesh of leaf.leafMeshes) {
          leafBox.setFromObject(mesh);
          if (leafBox.min.z < WALL_Z + 0.012 || leafBox.intersectsBox(DESK_BOX)) {
            blocked = true;
            break;
          }
        }
        if (!blocked) break;
        leaf.rx *= 0.55;
        leaf.rz *= 0.55;
        leaf.vx *= 0.4;
        leaf.vz *= 0.4;
        applyStem(leaf);
        plant.root.updateWorldMatrix(true, true);
      }
    }
  }

  function stepSpring(leaf, dt, maxAngle) {
    if (leaf.delay > 0) {
      leaf.delay -= dt;
      if (leaf.delay > 0) return;
    }
    if (leaf.pendingX || leaf.pendingZ) {
      leaf.vx += leaf.pendingX;
      leaf.vz += leaf.pendingZ;
      leaf.pendingX = 0;
      leaf.pendingZ = 0;
      leaf.delay = 0;
    }

    const steps = 3;
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      leaf.vx += (-leaf.omega * leaf.omega * leaf.rx - leaf.damp * leaf.vx) * h;
      leaf.vz += (-leaf.omega * leaf.omega * leaf.rz - leaf.damp * leaf.vz) * h;
      leaf.rx += leaf.vx * h;
      leaf.rz += leaf.vz * h;
      const mag = Math.hypot(leaf.rx, leaf.rz);
      if (mag > maxAngle) {
        const s = maxAngle / mag;
        leaf.rx *= s;
        leaf.rz *= s;
        leaf.vx *= 0.35;
        leaf.vz *= 0.35;
      }
    }
    applyStem(leaf);
  }

  function stepReduced(leaf, dt) {
    if (leaf.swayDur <= 0) return;
    leaf.swayT += dt;
    const u = clamp(leaf.swayT / leaf.swayDur, 0, 1);
    const wave = Math.sin(u * Math.PI);
    leaf.rx = leaf.swayX * wave;
    leaf.rz = leaf.swayZ * wave;
    applyStem(leaf);
    if (u >= 1) restStem(leaf);
  }

  function settled(leaf) {
    return (
      leaf.delay <= 0 &&
      leaf.swayDur <= 0 &&
      Math.abs(leaf.rx) < SETTLE_EPS &&
      Math.abs(leaf.rz) < SETTLE_EPS &&
      Math.abs(leaf.vx) < SETTLE_EPS &&
      Math.abs(leaf.vz) < SETTLE_EPS
    );
  }

  const listen = { passive: true, signal };
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    if (document.body.classList.contains('toy-cube-drag')) return;
    trackCursor(e);
    const hit = pick(e);
    hovered = hit;
    cursor(!!hit);
    if (!hit) { trail.plant = null; return; }
    const moved = Math.hypot(e.clientX - lastX, e.clientY - lastY) > 6;
    if (!hit.plant.moving || moved) touch(hit, e);
  }, listen);

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    if (document.body.classList.contains('toy-cube-drag')) return;
    touch(pick(e), e);
  }, listen);

  const clear = () => {
    hovered = null;
    cursor(false);
  };
  document.documentElement.addEventListener('pointerleave', clear, signal ? { signal } : undefined);
  document.documentElement.addEventListener('pointerleave', () => { trail.plant = null; }, listen);
  window.addEventListener('blur', clear, signal ? { signal } : undefined);

  function update(dt) {
    const step = Math.min(Math.max(dt, 0), 0.05);
    const reduce = reduceMotion.matches;

    for (const plant of plants) {
      if (plant.cooldown > 0) plant.cooldown = Math.max(0, plant.cooldown - step);
      if (!plant.moving) continue;

      let busy = false;
      for (const leaf of plant.stems) {
        if (reduce) stepReduced(leaf, step);
        else stepSpring(leaf, step, plant.maxAngle);
        if (!settled(leaf) || leaf.delay > 0 || leaf.swayDur > 0) busy = true;
      }
      if (!reduce) clampMonstera(plant);
      if (!busy) {
        plant.stems.forEach(restStem);
        plant.moving = false;
      }
    }

    if (!hovered) cursor(false);
  }

  function dispose() {
    ac.abort();
    for (const plant of plants) {
      plant.stems.forEach(restStem);
      plant.hit.geometry.dispose();
      plant.hit.material.dispose();
      plant.root.remove(plant.hit);
    }
    if (setCursor) canvas.style.cursor = '';
  }

  return { update, dispose };
}
