import { box, finishModel, mergeVoxels, shade } from "../engine";

export function buildBooks() {
  return finishModel(
    mergeVoxels(
      box(0, 0, 0, 28, 6, 20, "#6E7F5B"),
      box(2, 2, 2, 24, 2, 16, shade("#6E7F5B", 0.12)),
      box(4, 6, -2, 28, 6, 20, "#E8D8C0"),
      box(6, 8, 0, 24, 2, 16, shade("#E8D8C0", -0.08)),
      box(-2, 12, 2, 28, 6, 20, "#A0523A"),
      box(0, 14, 4, 24, 2, 16, shade("#A0523A", -0.08)),
    ),
  );
}
