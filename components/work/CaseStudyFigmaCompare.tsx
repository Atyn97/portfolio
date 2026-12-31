import Image from "next/image";
import { FigmaPlaceholder, WorkMock } from "@/components/work/WorkMocks";
import type { WorkImage } from "@/lib/content";

type CaseStudyFigmaCompareProps = {
  slug: string;
  figmaFrames?: Array<{ src: string; alt: string }>;
  screenshots?: WorkImage[];
};

export default function CaseStudyFigmaCompare({
  slug,
  figmaFrames,
  screenshots,
}: CaseStudyFigmaCompareProps) {
  const hasRealFrames = Boolean(figmaFrames && figmaFrames.length > 0);
  const hasRealShots = Boolean(screenshots && screenshots.length > 0);
  const useRealImages = hasRealFrames && hasRealShots;

  return (
    <div className="case-compare">
      <h2>Figma design → Final build</h2>
      <p>
        Side-by-side comparison of the original Figma frames and the finished
        screens.
      </p>
      <div className="case-cmp-grid">
        <div className="case-cmp">
          <div className="case-cap">
            Figma design{" "}
            {!useRealImages ? <small>Placeholder</small> : null}
          </div>
          <div
            className={`case-area case-area-fig${useRealImages ? " case-area-media" : ""}`}
          >
            {useRealImages ? (
              <Image
                src={figmaFrames![0].src}
                alt={figmaFrames![0].alt}
                width={1200}
                height={900}
                sizes="(max-width: 720px) 100vw, 40vw"
                className="case-media-img"
                loading="lazy"
              />
            ) : (
              <FigmaPlaceholder />
            )}
          </div>
        </div>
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
        <div className="case-cmp">
          <div className="case-cap">
            Final build {!useRealImages ? <small>Placeholder</small> : null}
          </div>
          <div
            className={`case-area case-area-fin${useRealImages ? " case-area-media" : ""}`}
          >
            {useRealImages ? (
              <Image
                src={screenshots![0].src}
                alt={screenshots![0].alt}
                width={1200}
                height={900}
                sizes="(max-width: 720px) 100vw, 40vw"
                className="case-media-img"
                loading="lazy"
              />
            ) : (
              <div className="work-mock h-full">
                <WorkMock slug={slug} instance="final" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
