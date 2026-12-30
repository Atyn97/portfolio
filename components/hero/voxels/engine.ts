export const VOXEL_SIZE = 0.02;

export type Voxel = {
  x: number;
  y: number;
  z: number;
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
};

const NEIGHBORS: ReadonlyArray<readonly [number, number, number]> = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

function key(x: number, y: number, z: number) {
  return `${x},${y},${z}`;
}

function parseHex(color: string) {
  const hex = color.replace("#", "");
  const value = Number.parseInt(hex, 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

function toHex(r: number, g: number, b: number) {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("")}`;
}

/** Lighten (positive) or darken (negative) a hex colour. Amount is roughly -1..1. */
export function shade(color: string, amount: number) {
  const { r, g, b } = parseHex(color);
  const factor = 1 + amount;
  return toHex(r * factor, g * factor, b * factor);
}

export function box(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
): Voxel[] {
  const voxels: Voxel[] = [];
  const x0 = Math.round(x);
  const y0 = Math.round(y);
  const z0 = Math.round(z);
  const x1 = x0 + Math.max(1, Math.round(w));
  const y1 = y0 + Math.max(1, Math.round(h));
  const z1 = z0 + Math.max(1, Math.round(d));

  for (let iy = y0; iy < y1; iy += 1) {
    for (let iz = z0; iz < z1; iz += 1) {
      for (let ix = x0; ix < x1; ix += 1) {
        voxels.push({ x: ix, y: iy, z: iz, color });
      }
    }
  }

  return voxels;
}

export function roundedBox(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  radius: number,
  color: string,
): Voxel[] {
  const voxels: Voxel[] = [];
  const x0 = Math.round(x);
  const y0 = Math.round(y);
  const z0 = Math.round(z);
  const x1 = x0 + Math.max(1, Math.round(w));
  const y1 = y0 + Math.max(1, Math.round(h));
  const z1 = z0 + Math.max(1, Math.round(d));
  const r = Math.max(0, radius);

  for (let iy = y0; iy < y1; iy += 1) {
    for (let iz = z0; iz < z1; iz += 1) {
      for (let ix = x0; ix < x1; ix += 1) {
        const dx = ix < x0 + r ? x0 + r - ix : ix > x1 - 1 - r ? ix - (x1 - 1 - r) : 0;
        const dy = iy < y0 + r ? y0 + r - iy : iy > y1 - 1 - r ? iy - (y1 - 1 - r) : 0;
        const dz = iz < z0 + r ? z0 + r - iz : iz > z1 - 1 - r ? iz - (z1 - 1 - r) : 0;
        if (dx * dx + dy * dy + dz * dz <= r * r + 0.25) {
          voxels.push({ x: ix, y: iy, z: iz, color });
        }
      }
    }
  }

  return voxels;
}

export function ellipsoid(
  cx: number,
  cy: number,
  cz: number,
  rx: number,
  ry: number,
  rz: number,
  color: string,
): Voxel[] {
  const voxels: Voxel[] = [];
  const minX = Math.floor(cx - rx);
  const maxX = Math.ceil(cx + rx);
  const minY = Math.floor(cy - ry);
  const maxY = Math.ceil(cy + ry);
  const minZ = Math.floor(cz - rz);
  const maxZ = Math.ceil(cz + rz);
  const rx2 = Math.max(rx, 0.5) ** 2;
  const ry2 = Math.max(ry, 0.5) ** 2;
  const rz2 = Math.max(rz, 0.5) ** 2;

  for (let y = minY; y <= maxY; y += 1) {
    for (let z = minZ; z <= maxZ; z += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const dx = (x - cx) ** 2 / rx2;
        const dy = (y - cy) ** 2 / ry2;
        const dz = (z - cz) ** 2 / rz2;
        if (dx + dy + dz <= 1) {
          voxels.push({ x, y, z, color });
        }
      }
    }
  }

  return voxels;
}

export function cylinder(
  cx: number,
  cy: number,
  cz: number,
  r: number,
  h: number,
  color: string,
): Voxel[] {
  const voxels: Voxel[] = [];
  const radius = Math.max(r, 0.5);
  const height = Math.max(1, Math.round(h));
  const y0 = Math.round(cy);
  const minX = Math.floor(cx - radius);
  const maxX = Math.ceil(cx + radius);
  const minZ = Math.floor(cz - radius);
  const maxZ = Math.ceil(cz + radius);
  const r2 = radius * radius;

  for (let y = y0; y < y0 + height; y += 1) {
    for (let z = minZ; z <= maxZ; z += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const dx = x - cx;
        const dz = z - cz;
        if (dx * dx + dz * dz <= r2) {
          voxels.push({ x, y, z, color });
        }
      }
    }
  }

  return voxels;
}

export function mergeVoxels(...groups: Voxel[][]): Voxel[] {
  const map = new Map<string, Voxel>();
  for (const group of groups) {
    for (const voxel of group) {
      map.set(key(voxel.x, voxel.y, voxel.z), voxel);
    }
  }
  return [...map.values()];
}

export function applyTwoTone(voxels: Voxel[]): Voxel[] {
  const occupied = new Set(voxels.map((v) => key(v.x, v.y, v.z)));

  return voxels.map((voxel) => {
    const openTop = !occupied.has(key(voxel.x, voxel.y + 1, voxel.z));
    const openBottom = !occupied.has(key(voxel.x, voxel.y - 1, voxel.z));
    if (voxel.emissive) return voxel;
    if (openTop) return { ...voxel, color: shade(voxel.color, 0.08) };
    if (openBottom) return { ...voxel, color: shade(voxel.color, -0.14) };
    const openSide = NEIGHBORS.some(
      ([dx, dy, dz]) =>
        dy === 0 && !occupied.has(key(voxel.x + dx, voxel.y + dy, voxel.z + dz)),
    );
    if (openSide) return { ...voxel, color: shade(voxel.color, -0.04) };
    return voxel;
  });
}

export function cullInterior(voxels: Voxel[]): Voxel[] {
  const occupied = new Set(voxels.map((v) => key(v.x, v.y, v.z)));

  return voxels.filter((voxel) =>
    NEIGHBORS.some(
      ([dx, dy, dz]) =>
        !occupied.has(key(voxel.x + dx, voxel.y + dy, voxel.z + dz)),
    ),
  );
}

export function finishModel(
  voxels: Voxel[],
  options?: { twoTone?: boolean },
): Voxel[] {
  const merged = mergeVoxels(voxels);
  const shaded = options?.twoTone === false ? merged : applyTwoTone(merged);
  return cullInterior(shaded);
}
