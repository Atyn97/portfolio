/** Intrinsic sizes for case-study screenshots under public/work/. */
export function workImageSize(src: string): { width: number; height: number } {
  if (src.includes("kicopro-app-diagram")) {
    return { width: 1600, height: 1846 };
  }
  if (src.includes("kicopro-app-")) {
    return { width: 1600, height: 893 };
  }
  return { width: 1440, height: 900 };
}

export function pickFinalBuildShot<T extends { src: string }>(
  screenshots: T[] | undefined,
): T | undefined {
  if (!screenshots?.length) return undefined;
  return (
    screenshots.find((shot) => shot.src.includes("kicopro-app-chat")) ??
    screenshots[0]
  );
}

export const FIGMA_FINAL_BUILD_CAPTION =
  "The live KICoPro app, building a process from a plain-language description.";
