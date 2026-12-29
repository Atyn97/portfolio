import { cylinder, finishModel, mergeVoxels, shade } from "../engine";

const WOOD = "#9A6B47";

export function buildTable() {
  return finishModel(
    mergeVoxels(
      cylinder(0, 13, 0, 15, 2, WOOD),
      cylinder(0, 12, 0, 15.4, 1, shade(WOOD, -0.08)),
      cylinder(-7, 0, 6, 1.5, 13, WOOD),
      cylinder(8, 0, 5, 1.5, 13, WOOD),
      cylinder(0, 0, -8, 1.5, 13, WOOD),
    ),
  );
}
