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
  const hingeZ = 10;
  const base = mergeVoxels(
    box(-16, 0, hingeZ - 20, 32, 2, 20, BLACK),
    box(-14, 2, hingeZ - 16, 28, 2, 14, KEYS),
    box(-4, 2, hingeZ - 18, 8, 2, 4, shade(BLACK, 0.12)),
  );

  const lid: Voxel[] = [];
  const hingeY = 2;
  const open = (105 * Math.PI) / 180;
  const sin = Math.sin(open);
  const cos = Math.cos(open);

  for (let row = 0; row < 24; row += 1) {
    const y = Math.round(hingeY + row * sin);
    const z = Math.round(hingeZ + row * cos);
    lid.push(...box(-16, y, z, 32, 2, 4, BLACK));
    if (row >= 2 && row <= 20) {
      lid.push(...box(-12, y, z - 2, 24, 2, 2, SCREEN).map(screenVoxel));
    }
  }

  const topY = Math.round(hingeY + 20 * sin);
  const topZ = Math.round(hingeZ + 20 * cos);
  const logo = box(10, topY, topZ + 6, 4, 4, 2, RED);

  return finishModel(mergeVoxels(base, lid, logo));
}
