import { cylinder, finishModel, mergeVoxels } from "../engine";

const WEAVE = "#7E4A3C";
const RING = "#5C332A";

export function buildRug() {
  return finishModel(
    mergeVoxels(
      cylinder(0, 0, 0, 100, 6, WEAVE),
      cylinder(0, 4, 0, 80, 2, RING),
      cylinder(0, 4, 0, 60, 2, WEAVE),
      cylinder(0, 4, 0, 40, 2, RING),
      cylinder(0, 4, 0, 20, 2, WEAVE),
    ),
  );
}
