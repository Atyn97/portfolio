import { box, cylinder, finishModel, mergeVoxels } from "../engine";

const CREAM = "#EFE3D0";
const COFFEE = "#3B2416";

export function buildCup() {
  return finishModel(
    mergeVoxels(
      cylinder(0, 0, 0, 6.4, 12, CREAM),
      cylinder(0, 10, 0, 5.0, 2, COFFEE),
      box(6, 4, -2, 4, 6, 4, CREAM),
      box(8, 4, -2, 2, 6, 4, CREAM),
    ),
  );
}
