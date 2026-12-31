"use client";

import Image from "next/image";
import { useEffect, useId, useState } from "react";
import type { WorkComparison, WorkImage } from "@/lib/content";
import { workImageSize } from "@/lib/work-images";

type CaseStudyFigmaCompareProps = {
  figmaFrames?: Array<{ src: string; alt: string }>;
  comparisons: WorkComparison[];
};

function pairAspectRatio(
  left: { width: number; height: number },
  right: { width: number; height: number },
): string {
  const ratio = Math.min(left.width / left.height, right.width / right.height);
  return `${ratio}`;
}

function CompareArrow() {
  return (
    <div className="case-arrow-mid" aria-hidden="true">
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 12h14" />
        <path d="m13 6 6 6-6 6" />
      </svg>
    </div>
  );
}

function CompareImage({
  image,
  aspectRatio,
  onOpen,
}: {
  image: { src: string; alt: string };
  aspectRatio: string;
  onOpen: (image: { src: string; alt: string }) => void;
}) {
  const size = workImageSize(image.src);

  return (
    <button
      type="button"
      className="case-cmp-btn"
      onClick={() => onOpen(image)}
      aria-label={`View larger: ${image.alt}`}
      style={{ aspectRatio }}
    >
      <Image
        src={image.src}
        alt={image.alt}
        width={size.width}
        height={size.height}
        sizes="(max-width: 720px) 100vw, 40vw"
        className="case-cmp-img"
        loading="lazy"
      />
    </button>
  );
}

export default function CaseStudyFigmaCompare({
  figmaFrames,
  comparisons,
}: CaseStudyFigmaCompareProps) {
  const [active, setActive] = useState<WorkImage | null>(null);
  const titleId = useId();
  const activeSize = active ? workImageSize(active.src) : null;
  const wireframe = figmaFrames?.[0];
  const visualDesign = figmaFrames?.[1];
  const showWireframeRow = Boolean(wireframe && visualDesign);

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

  const openImage = (image: { src: string; alt: string }) => {
    setActive(image);
  };

  const wireAspect =
    wireframe && visualDesign
      ? pairAspectRatio(
          workImageSize(wireframe.src),
          workImageSize(visualDesign.src),
        )
      : "16 / 9";

  return (
    <>
      <section className="case-compare" aria-labelledby={titleId}>
        <h2 id={titleId}>Designed in Figma, built in code</h2>
        <p>
          I designed every screen in Figma first, from rough wireframes to the
          final look, then built it in Angular. Here&apos;s how the designs
          compare with the live app.
        </p>

        {showWireframeRow && wireframe && visualDesign ? (
          <div className="case-cmp-block case-cmp-wire">
            <h3 className="case-cmp-heading">From wireframe to design</h3>
            <div className="case-cmp-grid">
              <figure className="case-cmp-pane">
                <figcaption className="case-cap">Wireframe</figcaption>
                <CompareImage
                  image={wireframe}
                  aspectRatio={wireAspect}
                  onOpen={openImage}
                />
              </figure>
              <CompareArrow />
              <figure className="case-cmp-pane">
                <figcaption className="case-cap">Visual design</figcaption>
                <CompareImage
                  image={visualDesign}
                  aspectRatio={wireAspect}
                  onOpen={openImage}
                />
              </figure>
            </div>
          </div>
        ) : null}

        {comparisons.map((item) => {
          const figmaSize = workImageSize(item.figma.src);
          const liveSize = workImageSize(item.live.src);
          const aspect = pairAspectRatio(figmaSize, liveSize);

          return (
            <div key={item.title} className="case-cmp-block">
              <h3 className="case-cmp-heading">{item.title}</h3>
              {item.description ? (
                <p className="case-cmp-desc">{item.description}</p>
              ) : null}
              <div className="case-cmp-grid">
                <figure className="case-cmp-pane">
                  <figcaption className="case-cap">Figma design</figcaption>
                  <CompareImage
                    image={item.figma}
                    aspectRatio={aspect}
                    onOpen={openImage}
                  />
                </figure>
                <CompareArrow />
                <figure className="case-cmp-pane">
                  <figcaption className="case-cap">Live app</figcaption>
                  <CompareImage
                    image={item.live}
                    aspectRatio={aspect}
                    onOpen={openImage}
                  />
                </figure>
              </div>
            </div>
          );
        })}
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
            aria-label="Close image"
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
          </div>
        </div>
      ) : null}
    </>
  );
}
