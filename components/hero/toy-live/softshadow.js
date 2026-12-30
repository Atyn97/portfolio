import * as THREE from 'three';

// Shared faint, blurred shadow decals on the wall for the floating intro only.
const WALL_SHADOW_Z = -2.6 + 0.008;
const OPACITY = 0.17;

export function createSoftShadow(scene, object, { plane = null } = {}) {
  object.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const inv = object.matrixWorld.clone().invert();
  object.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.computeBoundingBox();
    const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    box.union(o.geometry.boundingBox.clone().applyMatrix4(m));
  });

  const w = box.max.x - box.min.x, h = box.max.y - box.min.y;
  const blur = plane === 'pill' ? h * 0.20 : Math.max(w, h) * 0.085;
  const pad = blur * 3;
  const W = w + pad * 2, H = h + pad * 2;
  const px = 384 / Math.max(W, H);
  const cw = Math.max(8, Math.ceil(W * px)), ch = Math.max(8, Math.ceil(H * px));
  const cv = document.createElement('canvas');
  cv.width = cw; cv.height = ch;
  const ctx = cv.getContext('2d');

  // Draw the silhouette off-canvas and copy only its blurred shadow, so filter
  // support is not required and the result is the same in all browsers.
  const off = cw + ch + 100;
  ctx.shadowOffsetX = off;
  ctx.shadowOffsetY = 0;
  ctx.shadowBlur = blur * px * 1.6;
  ctx.shadowColor = 'rgba(59,42,32,1)';
  ctx.fillStyle = '#000';
  ctx.beginPath();
  const X = (x) => (x - box.min.x + pad) * px - off;
  const Y = (y) => (box.max.y - y + pad) * px;

  if (plane === 'pill') {
    const x = X(box.min.x), y = Y(box.max.y), ww = w * px, hh = h * px, r = hh / 2;
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + ww - r, y);
    ctx.arc(x + ww - r, y + r, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(x + r, y + hh);
    ctx.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5);
    ctx.closePath();
    ctx.fill();
  } else {
    // Project the letter's front-facing triangles into a filled silhouette.
    object.traverse((o) => {
      if (!o.isMesh) return;
      const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      const pos = o.geometry.attributes.position;
      const index = o.geometry.index;
      const count = index ? index.count : pos.count;
      const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      // Draw all triangles in a consistent winding to avoid cancelling overlaps.
      for (let i = 0; i < count; i += 3) {
        for (let j = 0; j < 3; j++) v[j].fromBufferAttribute(pos, index ? index.getX(i + j) : i + j).applyMatrix4(m);
        let pts = v.map((p) => [X(p.x), Y(p.y)]);
        const area = (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[1][1] - pts[0][1]) * (pts[2][0] - pts[0][0]);
        if (Math.abs(area) < 1e-5) continue;
        if (area < 0) pts = [pts[0], pts[2], pts[1]];
        ctx.moveTo(pts[0][0], pts[0][1]);
        ctx.lineTo(pts[1][0], pts[1][1]);
        ctx.lineTo(pts[2][0], pts[2][1]);
        ctx.closePath();
      }
    });
    ctx.fill('nonzero');
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({
    map: tex, transparent: true, opacity: OPACITY,
    depthWrite: false, toneMapped: false, polygonOffset: true,
    polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  shadow.name = 'softIntroShadow';
  shadow.castShadow = false;
  shadow.receiveShadow = false;
  shadow.renderOrder = 1;
  shadow.raycast = () => {};
  scene.add(shadow);

  const center = box.getCenter(new THREE.Vector3());
  const wp = new THREE.Vector3(), wq = new THREE.Quaternion(), ws = new THREE.Vector3();
  const e = new THREE.Euler();
  const corner = new THREE.Vector3();

  function update() {
    object.updateWorldMatrix(true, false);
    wp.copy(center);
    object.localToWorld(wp);
    object.getWorldQuaternion(wq);
    object.getWorldScale(ws);
    e.setFromQuaternion(wq, 'XYZ');
    shadow.visible = object.visible;
    const dist = Math.max(0, wp.z + 2.6);
    shadow.position.set(wp.x + 0.018 + dist * 0.08, wp.y - 0.022 - dist * 0.09, WALL_SHADOW_Z);
    shadow.rotation.set(0, 0, e.z);
    shadow.scale.set(
      W * ws.x * Math.max(0.35, Math.cos(e.y)),
      H * ws.y * Math.max(0.35, Math.cos(e.x)),
      1,
    );
    material.opacity = OPACITY;
  }
  update();
  function dispose() {
    scene.remove(shadow);
    shadow.geometry.dispose();
    material.dispose();
    tex.dispose();
  }
  return { shadow, update, dispose };
}
