import { box, finishModel, mergeVoxels, shade, type Voxel } from "../engine";

const BLACK = "#1E1E1E";
const KEYS = "#2C2C2C";
const RED = "#D32F2F";
const SCREEN = "#D7E6F2";

function screenVoxel(voxel: Voxel): Voxel {
  return {
    ...voxel,
    color: SCREEN,
    emissive: SCREEN,
    emissiveIntensity: 0.85,
  };
}

export function buildLaptop() {
  // Camera is on +z, sofa is on -z.
  // Hinge sits on the camera-facing edge. The base runs toward the sofa.
  // The lid rises from the hinge and tilts back toward the sofa at ~105°.
  const hingeZ = 5;
  const base = mergeVoxels(
    box(-8, 0, hingeZ - 10, 16, 1, 10, BLACK),
    box(-7, 1, hingeZ - 8, 14, 1, 7, KEYS),
    box(-2, 1, hingeZ - 9, 4, 1, 2, shade(BLACK, 0.12)),
  );

  const lid: Voxel[] = [];
  const hingeY = 1;
  const open = (105 * Math.PI) / 180;
  const sin = Math.sin(open);
  const cos = Math.cos(open);

  for (let row = 0; row < 12; row += 1) {
    const y = Math.round(hingeY + row * sin);
    // cos(105°) is negative, so z decreases toward the sofa.
    const z = Math.round(hingeZ + row * cos);
    lid.push(...box(-8, y, z, 16, 1, 3, BLACK));
    if (row >= 1 && row <= 10) {
      lid.push(...box(-6, y, z - 1, 12, 1, 1, SCREEN).map(screenVoxel));
    }
  }

  const topY = Math.round(hingeY + 10 * sin);
  const topZ = Math.round(hingeZ + 10 * cos);
  const logo = box(5, topY, topZ + 3, 2, 2, 1, RED);

  return finishModel(mergeVoxels(base, lid, logo));
}
