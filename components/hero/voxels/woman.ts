import {
  box,
  ellipsoid,
  finishModel,
  mergeVoxels,
  type Voxel,
} from "./engine";

const HIJAB = "#B08F7A";
const HIJAB_RIM = "#9A7866";
const HIJAB_FOLD = "#A68470";
const HIJAB_TOP = "#C2A18B";
const INNER = "#C9AE9A";
const SKIN = "#F1C9A5";
const BLUSH = "#E8A98E";
const GOLD = "#C9A24A";
const EYE = "#3B2A20";
const WHITE = "#F7F3EE";
const BROW = "#6B4A38";
const SMILE = "#9C5B4A";
const BLAZER = "#2E2B29";
const SLEEVE_EDGE = "#3A3633";
const LAPEL = "#232120";
const TROUSER = "#2A2826";
const SHOE = "#6E4729";

function solid(voxels: Voxel[]) {
  return finishModel(voxels, { twoTone: false });
}

function inEllipsoid(
  x: number,
  y: number,
  z: number,
  cx: number,
  cy: number,
  cz: number,
  rx: number,
  ry: number,
  rz: number,
) {
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  const dz = (z - cz) / rz;
  return dx * dx + dy * dy + dz * dz <= 1;
}

function sleeve(voxels: Voxel[], edge: string) {
  const occupied = new Set(voxels.map((voxel) => `${voxel.x},${voxel.y},${voxel.z}`));
  return voxels.map((voxel) => {
    const rim =
      !occupied.has(`${voxel.x + 1},${voxel.y},${voxel.z}`) ||
      !occupied.has(`${voxel.x - 1},${voxel.y},${voxel.z}`) ||
      !occupied.has(`${voxel.x},${voxel.y + 1},${voxel.z}`) ||
      !occupied.has(`${voxel.x},${voxel.y - 1},${voxel.z}`);
    return rim ? { ...voxel, color: edge } : voxel;
  });
}

export function buildHead() {
  const voxels: Voxel[] = [];
  voxels.push(
    ...ellipsoid(0, 14, 1.5, 10.6, 11.6, 9.8, SKIN).filter((voxel) => voxel.z >= 2),
  );

  const faceZ = 11;
  voxels.push(...box(-7, 18, faceZ, 5, 1, 1, BROW));
  voxels.push(...box(2, 18, faceZ, 5, 1, 1, BROW));

  for (const eyeX of [-6, 2]) {
    voxels.push(...box(eyeX, 14, faceZ, 3, 3, 1, EYE));
    voxels.push({ x: eyeX + 2, y: 16, z: faceZ, color: WHITE });

    const gx = eyeX - 1;
    const gy = 13;
    voxels.push(...box(gx + 1, gy + 5, faceZ + 1, 3, 1, 1, GOLD));
    voxels.push(...box(gx + 1, gy, faceZ + 1, 3, 1, 1, GOLD));
    voxels.push(...box(gx, gy + 1, faceZ + 1, 1, 4, 1, GOLD));
    voxels.push(...box(gx + 4, gy + 1, faceZ + 1, 1, 4, 1, GOLD));
    voxels.push({ x: gx, y: gy + 4, z: faceZ + 1, color: GOLD });
    voxels.push({ x: gx + 4, y: gy + 4, z: faceZ + 1, color: GOLD });
    voxels.push({ x: gx, y: gy + 1, z: faceZ + 1, color: GOLD });
    voxels.push({ x: gx + 4, y: gy + 1, z: faceZ + 1, color: GOLD });
  }

  voxels.push(...box(-1, 16, faceZ + 1, 2, 1, 1, GOLD));
  voxels.push(...box(-8, 11, faceZ, 4, 2, 1, BLUSH));
  voxels.push(...box(3, 11, faceZ, 4, 2, 1, BLUSH));
  voxels.push(...box(-2, 8, faceZ, 5, 1, 1, SMILE));
  voxels.push({ x: -3, y: 9, z: faceZ, color: SMILE });
  voxels.push({ x: 3, y: 9, z: faceZ, color: SMILE });

  return solid(voxels);
}

export function buildHijabShell() {
  const voxels: Voxel[] = [];
  const cx = 0;
  const cy = 15;
  const cz = 0;
  const rx = 14.4;
  const ry = 15.4;
  const rz = 14.2;

  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y += 1) {
    for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z += 1) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x += 1) {
        const flatten = z < -4 && y < 8 ? 0.8 : 1;
        if (!inEllipsoid(x, y, z, cx, cy, cz, rx, ry, rz * flatten)) continue;

        const inner = inEllipsoid(
          x,
          y,
          z,
          cx,
          cy,
          cz,
          rx - 2.3,
          ry - 2.3,
          rz - 2.3,
        );
        const nx = x / 7.4;
        const ny = (y - 13.2) / 8.4;
        const inOpening = z >= 6 && nx * nx + ny * ny <= 1;
        if (inner && !inOpening) continue;
        if (inOpening) continue;

        voxels.push({ x, y, z, color: HIJAB });
      }
    }
  }

  for (let layer = 0; layer < 5; layer += 1) {
    const ox = 9.5 + layer * 0.85;
    const oz = 4.5 + layer * 0.35;
    for (let y = 7; y <= 25; y += 1) {
      for (let z = -1; z <= 10; z += 1) {
        const ny = (y - 16) / 10;
        const nz = (z - oz) / 5.5;
        if (ny * ny + nz * nz > 1) continue;
        voxels.push({
          x: Math.round(ox),
          y,
          z,
          color: layer % 2 === 0 ? HIJAB_FOLD : HIJAB,
        });
      }
    }
  }

  return solid(
    voxels.map((voxel) => {
      const nx = voxel.x / 8.2;
      const ny = (voxel.y - 13.2) / 9.2;
      const nearOpening =
        voxel.z >= 6 && nx * nx + ny * ny <= 1.26 && nx * nx + ny * ny >= 0.86;
      if (nearOpening || voxel.y <= 2) return { ...voxel, color: HIJAB_RIM };
      if (voxel.y >= 28) return { ...voxel, color: HIJAB_TOP };
      return voxel;
    }),
  );
}

export function buildHijabBib() {
  const voxels: Voxel[] = [];

  voxels.push(...ellipsoid(0, 17, 2.5, 11.5, 4.2, 9.5, HIJAB));
  voxels.push(...ellipsoid(0, 13.5, 3.2, 12.5, 3.6, 10, HIJAB_FOLD));
  voxels.push(...ellipsoid(0, 10, 3.6, 13.5, 3.4, 10.5, HIJAB));
  voxels.push(...ellipsoid(0, 6.5, 3.2, 14.5, 3.2, 10, HIJAB_FOLD));

  for (let y = 0; y < 12; y += 1) {
    const t = y / 11;
    const width = 15 - t * 1.5;
    const depth = 10;
    for (let z = Math.floor(-depth); z <= Math.ceil(depth); z += 1) {
      for (let x = Math.floor(-width); x <= Math.ceil(width); x += 1) {
        const nx = x / width;
        const nz = z / depth;
        if (nx * nx * 0.7 + nz * nz > 1) continue;
        const inV = z >= 3 && Math.abs(x) < 2 + (1 - t) * 3.2;
        if (inV && y < 8) continue;
        voxels.push({ x, y, z, color: y <= 1 ? HIJAB_RIM : HIJAB });
      }
    }
  }

  return solid(voxels);
}

export function buildTorso() {
  const torso = box(-15, 0, -8, 30, 30, 16, BLAZER);
  const shirt = box(-5, 8, 6, 10, 16, 2, INNER);
  const lapels = mergeVoxels(
    box(-10, 14, 6, 6, 16, 2, LAPEL),
    box(4, 14, 6, 6, 16, 2, LAPEL),
    box(-2, 20, 7, 4, 8, 2, INNER),
  );
  return solid(mergeVoxels(torso, shirt, lapels));
}

export function buildUpperArm() {
  return solid(sleeve(box(-4, -20, -4, 8, 20, 8, BLAZER), SLEEVE_EDGE));
}

export function buildForearm() {
  return solid(sleeve(box(-4, -4, 0, 8, 8, 18, BLAZER), SLEEVE_EDGE));
}

export function buildHand() {
  return solid(
    mergeVoxels(
      box(-4, -2, 0, 8, 4, 6, SKIN),
      box(-3, -2, 6, 2, 2, 3, SKIN),
      box(-1, -2, 6, 2, 2, 3, SKIN),
      box(1, -2, 6, 2, 2, 3, SKIN),
    ),
  );
}

export function buildThigh() {
  return solid(box(-5, 0, 0, 10, 8, 24, TROUSER));
}

export function buildShin() {
  return solid(box(-5, 0, -5, 10, 24, 10, TROUSER));
}

export function buildShoe() {
  return solid(box(-5, 0, -4, 10, 6, 14, SHOE));
}
