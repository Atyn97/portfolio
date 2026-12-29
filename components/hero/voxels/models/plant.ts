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
    const y = Math.round(oy + i * 0.85 - t * t * 1.6);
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
    cylinder(0, 0, 0, 6.6, 11, POT),
    cylinder(0, 10, 0, 7.4, 2, POT),
    cylinder(0, 11, 0, 5.8, 1, SOIL),
  );

  const stems = mergeVoxels(
    box(-1, 11, -1, 2, 8, 2, LEAF_DARK),
    box(-2, 17, 0, 2, 4, 2, LEAF_DARK),
    box(1, 17, 0, 2, 4, 2, LEAF_DARK),
  );

  const leaves = mergeVoxels(
    paddleLeaf(0, 20, 0, 0.15, 1, 13, 5, LEAF),
    paddleLeaf(-1, 18, 0, -1, 0.35, 12, 6, LEAF_DARK),
    paddleLeaf(1, 18, 0, 1, 0.35, 12, 6, LEAF),
    paddleLeaf(-1, 16, 1, -0.85, 0.7, 11, 5, LEAF),
    paddleLeaf(1, 16, 1, 0.85, 0.7, 11, 5, LEAF_DARK),
    paddleLeaf(0, 15, 1, 0.1, 1.1, 10, 5, LEAF_DARK),
  );

  return finishModel(mergeVoxels(pot, stems, leaves), { twoTone: false });
}
