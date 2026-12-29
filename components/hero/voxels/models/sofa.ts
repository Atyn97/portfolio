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
  const halfW = 6.4;
  const halfH = 5.2;
  const halfD = 1.7;

  for (let y = Math.round(cy - halfH); y <= Math.round(cy + halfH); y += 1) {
    for (let z = Math.round(cz - halfD - 2); z <= Math.round(cz + halfD); z += 1) {
      for (let x = Math.round(cx - halfW); x <= Math.round(cx + halfW); x += 1) {
        const nx = (x - cx) / halfW;
        const ny = (y - cy) / halfH;
        const lean = (y - (cy - halfH)) * 0.18;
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
  const halfW = 25;
  const baseTop = 29;
  const crown = 6;

  for (let x = -halfW; x <= halfW; x += 1) {
    const nx = x / halfW;
    const arch = Math.sqrt(Math.max(0, 1 - nx * nx));
    const top = baseTop + Math.round(crown * arch);
    for (let y = 16; y <= top; y += 1) {
      for (let z = -15; z <= -10; z += 1) {
        voxels.push({ x, y, z, color: CARAMEL });
      }
    }
  }

  return voxels;
}

export function buildSofa() {
  const body = mergeVoxels(
    box(-27, 2, -14, 54, 5, 28, UNDERSIDE),
    box(-23, 7, -12, 46, 8, 24, CARAMEL),
    box(-22, 14, -11, 44, 4, 22, shade(CARAMEL, 0.05)),
    roundedBackrest(),
    box(-29, 7, -14, 7, 15, 28, CARAMEL),
    cylinder(-25.5, 20, 0, 4.6, 3, CARAMEL),
    ellipsoid(-25.5, 22.5, 0, 4.8, 3.4, 13.2, CARAMEL),
    box(22, 7, -14, 7, 15, 28, CARAMEL),
    cylinder(25.5, 20, 0, 4.6, 3, CARAMEL),
    ellipsoid(25.5, 22.5, 0, 4.8, 3.4, 13.2, CARAMEL),
    cylinder(-23, 0, 10, 1.7, 3, UNDERSIDE),
    cylinder(23, 0, 10, 1.7, 3, UNDERSIDE),
    cylinder(-23, 0, -10, 1.7, 3, UNDERSIDE),
    cylinder(23, 0, -10, 1.7, 3, UNDERSIDE),
  );

  const cushions = mergeVoxels(
    roundedSquareCushion(-10, 22, -8.4),
    roundedSquareCushion(10, 22, -8.4),
  );

  return finishModel(mergeVoxels(body, cushions));
}
