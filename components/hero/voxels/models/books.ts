import { box, finishModel, mergeVoxels, shade } from "../engine";

export function buildBooks() {
  return finishModel(
    mergeVoxels(
      box(0, 0, 0, 14, 3, 10, "#6E7F5B"),
      box(1, 1, 1, 12, 1, 8, shade("#6E7F5B", 0.12)),
      box(2, 3, -1, 14, 3, 10, "#E8D8C0"),
      box(3, 4, 0, 12, 1, 8, shade("#E8D8C0", -0.08)),
      box(-1, 6, 1, 14, 3, 10, "#A0523A"),
      box(0, 7, 2, 12, 1, 8, shade("#A0523A", -0.08)),
    ),
  );
}
