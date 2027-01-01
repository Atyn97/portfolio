"use client";

import Image from "next/image";
import { useEffect, useId, useState } from "react";
import type { WorkImage } from "@/lib/content";
import { workImageSize } from "@/lib/work-images";

type CaseStudyScreensProps = {
  screenshots: WorkImage[];
};

export default function CaseStudyScreens({
  screenshots,
}: CaseStudyScreensProps) {
  const [active, setActive] = useState<WorkImage | null>(null);
  const titleId = useId();
  const activeSize = active ? workImageSize(active.src) : null;

  useEffect(() => {
    if (!active) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActive(null);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [active]);

  return (
    <>
      <section className="case-screens" aria-labelledby={titleId}>
        <h2 id={titleId}>Screens</h2>
        <div className="case-screens-grid">
          {screenshots.map((shot) => {
            const size = workImageSize(shot.src);
            const isTall = size.height > size.width;
            return (
              <figure
                key={shot.src}
                className={`case-screen${isTall ? " case-screen-tall" : ""}`}
              >
                <button
                  type="button"
                  className="case-screen-btn"
                  onClick={() => setActive(shot)}
                  aria-label={`View larger: ${shot.alt}`}
                >
                  <span
                    className="case-screen-frame"
                    style={{
                      aspectRatio: isTall
                        ? `${size.width} / ${size.height}`
                        : "1600 / 893",
                    }}
                  >
                    <Image
                      src={shot.src}
                      alt={shot.alt}
                      width={size.width}
                      height={size.height}
                      sizes="(max-width: 720px) 100vw, 45vw"
                      className={
                        isTall
                          ? "case-media-img case-media-contain"
                          : "case-media-img case-media-cover"
                      }
                      loading="lazy"
                    />
                  </span>
                </button>
                {shot.caption ? (
                  <figcaption>{shot.caption}</figcaption>
                ) : null}
              </figure>
            );
          })}
        </div>
      </section>

      {active && activeSize ? (
        <div
          className="case-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={active.alt}
          onClick={() => setActive(null)}
        >
          <button
            type="button"
            className="case-lightbox-close"
            aria-label="Close screenshot"
            onClick={() => setActive(null)}
          >
            ×
          </button>
          <div
            className="case-lightbox-inner"
            onClick={(event) => event.stopPropagation()}
          >
            <Image
              src={active.src}
              alt={active.alt}
              width={activeSize.width}
              height={activeSize.height}
              sizes="100vw"
              className="case-lightbox-img"
              loading="eager"
            />
            {active.caption ? <p>{active.caption}</p> : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
