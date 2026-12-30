"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import {
  createToyLoader,
  markToyLoaderFinished,
  registerToyLoader,
  unregisterToyLoader,
} from "./toy-loader";
import { refreshToySoundUi, startToySound } from "./sound";
import "./loader.css";
import "./toy-live-hero.css";

preload("/loader-assets/bed.webp", {
  as: "image",
  type: "image/webp",
  fetchPriority: "high",
});
preload("/loader-assets/cat-sleeping.webp", {
  as: "image",
  type: "image/webp",
  fetchPriority: "high",
});

function resetLoaderRoot(root: HTMLElement) {
  root.classList.remove("toy-loader--leaving", "toy-loader--awake", "toy-loader--choose");
  root.removeAttribute("aria-hidden");
  const bar = root.querySelector('[role="progressbar"]');
  const fill = root.querySelector(".tl-fill");
  const percent = root.querySelector(".tl-percent");
  if (bar instanceof HTMLElement) {
    bar.setAttribute("aria-valuenow", "0");
    bar.setAttribute("aria-valuetext", "0% loaded");
    delete bar.dataset.initialized;
  }
  if (fill instanceof HTMLElement) fill.style.width = "0%";
  if (percent instanceof HTMLElement) percent.textContent = "0%";
}

export default function ToyLoader() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    resetLoaderRoot(root);
    const stopSound = startToySound();
    const controller = createToyLoader(root, () => {
      markToyLoaderFinished();
      setVisible(false);
      refreshToySoundUi();
    });
    registerToyLoader(controller);
    return () => {
      controller.dispose();
      unregisterToyLoader(controller);
      stopSound();
      refreshToySoundUi();
      requestAnimationFrame(() => refreshToySoundUi());
    };
  }, []);

  if (!visible) return null;

  return (
    <>
      <noscript>
        <style>{`#toy-loader{display:none}`}</style>
      </noscript>
      <div id="toy-loader" ref={rootRef}>
        <div className="tl-content">
          <div className="tl-art" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="tl-bed"
              src="/loader-assets/bed.webp"
              width={828}
              height={476}
              alt=""
              fetchPriority="high"
            />
            <div className="tl-cat">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="tl-sleeping"
                src="/loader-assets/cat-sleeping.webp"
                width={828}
                height={476}
                alt=""
                fetchPriority="high"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="tl-eyes"
                src="/loader-assets/cat-awake-eyes.webp"
                alt=""
              />
            </div>
            <div className="tl-z">
              <span>z</span>
              <span>z</span>
              <span>z</span>
            </div>
          </div>
          <div className="tl-progress">
            <div className="tl-percent" aria-hidden="true">
              0%
            </div>
            <div
              className="tl-track"
              role="progressbar"
              aria-label="Loading the portfolio"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={0}
            >
              <div className="tl-fill" />
            </div>
            <p className="tl-message">Shh, the cat is sleeping…</p>
            <div className="tl-enter">
              <button type="button" className="tl-enter-sound">
                Enter with sound
              </button>
              <button type="button" className="tl-enter-quiet">
                Enter quietly
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
