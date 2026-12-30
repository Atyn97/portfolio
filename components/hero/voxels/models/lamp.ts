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
  const height = 40;
  const y0 = 84;

  for (let i = 0; i < height; i += 1) {
    const t = i / (height - 1);
    const radius = 17.2 - t * 7.2;
    const y = y0 + i;
    const ring = cylinder(0, y, 0, radius, 1, SHADE);
    const innerR = Math.max(1.2, radius - 2.4);
    const inner = cylinder(0, y, 0, innerR, 1, SHADE);
    const innerKeys = new Set(inner.map((v) => `${v.x},${v.y},${v.z}`));
    const bottomRim = i <= 4;

    for (const voxel of ring) {
      const key = `${voxel.x},${voxel.y},${voxel.z}`;
      if (innerKeys.has(key) && i < height - 1) continue;
      voxels.push(bottomRim ? glowVoxel(voxel) : voxel);
    }

    if (i < height - 1) {
      for (const voxel of inner) {
        const dx = voxel.x;
        const dz = voxel.z;
        if (dx * dx + dz * dz >= (innerR - 2.3) ** 2) {
          voxels.push(glowVoxel(voxel));
        }
      }
    }
  }

  return voxels;
}

export function buildLamp() {
  const base = cylinder(0, 0, 0, 6.4, 4, WOOD);
  const pole = cylinder(0, 4, 0, 2, 80, WOOD);
  return finishModel(mergeVoxels(base, pole, taperedShade()));
}
