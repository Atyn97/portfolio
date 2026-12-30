import {
  box,
  cylinder,
  finishModel,
  mergeVoxels,
  type Voxel,
} from "../engine";

const POT = "#B8653F";
const LEAF = "#6F8F4E";
const LEAF_DARK = "#5C7A3F";
const MIDRIB = "#8AAB62";
const SOIL = "#4A3424";

function paddleLeaf(
  ox: number,
  oy: number,
  oz: number,
  dirX: number,
  dirZ: number,
  length: number,
  width: number,
  color: string,
): Voxel[] {
  const voxels: Voxel[] = [];
  const len = Math.max(dirX * dirX + dirZ * dirZ, 0.001);
  const nx = dirX / Math.sqrt(len);
  const nz = dirZ / Math.sqrt(len);
  const px = -nz;
  const pz = nx;

  for (let i = 0; i < length; i += 1) {
    const t = i / Math.max(1, length - 1);
    const profile = Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.86)) ** 0.75;
    const halfW = Math.max(1, Math.round((width / 2) * profile));
    const y = Math.round(oy + i * 0.85 - t * t * 3.2);
    const cx = ox + nx * i * 0.72;
    const cz = oz + nz * i * 0.72;

    for (let w = -halfW; w <= halfW; w += 1) {
      voxels.push({
        x: Math.round(cx + px * w),
        y,
        z: Math.round(cz + pz * w),
        color: w === 0 ? MIDRIB : color,
      });
    }
  }

  return voxels;
}

export function buildPlant() {
  const pot = mergeVoxels(
    cylinder(0, 0, 0, 13.2, 22, POT),
    cylinder(0, 20, 0, 14.8, 4, POT),
    cylinder(0, 22, 0, 11.6, 2, SOIL),
  );

  const stems = mergeVoxels(
    box(-2, 22, -2, 4, 16, 4, LEAF_DARK),
    box(-4, 34, 0, 4, 8, 4, LEAF_DARK),
    box(2, 34, 0, 4, 8, 4, LEAF_DARK),
  );

  const leaves = mergeVoxels(
    paddleLeaf(0, 40, 0, 0.15, 1, 26, 10, LEAF),
    paddleLeaf(-2, 36, 0, -1, 0.35, 24, 12, LEAF_DARK),
    paddleLeaf(2, 36, 0, 1, 0.35, 24, 12, LEAF),
    paddleLeaf(-2, 32, 2, -0.85, 0.7, 22, 10, LEAF),
    paddleLeaf(2, 32, 2, 0.85, 0.7, 22, 10, LEAF_DARK),
    paddleLeaf(0, 30, 2, 0.1, 1.1, 20, 10, LEAF_DARK),
  );

  return finishModel(mergeVoxels(pot, stems, leaves), { twoTone: false });
}
