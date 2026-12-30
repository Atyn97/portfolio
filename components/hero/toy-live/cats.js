import * as THREE from 'three';

const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => { const u = clamp(v); return u * u * (3 - 2 * u); };

function track(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, a] = keys[i - 1], [t1, b] = keys[i];
      return a + (b - a) * ease((t - t0) / (t1 - t0));
    }
  }
  return keys[keys.length - 1][1];
}
const lerp = THREE.MathUtils.lerp;

function group(parent, name, pos = [0, 0, 0], children = []) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(...pos);
  parent.add(g);
  parent.updateMatrixWorld(true);
  for (const c of children) {
    // Attach through world matrices preserves the cat's original resting appearance.
    g.attach(c);
  }
  return g;
}

function openEyes(h, eyeMat, irisMat) {
  const eyes = new THREE.Group();
  eyes.name = 'openEyes';
  h.add(eyes);
  for (const s of [-1, 1]) {
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.025, 24, 16), irisMat);
    iris.position.set(s * 0.045, 0.009, 0.103);
    iris.scale.set(1, 1.12, 0.48);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.013, 20, 12), eyeMat);
    pupil.position.set(s * 0.045, 0.009, 0.114);
    pupil.scale.set(0.8, 1.25, 0.45);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 12, 8),
      new THREE.MeshBasicMaterial({ color: '#FFFFFF' }));
    glint.position.set(s * 0.045 + 0.005, 0.017, 0.120);
    eyes.add(iris, pupil, glint);
  }
  eyes.visible = false;
  return eyes;
}

function makeSurfaceStripeMaterial(base, {
  key,
  stripeColor,
  radius = 1,
  axis = 'x',
  spaceMatrix = null,
  centers = [-0.58, -0.15, 0.28],
  width = 0.115,
  reaches = [1.34, 1.48, 1.34],
}) {
  const mat = base.clone();
  mat.name = key;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.stripeColor = { value: stripeColor };
    shader.uniforms.stripeRadius = { value: radius };
    if (spaceMatrix) shader.uniforms.stripeMatrix = { value: spaceMatrix };
    shader.vertexShader = `${spaceMatrix ? 'uniform mat4 stripeMatrix;\n' : ''}uniform float stripeRadius;\nvarying vec3 vStripePos;\n` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>\n vStripePos = ${spaceMatrix ? '(stripeMatrix * vec4(transformed, 1.0)).xyz' : 'position / stripeRadius'};`
    );
    shader.fragmentShader = 'uniform vec3 stripeColor;\nvarying vec3 vStripePos;\n' + shader.fragmentShader;
    const along = axis === 'y' ? 'vStripePos.y' : 'vStripePos.x';
    const around = axis === 'y'
      ? 'atan(vStripePos.x, -vStripePos.z)'
      : 'atan(normalize(vStripePos).z, normalize(vStripePos).y)';
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      {
        float along = ${along};
        float around = ${around};
        float stripeMask = 0.0;
        float centers[3];
        centers[0] = ${centers[0].toFixed(4)};
        centers[1] = ${centers[1].toFixed(4)};
        centers[2] = ${centers[2].toFixed(4)};
        float reaches[3];
        reaches[0] = ${reaches[0].toFixed(4)};
        reaches[1] = ${reaches[1].toFixed(4)};
        reaches[2] = ${reaches[2].toFixed(4)};
        for (int i = 0; i < 3; i++) {
          float fi = float(i);
          float center = centers[i] + ${(axis === 'y' ? 0.012 : 0.065).toFixed(4)} * sin(around * 1.8 + fi * 0.9);
          float reach = reaches[i];
          float taper = sqrt(max(0.0, 1.0 - pow(clamp(abs(around) / reach, 0.0, 1.0), 4.0)));
          float bandWidth = ${width.toFixed(4)} * taper;
          float dist = abs(along - center);
          float aa = max(fwidth(dist), 0.002);
          float band = (1.0 - smoothstep(bandWidth - aa, bandWidth + aa, dist));
          band *= 1.0 - smoothstep(reach - 0.04, reach, abs(around));
          stripeMask = max(stripeMask, band);
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, stripeColor, stripeMask);
      }`
    );
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

export function createCatReactions({ scene, camera, canvas, reduceMotion, ginger, grey, brown, signal }) {
  const cats = [];
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#2B211E', roughness: 0.4 });
  const irisMat = new THREE.MeshStandardMaterial({ color: '#C9A24A', roughness: 0.35 });
  const extraStripeMaterials = [];
  let standingBodyMaterial = null;
  let sockGeometry = null;
  let upperGeometry = null;
  let tailMorph = null;
  let tipMorph = null;

  // ------------------------------------------------------------ ginger
  {
    const { cat, body, head } = ginger;
    body.name = 'gingerBody';
    head.name = 'gingerHead';
    const gingerBodyMesh = body.children.find((o) => o.isMesh && o.geometry.type === 'SphereGeometry' && o.geometry.parameters.radius === 0.17);
    const gingerStripes = body.children.filter((o) => o.isMesh && o.geometry.type === 'TorusGeometry' && o.geometry.parameters.radius === 0.17);
    if (gingerBodyMesh && gingerStripes.length) {
      const gingerStripeMat = makeSurfaceStripeMaterial(gingerBodyMesh.material, {
        key: 'gingerSurfaceStripes',
        stripeColor: gingerStripes[0].material.color,
        radius: 0.17,
        axis: 'x',
        centers: [-0.436, 0.0, 0.436],
        width: 0.115,
      });
      extraStripeMaterials.push(gingerStripeMat);
      gingerBodyMesh.material = gingerStripeMat;
      for (const stripe of gingerStripes) stripe.visible = false;
    }
    const restHead = { p: head.position.clone(), r: head.rotation.clone() };
    const ears = [-1, 1].map((s) => {
      const parts = head.children.filter((o) => o.isMesh && o.geometry.type === 'ConeGeometry' && Math.sign(o.position.x) === s);
      return group(head, 'gingerEar', [s * 0.065, 0.062, -0.01], parts);
    });
    const closed = head.children.filter((o) => o.isMesh && o.geometry.type === 'TorusGeometry');
    const eyes = openEyes(head, eyeMat, irisMat);
    cats.push({
      name: 'ginger', cat, duration: 2.9,
      apply(t, done) {
        const a = done ? 0 : track([[0, 0], [0.65, 1], [1.85, 1], [2.8, 0], [2.9, 0]], t);
        const blink = done ? 0 : track([[0, 0], [0.25, 0], [0.6, 1], [1.9, 1], [2.35, 0], [2.9, 0]], t);
        head.position.set(restHead.p.x + 0.015 * a, restHead.p.y + 0.09 * a, restHead.p.z);
        head.rotation.set(restHead.r.x - 0.13 * a, restHead.r.y - 0.62 * a, restHead.r.z);
        for (const c of closed) c.visible = blink < 0.5;
        eyes.visible = blink >= 0.5;
        eyes.scale.y = eyes.visible ? Math.max(0.25, blink) : 1;
        // A brief twitch of one ear while awake.
        const tw = done || t < 0.85 || t > 1.35 ? 0 : Math.sin((t - 0.85) / 0.5 * Math.PI * 2) * Math.sin((t - 0.85) / 0.5 * Math.PI);
        ears[0].rotation.z = 0.28 * tw;
        ears[1].rotation.z = 0.12 * tw;
      },
    });
  }

  // ------------------------------------------------------------ grey
  {
    const { cat, bodyParts, head, chest, paws, tailParts, fur, white } = grey;
    const body = group(cat, 'greyBody', [-0.03, 0.1, -0.02], bodyParts);
    head.name = 'greyHead';
    const bodyRest = body.position.clone();
    const headRest = { p: head.position.clone(), r: head.rotation.clone() };
    const chestRest = chest.position.clone();
    const pawRest = paws.map((p) => p.position.clone());
    const tail = group(cat, 'greyTail', [-0.23, 0.04, -0.02], tailParts);
    const tailRest = tail.position.clone();
    const legs = new THREE.Group();
    legs.name = 'greyLegs';
    cat.add(legs);

    // Four standing legs, hidden in the original curled sleeping pose.
    const defs = [
      { x: 0.14, z: -0.105, front: true },
      { x: 0.14, z: 0.082, front: true },
      { x: -0.21, z: -0.108, front: false },
      { x: -0.21, z: 0.082, front: false },
    ];

    // Draw the back stripes in the body material itself, so they hug the fur
    // in both the sleeping and standing poses.
    const bodyMesh = bodyParts[0];
    const sleepingStripes = bodyParts.slice(1, 4);
    standingBodyMaterial = fur.clone();
    standingBodyMaterial.name = 'greyStandingStripedFur';
    const stripeColor = sleepingStripes[0].material.color;
    standingBodyMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.greyStripeColor = { value: stripeColor };
      shader.vertexShader = 'varying vec3 vGreyBody;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vGreyBody = position / 0.2;'
      );
      shader.fragmentShader = 'varying vec3 vGreyBody;\nuniform vec3 greyStripeColor;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          vec3 q = normalize(vGreyBody);
          float around = atan(q.z, q.y);
          float stripeMask = 0.0;
          for (int i = 0; i < 3; i++) {
            float fi = float(i);
            float center = -0.58 + fi * 0.43;
            center += 0.065 * sin(around * 1.8 + fi * 0.9);
            float reach = (i == 1) ? 1.48 : 1.34;
            float taper = sqrt(max(0.0, 1.0 - pow(clamp(abs(around) / reach, 0.0, 1.0), 4.0)));
            float width = 0.115 * taper;
            float dist = abs(q.x - center);
            float aa = max(fwidth(dist), 0.002);
            float band = (1.0 - smoothstep(width - aa, width + aa, dist));
            band *= 1.0 - smoothstep(reach - 0.04, reach, abs(around));
            stripeMask = max(stripeMask, band);
          }
          diffuseColor.rgb = mix(diffuseColor.rgb, greyStripeColor, stripeMask);
        }`
      );
    };
    standingBodyMaterial.customProgramCacheKey = () => 'greyStandingStripedFur';
    bodyMesh.material = standingBodyMaterial;
    for (const stripe of sleepingStripes) stripe.visible = false;

    // Rounded toy legs: each white sock and grey leg share one continuous profile.
    const legProfile = [
      [0, 0], [0.034, 0.002], [0.055, 0.009], [0.069, 0.022],
      [0.074, 0.038], [0.072, 0.052], [0.066, 0.066],
      [0.061, 0.080], [0.060, 0.091],
    ];
    const upperProfile = [
      [0.060, 0.091], [0.060, 0.12], [0.063, 0.15],
      [0.068, 0.18], [0.075, 0.22], [0.078, 0.26],
      [0.065, 0.285], [0, 0.30],
    ];
    function legGeometry(profile) {
      const curve = new THREE.SplineCurve(profile.map(([x, y]) => new THREE.Vector2(x, y)));
      const points = curve.getPoints(32).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y));
      const geo = new THREE.LatheGeometry(points, 40);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        // Extend the lower paw slightly toward the front of the cat.
        pos.setX(i, pos.getX(i) + 0.018 * (1 - ease((y - 0.025) / 0.085)));
        pos.setZ(i, pos.getZ(i) * 0.94);
      }
      geo.computeVertexNormals();
      return geo;
    }
    sockGeometry = legGeometry(legProfile);
    upperGeometry = legGeometry(upperProfile);

    const legParts = defs.map((d, i) => {
      const pivot = new THREE.Group();
      pivot.name = 'greyLeg' + (i + 1);
      legs.add(pivot);
      const shape = new THREE.Group();
      pivot.add(shape);
      const upper = new THREE.Mesh(upperGeometry, fur);
      const sock = new THREE.Mesh(sockGeometry, white);
      shape.add(upper, sock);
      if (!d.front) {
        const haunch = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), fur);
        haunch.position.set(-0.005, 0.205, d.z > 0 ? 0.005 : -0.005);
        haunch.scale.set(0.096, 0.108, 0.078);
        shape.add(haunch);
      }
      shape.traverse((o) => {
        if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
      });
      return { ...d, pivot, shape };
    });
    legs.visible = false;

    // Morph the curled tail into a raised tail behind the standing cat.
    cat.updateMatrixWorld(true);
    const originalTail = tailParts[0];
    const curvePoints = (originalTail.userData.curvePoints || []).map((p) => p.clone());
    const curled = new THREE.CatmullRomCurve3(curvePoints).getSpacedPoints(8);
    const raised = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.27, 0.27, -0.03),
      new THREE.Vector3(-0.37, 0.28, -0.04),
      new THREE.Vector3(-0.44, 0.34, -0.04),
      new THREE.Vector3(-0.46, 0.43, -0.03),
      new THREE.Vector3(-0.43, 0.51, -0.02),
    ]);
    const raisedPts = raised.getSpacedPoints(8);
    const tailMat = originalTail.material;
    tailMorph = new THREE.Mesh(new THREE.BufferGeometry(), tailMat);
    tailMorph.name = 'greyTailAnimated';
    tailMorph.castShadow = true;
    tailMorph.receiveShadow = true;
    tailMorph.visible = false;
    cat.add(tailMorph);
    tipMorph = new THREE.Mesh(new THREE.SphereGeometry(0.042, 20, 14), tailParts[1].material);
    tipMorph.name = 'greyTailTipAnimated';
    tipMorph.castShadow = true;
    tipMorph.visible = false;
    cat.add(tipMorph);

    legs.visible = false;


    const closed = head.children.filter((o) => o.isMesh && o.geometry.type === 'TorusGeometry');
    const eyes = openEyes(head, eyeMat, irisMat);

    cats.push({
      name: 'grey', cat, duration: 3.0,
      apply(t, done) {
        const a = done ? 0 : track([[0, 0], [0.75, 1], [1.95, 1], [2.9, 0], [3, 0]], t);
        const stretch = done ? 0 : track([[0, 0], [0.5, 0], [0.85, 1], [1.3, 0], [3, 0]], t);
        body.position.set(bodyRest.x, bodyRest.y + 0.17 * a, bodyRest.z - 0.01 * a);
        body.scale.set(1 + 0.16 * a + 0.04 * stretch, 1 + 0.30 * a, 1 - 0.23 * a);
        body.rotation.z = -0.06 * stretch;

        head.position.set(
          lerp(headRest.p.x, 0.27, a),
          lerp(headRest.p.y, 0.36, a) - 0.025 * stretch,
          lerp(headRest.p.z, 0.025, a),
        );
        head.rotation.set(
          headRest.r.x - 0.08 * a,
          lerp(headRest.r.y, 0.95, a),
          lerp(headRest.r.z, 0, a),
        );
        chest.position.set(lerp(chestRest.x, 0.21, a), lerp(chestRest.y, 0.22, a), lerp(chestRest.z, 0.04, a));

        const standing = a > 0.001;
        bodyMesh.material = standingBodyMaterial;
        for (const stripe of sleepingStripes) stripe.visible = false;
        legs.visible = standing;
        const legA = ease(a / 0.35);
        legParts.forEach((l) => {
          const topNow = lerp(0.10, 0.29, a);
          const bottom = lerp(topNow - 0.035, 0, ease(a));
          const height = Math.max(0.01, topNow + 0.01 - bottom);
          l.pivot.position.set(l.x, 0, l.z);
          l.shape.position.y = bottom;
          const k = Math.max(legA, 0.0001);
          l.shape.scale.set(k, height / 0.30, k);
        });
        paws.forEach((p, i) => {
          p.visible = a < 0.999;
          const r = pawRest[i];
          p.position.set(r.x, r.y + 0.06 * a, r.z - 0.04 * a);
          p.scale.copy(p.userData.restScale || (p.userData.restScale = p.scale.clone()));
          const k = 1 - ease(a / 0.45);
          p.scale.multiplyScalar(k);
          p.visible = k > 0.001;
        });

        tail.position.copy(tailRest);
        tail.visible = a <= 0.001;
        tailMorph.visible = tipMorph.visible = !tail.visible;
        if (tailMorph.visible) {
          const pts = curled.map((v, i) => v.clone().lerp(raisedPts[i], a));
          tailMorph.geometry.dispose();
          tailMorph.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.04, 16, false);
          tipMorph.position.copy(pts[pts.length - 1]);
        }

        const wake = done ? 0 : track([[0, 0], [0.2, 0], [0.55, 1], [2.1, 1], [2.65, 0], [3, 0]], t);
        for (const c of closed) c.visible = wake < 0.5;
        eyes.visible = wake >= 0.5;
      },
    });
  }

  // ------------------------------------------------------------ brown
  {
    const { cat, body, head } = brown;
    body.name = 'brownBody';
    head.name = 'brownHead';
    const brownStripeTori = [];
    const brownBodyMeshes = [];
    body.traverse((o) => {
      if (!o.isMesh) return;
      if (o.geometry.type === 'TorusGeometry') {
        const r = o.geometry.parameters.radius;
        if (r === 1 || r === 0.088) brownStripeTori.push(o);
      }
      if (o.geometry.type === 'SphereGeometry') {
        const r = o.geometry.parameters.radius;
        if (r === 0.088 || r === 0.1 || r === 0.125 || r === 0.09) brownBodyMeshes.push(o);
      }
    });
    if (brownBodyMeshes.length && brownStripeTori.length) {
      body.updateMatrixWorld(true);
      const stripeColor = brownStripeTori[0].material.color;
      for (const mesh of brownBodyMeshes) {
        mesh.updateMatrix();
        const brownStripeMat = makeSurfaceStripeMaterial(mesh.material, {
          key: 'brownSurfaceStripes',
          stripeColor,
          axis: 'y',
          spaceMatrix: mesh.matrix.clone(),
          centers: [0.10, 0.17, 0.235],
          width: 0.016,
          reaches: [1.46, 1.54, 1.40],
        });
        extraStripeMaterials.push(brownStripeMat);
        mesh.material = brownStripeMat;
      }
      for (const stripe of brownStripeTori) stripe.visible = false;
    }
    const rest = head.rotation.clone();
    cats.push({
      name: 'brown', cat, duration: 2.8,
      apply(t, done) {
        // Negative Y turns the face toward the left of the screen.
        const yaw = done ? 0 : track([
          [0, 0], [0.55, -0.72], [0.95, -0.72],
          [1.75, 0.65], [2.15, 0.65], [2.8, 0],
        ], t);
        head.rotation.set(rest.x, rest.y + yaw, rest.z);
      },
    });
  }

  // ------------------------------------------------------------ hit testing
  for (const c of cats) {
    const saved = [];
    c.cat.traverse((o) => saved.push({
      o, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: o.visible,
    }));
    const apply = c.apply;
    c.apply = (t, done) => {
      apply(t, done);
      if (done) for (const v of saved) {
        v.o.position.copy(v.p); v.o.quaternion.copy(v.q); v.o.scale.copy(v.s); v.o.visible = v.v;
      }
    };
  }

  scene.updateMatrixWorld(true);
  for (const c of cats) {
    // Body parts hidden or absent in the resting pose do not affect the resting hit area.
    const inv = c.cat.matrixWorld.clone().invert();
    const box = new THREE.Box3();
    c.cat.traverse((o) => {
      if (!o.isMesh) return;
      let visible = true;
      for (let p = o; p && p !== c.cat; p = p.parent) if (!p.visible) visible = false;
      if (!visible) return;
      if (!o.geometry.boundingBox) o.geometry.boundingBox = null;
      o.geometry.computeBoundingBox();
      const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      box.union(o.geometry.boundingBox.clone().applyMatrix4(m));
    });
    c.box = box;
    c.active = false;
    c.t = 0;
    c.cooldown = 0;
  }

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const localRay = new THREE.Ray();
  let hovered = null;
  let setCursor = false;
  const COOLDOWN = 0.8;

  function boxHit(c, box) {
    const inv = c.cat.matrixWorld.clone().invert();
    localRay.copy(raycaster.ray).applyMatrix4(inv);
    const p = localRay.intersectBox(box, new THREE.Vector3());
    if (!p) return Infinity;
    return p.applyMatrix4(c.cat.matrixWorld).distanceTo(raycaster.ray.origin);
  }

  function aim(x, y, r) {
    ndc.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
  }

  function catHit(c) {
    let d = boxHit(c, c.box);
    if (c.active) {
      // Include the cat's current animated extent.
      const inv = c.cat.matrixWorld.clone().invert();
      const current = new THREE.Box3().setFromObject(c.cat);
      const corners = new THREE.Box3();
      for (const x of [current.min.x, current.max.x])
        for (const y of [current.min.y, current.max.y])
          for (const z of [current.min.z, current.max.z])
            corners.expandByPoint(new THREE.Vector3(x, y, z).applyMatrix4(inv));
      d = Math.min(d, boxHit(c, corners));
    }
    return d;
  }

  function pick(e) {
    const target = e.target;
    if (target && target.closest && target.closest('a, button, input, select, textarea, .nav')) return null;
    const r = canvas.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return null;
    camera.updateMatrixWorld();
    scene.updateMatrixWorld();
    aim(e.clientX, e.clientY, r);

    let best = null, bestD = Infinity;
    for (const c of cats) {
      const d = catHit(c);
      if (d < bestD) { best = c; bestD = d; }
    }
    return best;
  }

  // One petting per hover visit: after the cursor enters a cat, it must clearly
  // leave her before hovering can pet her again. The margin ignores edge jitter.
  const LEAVE_MARGIN = 14;
  const latched = new Set();
  function releaseLeftCats(e, over) {
    if (!latched.size) return;
    const r = canvas.getBoundingClientRect();
    camera.updateMatrixWorld();
    scene.updateMatrixWorld();
    for (const c of latched) {
      if (c === over) continue;
      let near = false;
      aim(e.clientX, e.clientY, r);
      if (catHit(c) < Infinity) near = true;
      for (let i = 0; i < 8 && !near; i++) {
        const a = (i / 8) * Math.PI * 2;
        aim(e.clientX + Math.cos(a) * LEAVE_MARGIN, e.clientY + Math.sin(a) * LEAVE_MARGIN, r);
        if (boxHit(c, c.box) < Infinity) near = true;
      }
      if (!near) latched.delete(c);
    }
  }
  function hoverPet(c) {
    if (!c || latched.has(c)) return;
    latched.add(c);
    trigger(c);
  }

  const catIds = { ginger: 'waffle', grey: 'cookie', brown: 'tiramisu' };
  const reducedTimers = new Map();

  function petDetail(c) {
    return { cat: catIds[c.name] || c.name };
  }
  function dispatchPet(c) {
    window.dispatchEvent(new CustomEvent('toy:cat-petted', { detail: petDetail(c) }));
  }
  function dispatchPetEnd(c) {
    window.dispatchEvent(new CustomEvent('toy:cat-pet-ended', { detail: petDetail(c) }));
  }

  function trigger(c) {
    if (!c || c.active || c.cooldown > 0) return;
    if (reduceMotion.matches) {
      if (reducedTimers.has(c.name)) return;
      c.cooldown = 1.2;
      dispatchPet(c);
      reducedTimers.set(c.name, window.setTimeout(() => {
        reducedTimers.delete(c.name);
        dispatchPetEnd(c);
      }, 1400));
      return;
    }
    c.active = true;
    c.t = 0;
    dispatchPet(c);
  }
  function cursor(on) {
    if (on) { canvas.style.cursor = 'pointer'; setCursor = true; }
    else if (setCursor) { canvas.style.cursor = ''; setCursor = false; }
  }
  function finish(c) {
    const wasActive = c.active;
    c.active = false;
    c.t = 0;
    c.apply(0, true);
    if (wasActive) dispatchPetEnd(c);
  }

  const listen = signal ? { passive: true, signal } : { passive: true };
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    if (document.body.classList.contains('toy-cube-drag')) return;
    const c = pick(e);
    releaseLeftCats(e, c);
    if (c && c !== hovered) hoverPet(c);
    hovered = c;
    cursor(!!c);
  }, listen);

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    if (document.body.classList.contains('toy-cube-drag')) return;
    if (e.pointerType === 'touch') trigger(pick(e));
    else hoverPet(pick(e));
  }, listen);

  const clear = () => { hovered = null; cursor(false); };
  document.documentElement.addEventListener('pointerleave', () => { latched.clear(); clear(); }, signal ? { signal } : undefined);
  // Losing focus keeps the latch: the cursor may still be resting on the cat.
  window.addEventListener('blur', clear, signal ? { signal } : undefined);

  function step(dt, reduce) {
    for (const c of cats) {
      if (reduce) {
        if (c.active) finish(c);
        continue;
      }
      if (c.active) {
        c.t += Math.min(dt, 0.1);
        if (c.t >= c.duration) {
          finish(c);
          c.cooldown = COOLDOWN;
        } else c.apply(c.t, false);
      } else if (c.cooldown > 0) {
        c.cooldown = Math.max(0, c.cooldown - Math.min(dt, 0.1));
      }
    }
    if (reduce) cursor(false);
    const grey = cats.find((c) => c.name === 'grey');
    if (grey && !grey.active) {
      const tail = grey.cat.getObjectByName('greyTail');
      const morph = grey.cat.getObjectByName('greyTailAnimated');
      const tip = grey.cat.getObjectByName('greyTailTipAnimated');
      if (tail) tail.visible = true;
      if (morph) morph.visible = false;
      if (tip) tip.visible = false;
    }
  }

  function dispose() {
    for (const timer of reducedTimers.values()) window.clearTimeout(timer);
    reducedTimers.clear();
    cats.forEach(finish);
    canvas.style.cursor = '';
    standingBodyMaterial?.dispose();
    extraStripeMaterials.forEach((m) => m.dispose());
    eyeMat.dispose();
    irisMat.dispose();
    sockGeometry?.dispose();
    upperGeometry?.dispose();
    tailMorph?.geometry.dispose();
    tipMorph?.geometry.dispose();
  }

  return { cats, step, reset: () => cats.forEach(finish), dispose };
}
