import { cylinder, finishModel, mergeVoxels } from "../engine";

const WEAVE = "#C4453A";
const RING = "#9A322C";

export function buildRug() {
  return finishModel(
    mergeVoxels(
      cylinder(0, 0, 0, 50, 3, WEAVE),
      cylinder(0, 2, 0, 40, 1, RING),
      cylinder(0, 2, 0, 30, 1, WEAVE),
      cylinder(0, 2, 0, 20, 1, RING),
      cylinder(0, 2, 0, 10, 1, WEAVE),
    ),
  );
}
