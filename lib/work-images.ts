/** Intrinsic sizes for case-study screenshots under public/work/. */
export function workImageSize(src: string): { width: number; height: number } {
  if (src.includes("kicopro-app-diagram")) {
    return { width: 1600, height: 1846 };
  }
  if (src.includes("kicopro-app-dashboard")) {
    return { width: 1440, height: 900 };
  }
  if (src.includes("kicopro-app-")) {
    return { width: 1600, height: 893 };
  }
  if (src.includes("figma-dashboard")) {
    return { width: 1430, height: 1015 };
  }
  if (src.includes("figma-chat")) {
    return { width: 1082, height: 770 };
  }
  if (src.includes("/work/tumboh/")) {
    return { width: 780, height: 1688 };
  }
  return { width: 1440, height: 900 };
}
