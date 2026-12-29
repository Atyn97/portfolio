import { cylinder, finishModel, mergeVoxels, type Voxel } from "../engine";

const WOOD = "#7A4E2E";
const SHADE = "#F4E3C3";
const GLOW = "#FFE3B0";
const GLOW_INTENSITY = 2.5;

function glowVoxel(voxel: Voxel): Voxel {
  return {
    ...voxel,
    color: GLOW,
    emissive: GLOW,
    emissiveIntensity: GLOW_INTENSITY,
  };
}

function taperedShade(): Voxel[] {
  const voxels: Voxel[] = [];
  const height = 20;
  const y0 = 42;

  for (let i = 0; i < height; i += 1) {
    const t = i / (height - 1);
    const radius = 8.6 - t * 3.6;
    const y = y0 + i;
    const ring = cylinder(0, y, 0, radius, 1, SHADE);
    const innerR = Math.max(0.6, radius - 1.2);
    const inner = cylinder(0, y, 0, innerR, 1, SHADE);
    const innerKeys = new Set(inner.map((v) => `${v.x},${v.y},${v.z}`));
    const bottomRim = i <= 2;

    for (const voxel of ring) {
      const key = `${voxel.x},${voxel.y},${voxel.z}`;
      if (innerKeys.has(key) && i < height - 1) continue;
      voxels.push(bottomRim ? glowVoxel(voxel) : voxel);
    }

    // Inner faces of the drum, including the lower rim.
    if (i < height - 1) {
      for (const voxel of inner) {
        const dx = voxel.x;
        const dz = voxel.z;
        if (dx * dx + dz * dz >= (innerR - 1.15) ** 2) {
          voxels.push(glowVoxel(voxel));
        }
      }
    }
  }

  return voxels;
}

export function buildLamp() {
  const base = cylinder(0, 0, 0, 3.2, 2, WOOD);
  const pole = cylinder(0, 2, 0, 1, 40, WOOD);
  return finishModel(mergeVoxels(base, pole, taperedShade()));
}
