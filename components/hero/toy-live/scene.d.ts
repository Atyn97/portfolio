import type { ToyLoaderController } from "./toy-loader";

export type SpeechAnchor = {
  x: number;
  y: number;
  visible: boolean;
};

export type ScreenRect = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};

export type ToyLiveScene = {
  destroy: () => void;
  projectSpeechAnchor: () => SpeechAnchor | null;
  projectHeadlineRect: () => ScreenRect | null;
  cubeMoved: () => boolean;
  projectCatAnchor: (
    cat: "waffle" | "cookie" | "tiramisu",
  ) => SpeechAnchor | null;
};

export function init(
  canvas: HTMLCanvasElement,
  loader?: ToyLoaderController | null,
): ToyLiveScene;
