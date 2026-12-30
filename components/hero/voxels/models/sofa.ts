import {
  box,
  cylinder,
  ellipsoid,
  finishModel,
  mergeVoxels,
  shade,
  type Voxel,
} from "../engine";

const CARAMEL = "#B9835A";
const UNDERSIDE = "#9C6B47";
const CREAM = "#EAD7BC";

function roundedSquareCushion(cx: number, cy: number, cz: number): Voxel[] {
  const voxels: Voxel[] = [];
  const halfW = 12.8;
  const halfH = 10.4;
  const halfD = 3.4;

  for (let y = Math.round(cy - halfH); y <= Math.round(cy + halfH); y += 1) {
    for (let z = Math.round(cz - halfD - 4); z <= Math.round(cz + halfD); z += 1) {
      for (let x = Math.round(cx - halfW); x <= Math.round(cx + halfW); x += 1) {
        const nx = (x - cx) / halfW;
        const ny = (y - cy) / halfH;
        const lean = (y - (cy - halfH)) * 0.09;
        const nz = (z - (cz - lean)) / halfD;
        const corner =
          Math.max(0, Math.abs(nx) - 0.72) ** 2 +
          Math.max(0, Math.abs(ny) - 0.72) ** 2;
        if (nx * nx * 0.55 + ny * ny * 0.55 + nz * nz + corner < 1) {
          voxels.push({ x, y, z, color: CREAM });
        }
      }
    }
  }

  return voxels;
}

function roundedBackrest(): Voxel[] {
  const voxels: Voxel[] = [];
  const halfW = 50;
  const baseTop = 58;
  const crown = 12;

  for (let x = -halfW; x <= halfW; x += 1) {
    const nx = x / halfW;
    const arch = Math.sqrt(Math.max(0, 1 - nx * nx));
    const top = baseTop + Math.round(crown * arch);
    for (let y = 32; y <= top; y += 1) {
      for (let z = -30; z <= -20; z += 1) {
        voxels.push({ x, y, z, color: CARAMEL });
      }
    }
  }

  return voxels;
}

export function buildSofa() {
  const body = mergeVoxels(
    box(-54, 4, -28, 108, 10, 56, UNDERSIDE),
    box(-46, 14, -24, 92, 16, 48, CARAMEL),
    box(-44, 28, -22, 88, 8, 44, shade(CARAMEL, 0.05)),
    roundedBackrest(),
    box(-58, 14, -28, 14, 30, 56, CARAMEL),
    cylinder(-51, 40, 0, 9.2, 6, CARAMEL),
    ellipsoid(-51, 45, 0, 9.6, 6.8, 26.4, CARAMEL),
    box(44, 14, -28, 14, 30, 56, CARAMEL),
    cylinder(51, 40, 0, 9.2, 6, CARAMEL),
    ellipsoid(51, 45, 0, 9.6, 6.8, 26.4, CARAMEL),
    cylinder(-46, 0, 20, 3.4, 6, UNDERSIDE),
    cylinder(46, 0, 20, 3.4, 6, UNDERSIDE),
    cylinder(-46, 0, -20, 3.4, 6, UNDERSIDE),
    cylinder(46, 0, -20, 3.4, 6, UNDERSIDE),
  );

  const cushions = mergeVoxels(
    roundedSquareCushion(-20, 44, -16.8),
    roundedSquareCushion(20, 44, -16.8),
  );

  return finishModel(mergeVoxels(body, cushions));
}
