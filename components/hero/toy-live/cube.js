import * as THREE from 'three';

const SIZE = 0.13;
const HALF = SIZE / 2;
const RADIUS = 0.078;
const HOVER_LIFT = 0.018;
const DRAG_LIFT = 0.12;
const SPRING = 16;
const DAMP = 9.5;
const TILT = 0.55;
const MAX_TILT = 0.28;
const BOUNCE_H = 0.028;
const BOUNCE_T = 0.22;
const DROP_T = 0.28;
const GLIDE_T = 0.38;
const ROOM = { minX: -3.35, maxX: 5.15, minZ: -2.42, maxZ: 2.35 };
const PAUSE = 'toy-cube-drag';

const _ndc = new THREE.Vector2();
const _ray = new THREE.Raycaster();
const _box = new THREE.Box3();
const _screen = new THREE.Vector3();

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function shown(obj) {
  for (let p = obj; p; p = p.parent) if (!p.visible) return false;
  return true;
}

export function cubeDragActive() {
  return document.body.classList.contains(PAUSE);
}

export function setupCube({ scene, camera, canvas, root, bookshelf, reduceMotion, signal }) {
  const cube = scene.getObjectByName('rubiksCube');
  if (!cube) {
    return { update() {}, setPortrait() {}, onResize() {}, dispose() {}, hasMoved: () => false };
  }

  const homePos = cube.position.clone();
  const homeQuat = cube.quaternion.clone();
  const restPos = homePos.clone();
  const vel = new THREE.Vector3();
  const target = homePos.clone();
  const surfaces = [];
  const blockers = [];
  const obstacleBoxes = [];

  let dragging = false;
  let hovering = false;
  let moved = false;
  let portrait = false;
  let pointerId = null;
  let hoverLift = 0;
  let tiltX = 0;
  let tiltZ = 0;
  let dropT = 1;
  let bounceT = 0;
  let dropFrom = new THREE.Vector3();
  let dropTo = new THREE.Vector3();
  let bouncing = false;
  let gliding = false;
  let dropping = false;
  let lastTap = 0;
  let lastX = 0;
  let lastY = 0;
  let surfaceY = homePos.y - HALF;
  let setCursor = false;
  let locked = false;

  const surfaceNames = ['deskTop', 'shelfTop', 'rugTop', 'floor'];
  const blockerNames = [
    'gingerCat', 'greyCat', 'brownCat', 'greyBed', 'chair', 'avatar',
    'deskPlant', 'shelfPlant', 'monsteraPlant', 'keyboard', 'catTree',
    'bigMonitor', 'codeMonitor', 'tabletStand', 'phoneDock', 'deskLamp', 'deskMug',
  ];

  scene.updateMatrixWorld(true);
  for (const name of surfaceNames) {
    const obj = scene.getObjectByName(name);
    if (obj) surfaces.push(obj);
  }
  for (const name of blockerNames) {
    const obj = scene.getObjectByName(name);
    if (obj) blockers.push(obj);
  }
  function setPaused(on) {
    document.body.classList.toggle(PAUSE, on);
    canvas.style.touchAction = on ? 'none' : '';
  }

  function cursor(kind) {
    if (kind) {
      canvas.style.cursor = kind;
      setCursor = true;
    } else if (setCursor) {
      canvas.style.cursor = '';
      setCursor = false;
    }
  }

  function setNdc(e) {
    const r = canvas.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return false;
    _ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    camera.updateMatrixWorld();
    scene.updateMatrixWorld(true);
    _ray.setFromCamera(_ndc, camera);
    return true;
  }

  function hitCube(e) {
    if (portrait || !cube.visible || !setNdc(e)) return false;
    const hits = _ray.intersectObject(cube, true);
    return hits.length > 0;
  }

  function surfaceHit() {
    const hits = _ray.intersectObjects(surfaces.filter(shown), true);
    return hits[0] || null;
  }

  // An arm away from its typing pose never blocks the cube.
  function movingArm(obj) {
    for (let p = obj; p; p = p.parent) if (p.userData.noObstacle) return true;
    return false;
  }

  function visibleHit(hit) {
    const mat = hit.object.material;
    if (!mat || mat.visible === false) return false;
    if (movingArm(hit.object)) return false;
    return shown(hit.object);
  }

  function blockedHit() {
    const visible = blockers.filter(shown);
    const hits = _ray.intersectObjects(visible, true).filter(visibleHit);
    if (!hits.length) return null;
    const surface = surfaceHit();
    if (surface && hits[0].distance > surface.distance + 0.01) return null;
    return hits[0];
  }

  function wallOrEmpty() {
    const surface = surfaceHit();
    if (!surface) return true;
    const wall = scene.getObjectByName('backWall');
    if (wall && shown(wall)) {
      const wallHits = _ray.intersectObject(wall, false);
      if (wallHits[0] && wallHits[0].distance < surface.distance) return true;
    }
    return false;
  }

  function collectObstacles() {
    obstacleBoxes.length = 0;
    scene.updateMatrixWorld(true);
    for (const obj of blockers) {
      if (!shown(obj) || obj === bookshelf) continue;
      _box.makeEmpty();
      obj.traverse((child) => {
        if (!child.isMesh || !shown(child)) return;
        if (child.material && child.material.visible === false) return;
        if (movingArm(child)) return;
        _box.expandByObject(child);
      });
      if (_box.isEmpty()) continue;
      obstacleBoxes.push(_box.clone());
    }
    if (bookshelf && shown(bookshelf)) {
      bookshelf.traverse((child) => {
        if (!child.isMesh || child.name === 'shelfTop') return;
        if (child.material && child.material.visible === false) return;
        _box.setFromObject(child);
        if (_box.isEmpty()) return;
        if (_box.max.y < 0.39) return;
        obstacleBoxes.push(_box.clone());
      });
    }
  }

  function overlapsObstacle(x, y, z) {
    const minY = y - HALF;
    const maxY = y + HALF;
    for (const box of obstacleBoxes) {
      if (maxY < box.min.y + 0.01 || minY > box.max.y - 0.005) continue;
      if (
        x + RADIUS > box.min.x && x - RADIUS < box.max.x &&
        z + RADIUS > box.min.z && z - RADIUS < box.max.z
      ) return true;
    }
    return false;
  }

  function insideRoom(x, z) {
    return x >= ROOM.minX && x <= ROOM.maxX && z >= ROOM.minZ && z <= ROOM.maxZ;
  }

  function onSurface(x, z, y) {
    const desk = scene.getObjectByName('deskTop');
    const shelf = scene.getObjectByName('shelfTop');
    const rug = scene.getObjectByName('rugTop');
    const check = (mesh, top) => {
      if (!mesh || !shown(mesh)) return false;
      _box.setFromObject(mesh);
      return (
        x >= _box.min.x + HALF && x <= _box.max.x - HALF &&
        z >= _box.min.z + HALF && z <= _box.max.z - HALF &&
        Math.abs(y - (top + HALF)) < 0.04
      );
    };
    if (desk && check(desk, 0.78)) return true;
    if (shelf && check(shelf, 0.4075)) return true;
    if (rug && check(rug, 0.034)) return true;
    return y <= HALF + 0.03;
  }

  function validSpot(x, y, z) {
    if (Math.hypot(x - homePos.x, z - homePos.z) < 0.04 && Math.abs(y - homePos.y) < 0.04) return true;
    if (!insideRoom(x, z)) return false;
    if (!onSurface(x, z, y)) return false;
    if (overlapsObstacle(x, y, z)) return false;
    return true;
  }

  function surfaceYAt(x, z) {
    const desk = scene.getObjectByName('deskTop');
    const shelf = scene.getObjectByName('shelfTop');
    const rug = scene.getObjectByName('rugTop');
    const inside = (mesh) => {
      if (!mesh || !shown(mesh)) return false;
      _box.setFromObject(mesh);
      return x >= _box.min.x && x <= _box.max.x && z >= _box.min.z && z <= _box.max.z;
    };
    if (inside(desk)) return 0.78;
    if (inside(shelf)) return 0.4075;
    if (inside(rug)) return 0.034;
    return 0;
  }

  function surfaceNameAt(x, z) {
    const y = surfaceYAt(x, z);
    if (y === 0.78) return 'desk';
    if (y === 0.4075) return 'shelf';
    if (y === 0.034) return 'rug';
    return 'floor';
  }

  function nearestValid(x, z, preferY) {
    collectObstacles();
    const startY = (preferY ?? surfaceYAt(x, z)) + HALF;
    if (validSpot(x, startY, z)) return new THREE.Vector3(x, startY, z);

    let best = null;
    let bestD = Infinity;
    for (let r = 0.06; r <= 2.4; r += 0.06) {
      const steps = Math.max(10, Math.round(r * 28));
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const nx = x + Math.cos(a) * r;
        const nz = z + Math.sin(a) * r;
        const ny = surfaceYAt(nx, nz) + HALF;
        if (!validSpot(nx, ny, nz)) continue;
        const d = (nx - x) * (nx - x) + (nz - z) * (nz - z);
        if (d < bestD) {
          bestD = d;
          best = new THREE.Vector3(nx, ny, nz);
        }
      }
      if (best) return best;
    }
    return homePos.clone();
  }

  function visibleOnScreen(pos) {
    const r = canvas.getBoundingClientRect();
    _screen.copy(pos).project(camera);
    if (_screen.z > 1) return false;
    const x = (_screen.x * 0.5 + 0.5) * r.width + r.left;
    const y = (-_screen.y * 0.5 + 0.5) * r.height + r.top;
    return x > r.left + 18 && x < r.right - 18 && y > r.top + 18 && y < r.bottom - 18;
  }

  function applyPose(pos, extraY = 0) {
    cube.position.set(pos.x, pos.y + extraY, pos.z);
    if (reduceMotion.matches) {
      cube.rotation.x = 0;
      cube.rotation.z = 0;
    } else {
      cube.rotation.x = tiltX;
      cube.rotation.z = tiltZ;
    }
  }

  function beginDrop(to, glide) {
    dropFrom.copy(cube.position);
    dropTo.copy(to);
    dropT = 0;
    bounceT = 0;
    dropping = true;
    bouncing = !reduceMotion.matches && !glide;
    gliding = glide || reduceMotion.matches;
    dragging = false;
    vel.set(0, 0, 0);
  }

  function markMoved() {
    if (moved) return;
    moved = true;
    window.dispatchEvent(new CustomEvent('toy:cube-moved'));
  }

  function releaseCapture() {
    if (pointerId == null) return;
    try { canvas.releasePointerCapture(pointerId); } catch { /* already released */ }
    pointerId = null;
  }

  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    setPaused(false);
    releaseCapture();
    cursor(hovering ? 'grab' : '');

    let drop = restPos.clone();
    let glide = false;
    if (e && setNdc(e)) {
      const blocked = blockedHit();
      const surface = surfaceHit();
      if (!surface || blocked || wallOrEmpty()) {
        const guessX = surface ? surface.point.x : target.x || restPos.x;
        const guessZ = surface ? surface.point.z : target.z || restPos.z;
        drop = nearestValid(guessX, guessZ, surface ? surface.point.y : restPos.y - HALF);
        glide = true;
      } else {
        const x = clamp(surface.point.x, ROOM.minX, ROOM.maxX);
        const z = clamp(surface.point.z, ROOM.minZ, ROOM.maxZ);
        const y = surface.point.y + HALF;
        collectObstacles();
        if (validSpot(x, y, z)) drop.set(x, y, z);
        else {
          drop = nearestValid(x, z, surface.point.y);
          glide = true;
        }
      }
    } else {
      collectObstacles();
      if (!validSpot(restPos.x, restPos.y, restPos.z)) {
        drop = nearestValid(restPos.x, restPos.z, restPos.y - HALF);
        glide = true;
      }
    }

    restPos.copy(drop);
    surfaceY = drop.y - HALF;
    beginDrop(drop, glide);
  }

  function returnHome() {
    restPos.copy(homePos);
    surfaceY = homePos.y - HALF;
    cube.quaternion.copy(homeQuat);
    tiltX = 0;
    tiltZ = 0;
    beginDrop(homePos, true);
  }

  function onPointerDown(e) {
    if (portrait || !cube.visible || locked) return;
    if (e.button != null && e.button !== 0) return;
    if (!hitCube(e)) return;
    e.preventDefault();
    e.stopPropagation();

    const now = performance.now();
    if (now - lastTap < 320) {
      lastTap = 0;
      if (dragging) {
        dragging = false;
        setPaused(false);
        releaseCapture();
      }
      returnHome();
      return;
    }
    lastTap = now;

    dragging = true;
    hovering = true;
    window.dispatchEvent(new CustomEvent('toy:cube-picked'));
    pointerId = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* unsupported */ }
    setPaused(true);
    cursor('grabbing');
    markMoved();
    gliding = false;
    bouncing = false;
    dropT = 1;
    if (setNdc(e)) {
      const surface = surfaceHit();
      if (surface) {
        surfaceY = surface.point.y;
        target.set(surface.point.x, surface.point.y + HALF + DRAG_LIFT, surface.point.z);
      } else {
        target.copy(cube.position);
        target.y = surfaceY + HALF + DRAG_LIFT;
      }
    } else {
      target.copy(cube.position);
    }
  }

  function onPointerMove(e) {
    if (portrait || !cube.visible || locked) {
      hovering = false;
      if (!dragging) cursor('');
      return;
    }
    if (dragging && (pointerId == null || e.pointerId === pointerId)) {
      e.preventDefault();
      lastX = e.clientX;
      lastY = e.clientY;
      if (!setNdc(e)) return;
      const surface = surfaceHit();
      if (surface) {
        surfaceY = surface.point.y;
        target.set(surface.point.x, surface.point.y + HALF + DRAG_LIFT, surface.point.z);
      } else {
        target.set(cube.position.x, surfaceY + HALF + DRAG_LIFT, cube.position.z);
      }
      cursor('grabbing');
      return;
    }
    hovering = hitCube(e);
    if (hovering) cursor('grab');
    else if (setCursor) cursor('');
  }

  function onPointerUp(e) {
    if (!dragging) return;
    if (pointerId != null && e.pointerId !== pointerId) return;
    endDrag(e);
  }

  function onPointerCancel(e) {
    if (!dragging) return;
    if (pointerId != null && e.pointerId !== pointerId) return;
    endDrag(e);
  }

  const listen = signal ? { signal } : undefined;
  canvas.addEventListener('pointerdown', onPointerDown, listen);
  canvas.addEventListener('pointermove', onPointerMove, listen);
  canvas.addEventListener('pointerup', onPointerUp, listen);
  canvas.addEventListener('pointercancel', onPointerCancel, listen);
  canvas.addEventListener('lostpointercapture', (e) => {
    if (dragging && (pointerId == null || e.pointerId === pointerId)) endDrag(e);
  }, listen);
  window.addEventListener('pointermove', (e) => {
    if (!dragging) onPointerMove(e);
  }, listen);

  function update(dt) {
    if (portrait || !cube.visible) {
      cursor('');
      return;
    }
    if (locked) return;
    const step = Math.min(Math.max(dt, 0), 0.05);
    const reduce = reduceMotion.matches;

    if (dragging) {
      const k = 1 - Math.exp(-SPRING * step);
      const prevX = cube.position.x;
      const prevZ = cube.position.z;
      cube.position.x += (target.x - cube.position.x) * k;
      cube.position.z += (target.z - cube.position.z) * k;
      cube.position.y += (target.y - cube.position.y) * k;
      vel.set((cube.position.x - prevX) / Math.max(step, 1e-4), 0, (cube.position.z - prevZ) / Math.max(step, 1e-4));
      if (!reduce) {
        tiltX = clamp(-vel.z * 0.035 * TILT, -MAX_TILT, MAX_TILT);
        tiltZ = clamp(vel.x * 0.035 * TILT, -MAX_TILT, MAX_TILT);
        cube.rotation.x += (tiltX - cube.rotation.x) * (1 - Math.exp(-DAMP * step));
        cube.rotation.z += (tiltZ - cube.rotation.z) * (1 - Math.exp(-DAMP * step));
      } else {
        cube.rotation.x = 0;
        cube.rotation.z = 0;
      }
      cursor('grabbing');
      return;
    }

    if (dropping) {
      dropT = Math.min(1, dropT + step / (gliding ? GLIDE_T : DROP_T));
      const u = dropT * dropT * (3 - 2 * dropT);
      cube.position.lerpVectors(dropFrom, dropTo, u);
      if (!reduce) {
        tiltX *= Math.exp(-10 * step);
        tiltZ *= Math.exp(-10 * step);
        cube.rotation.x = tiltX;
        cube.rotation.z = tiltZ;
      } else {
        cube.rotation.x = 0;
        cube.rotation.z = 0;
      }
      if (dropT >= 1) {
        dropping = false;
        cube.position.copy(dropTo);
        cube.rotation.x = 0;
        cube.rotation.z = 0;
        tiltX = 0;
        tiltZ = 0;
        const dist = dropFrom.distanceTo(dropTo);
        const dur = gliding ? GLIDE_T : DROP_T;
        window.dispatchEvent(new CustomEvent('toy:cube-landed', {
          detail: {
            surface: surfaceNameAt(dropTo.x, dropTo.z),
            speed: dist / Math.max(dur, 0.05),
          },
        }));
        if (!bouncing) return;
      } else {
        return;
      }
    }

    if (bouncing) {
      bounceT += step / BOUNCE_T;
      if (bounceT >= 1) {
        bouncing = false;
        cube.position.copy(restPos);
        cube.rotation.x = 0;
        cube.rotation.z = 0;
      } else {
        cube.position.copy(restPos);
        cube.position.y += Math.sin(bounceT * Math.PI) * BOUNCE_H;
        cube.rotation.x = 0;
        cube.rotation.z = 0;
      }
      return;
    }

    const wantLift = hovering && !dragging ? HOVER_LIFT : 0;
    hoverLift += (wantLift - hoverLift) * (1 - Math.exp(-12 * step));
    applyPose(restPos, hoverLift);
    if (hovering) cursor('grab');
  }

  function setPortrait(next) {
    portrait = !!next;
    cube.visible = !portrait;
    if (portrait) {
      if (dragging) endDrag(null);
      hovering = false;
      cursor('');
    } else if (!locked && !visibleOnScreen(restPos)) {
      const spot = nearestValid(restPos.x, restPos.z, restPos.y - HALF);
      restPos.copy(spot);
      cube.position.copy(spot);
    }
  }

  function onResize() {
    if (portrait || dragging || locked || !moved) return;
    camera.updateMatrixWorld();
    if (!visibleOnScreen(restPos)) {
      const spot = nearestValid(restPos.x, restPos.z, restPos.y - HALF);
      restPos.copy(spot);
      beginDrop(spot, true);
    }
  }

  function dispose() {
    if (dragging) {
      dragging = false;
      setPaused(false);
      releaseCapture();
    }
    cursor('');
    canvas.style.touchAction = '';
    document.body.classList.remove(PAUSE);
  }

  cube.visible = bookshelf ? bookshelf.visible : true;
  portrait = bookshelf ? !bookshelf.visible : false;

  return {
    update,
    setPortrait,
    onResize,
    dispose,
    hasMoved: () => moved,
    // Hooks for the solving interaction (cubeSolve.js).
    isHeld: () => dragging,
    isSettled: () => !dragging && !dropping && !bouncing,
    restPosition: () => restPos,
    refreshObstacles: collectObstacles,
    isFree: (p) => validSpot(p.x, p.y, p.z),
    lock(on) {
      locked = !!on;
      lastTap = 0;
      hovering = false;
      hoverLift = 0;
      tiltX = tiltZ = 0;
      cursor('');
      applyPose(restPos);
    },
    place(p, transient = false) {
      if (!transient) {
        restPos.copy(p);
        surfaceY = p.y - HALF;
      }
      cube.position.copy(p);
    },
  };
}
