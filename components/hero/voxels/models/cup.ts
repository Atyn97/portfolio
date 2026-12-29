import { box, cylinder, finishModel, mergeVoxels } from "../engine";

const CREAM = "#EFE3D0";
const COFFEE = "#3B2416";

export function buildCup() {
  return finishModel(
    mergeVoxels(
      cylinder(0, 0, 0, 3.2, 6, CREAM),
      cylinder(0, 5, 0, 2.5, 1, COFFEE),
      box(3, 2, -1, 2, 3, 2, CREAM),
      box(4, 2, -1, 1, 3, 2, CREAM),
    ),
  );
}
