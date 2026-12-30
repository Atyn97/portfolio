import {
  box,
  ellipsoid,
  finishModel,
  mergeVoxels,
  type Voxel,
} from "../engine";

const FUR = "#E08A3C";
const FUR_DARK = "#C56E2A";
const STRIPE = "#B85E22";
const EAR = "#F0B080";
const NOSE = "#E8A0A0";
const EYE = "#3B2A20";

function withStripes(voxels: Voxel[]) {
  return voxels.map((voxel) =>
    Math.abs(voxel.x) % 5 <= 1 && voxel.y >= 6
      ? { ...voxel, color: STRIPE }
      : voxel,
  );
}

export function buildGingerCat() {
  const body = withStripes(ellipsoid(0, 7, 1, 11, 6.2, 8.5, FUR));
  const head = ellipsoid(0, 12.5, 8, 6.4, 5.6, 5.8, FUR);
  const ears = mergeVoxels(
    box(-5, 16, 8, 3, 4, 3, FUR_DARK),
    box(3, 16, 8, 3, 4, 3, FUR_DARK),
    box(-4, 17, 9, 1, 2, 1, EAR),
    box(4, 17, 9, 1, 2, 1, EAR),
  );
  const face: Voxel[] = [
    ...box(-3, 12, 13, 2, 1, 1, EYE),
    ...box(2, 12, 13, 2, 1, 1, EYE),
    { x: 0, y: 10, z: 13, color: NOSE },
    { x: -1, y: 9, z: 13, color: FUR_DARK },
    { x: 1, y: 9, z: 13, color: FUR_DARK },
  ];
  const paws = mergeVoxels(
    ellipsoid(-4, 2, 8, 2.6, 1.8, 2.8, FUR),
    ellipsoid(4, 2, 8, 2.6, 1.8, 2.8, FUR),
  );
  const tail = ellipsoid(9, 6, -3, 2.4, 2.2, 6.5, FUR_DARK);

  return finishModel(mergeVoxels(body, head, ears, face, paws, tail), {
    twoTone: false,
  });
}
