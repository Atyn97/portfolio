"use client";

import { useEffect, useRef } from "react";
import { startSpeechBubble } from "./speechBubble";

export default function ToyLiveHero() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let destroy: (() => void) | undefined;
    let stopSpeech: (() => void) | undefined;

    const start = async () => {
      try {
        await document.fonts.ready;
      } catch {
        /* fonts are optional for the scene */
      }
      if (cancelled || !canvasRef.current) return;

      try {
        const { init } = await import("./scene");
        if (cancelled || !canvasRef.current) return;
        const scene = init(canvasRef.current);
        destroy = scene.destroy;
        if (cancelled) {
          destroy();
          destroy = undefined;
          return;
        }
        document.body.classList.remove("no-gl");
        if (bubbleRef.current) {
          stopSpeech = startSpeechBubble(bubbleRef.current, scene);
        }
      } catch (e) {
        console.error(e);
        if (!cancelled) document.body.classList.add("no-gl");
      }
    };

    start();

    return () => {
      cancelled = true;
      stopSpeech?.();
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
          <span className="toy-speech-text">You can pet the cats, they won&apos;t bite! 🐾</span>
          <span className="toy-speech-tail" aria-hidden="true" />
        </div>
      </div>
    </>
  );
}
