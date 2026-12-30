import { cylinder, finishModel, mergeVoxels, shade } from "../engine";

const WOOD = "#9A6B47";

export function buildTable() {
  return finishModel(
    mergeVoxels(
      cylinder(0, 26, 0, 30, 4, WOOD),
      cylinder(0, 24, 0, 30.8, 2, shade(WOOD, -0.08)),
      cylinder(-14, 0, 12, 3, 26, WOOD),
      cylinder(16, 0, 10, 3, 26, WOOD),
      cylinder(0, 0, -16, 3, 26, WOOD),
    ),
  );
}
