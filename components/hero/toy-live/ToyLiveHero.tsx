"use client";

import { useEffect, useRef } from "react";
import { startCatNames } from "./catNames";
import { refreshToySoundUi, startToySound, toggleToySound } from "./sound";
import { startSpeechBubble } from "./speechBubble";
import { waitForToyLoader, waitForToyLoaderGone } from "./toy-loader";

function hideCanvasIfFallback(canvas: HTMLCanvasElement | null) {
  if (canvas && document.body.classList.contains("no-gl")) {
    canvas.style.visibility = "hidden";
  }
}

function waitForHeroVisible(signal: AbortSignal) {
  if (!document.body.classList.contains("no-gl")) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const finish = () => {
      observer.disconnect();
      signal.removeEventListener("abort", finish);
      resolve();
    };
    const observer = new MutationObserver(() => {
      if (signal.aborted || !document.body.classList.contains("no-gl")) finish();
    });
    observer.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    signal.addEventListener("abort", finish);
  });
}

export default function ToyLiveHero() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let destroy: (() => void) | undefined;
    let stopSpeech: (() => void) | undefined;
    let stopNames: (() => void) | undefined;
    const stopSound = startToySound();
    const speechAbort = new AbortController();

    const start = async () => {
      try {
        const loader = await waitForToyLoader();
        if (cancelled) return;
        await loader?.beforeLoad;
        if (cancelled) return;
        await loader?.gate(650);
        if (cancelled) return;

        const { init } = await import("./scene");
        if (cancelled || !canvasRef.current) return;
        loader?.set("modules", 1);
        await loader?.gate();
        if (cancelled || !canvasRef.current) return;

        try {
          await (loader ? loader.webFonts : document.fonts.ready);
        } catch {
          /* fonts are optional for the scene */
        }
        if (cancelled || !canvasRef.current) return;

        const scene = init(canvasRef.current, loader);
        destroy = scene.destroy;
        if (cancelled) {
          destroy();
          destroy = undefined;
          return;
        }
        hideCanvasIfFallback(canvasRef.current);
        stopNames = startCatNames(scene);
        await waitForToyLoaderGone();
        if (cancelled) return;
        refreshToySoundUi();
        await waitForHeroVisible(speechAbort.signal);
        if (cancelled || !bubbleRef.current) return;
        stopSpeech = startSpeechBubble(bubbleRef.current, scene);
      } catch (e) {
        console.error(e);
        if (!cancelled) {
          document.body.classList.add("no-gl");
          hideCanvasIfFallback(canvasRef.current);
          const loader = await waitForToyLoader();
          loader?.fail();
        }
      }
    };

    start();

    return () => {
      cancelled = true;
      speechAbort.abort();
      stopSpeech?.();
      stopNames?.();
      stopSound();
      destroy?.();
    };
  }, []);

  return (
    <>
      <canvas
        id="gl"
        ref={canvasRef}
        aria-label="Toy-style desk scene: Fatin in a hijab at her desk, coding on live monitors, with a sleeping ginger cat"
        role="img"
      />
      <div
        ref={bubbleRef}
        className="toy-speech"
        aria-live="polite"
        hidden
      >
        <div className="toy-speech-inner">
          <span className="toy-speech-slab" aria-hidden="true">
            <span className="toy-speech-tail-edge" />
            <span className="toy-speech-face" />
            <span className="toy-speech-tail" />
          </span>
          <span className="toy-speech-text">You can pet the cats, they won&apos;t bite! 🐾</span>
        </div>
      </div>
      <button
        type="button"
        className="toy-sound-toggle"
        aria-pressed="false"
        aria-label="Turn sound on"
        onClick={() => {
          void toggleToySound();
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path className="toy-sound-wave" d="M4.5 9.5h3.2L12 6.2v11.6L7.7 14.5H4.5z" />
          <path className="toy-sound-on" d="M15.2 9.1a3.4 3.4 0 0 1 0 5.8" />
          <path className="toy-sound-off" d="M15.1 9.2 19 13.1M19 9.2l-3.9 3.9" />
        </svg>
      </button>
    </>
  );
}
