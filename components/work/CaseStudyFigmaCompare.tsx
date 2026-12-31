import Image from "next/image";
import { FigmaPlaceholder, WorkMock } from "@/components/work/WorkMocks";
import type { WorkImage } from "@/lib/content";
import {
  FIGMA_FINAL_BUILD_CAPTION,
  pickFinalBuildShot,
  workImageSize,
} from "@/lib/work-images";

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
  const figmaFrame = figmaFrames?.[0];
  const finalShot = pickFinalBuildShot(screenshots);
  const finalSize = finalShot ? workImageSize(finalShot.src) : null;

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
            Figma design {!figmaFrame ? <small>Placeholder</small> : null}
          </div>
          <div
            className={`case-area case-area-fig${figmaFrame ? " case-area-media" : ""}`}
          >
            {figmaFrame ? (
              <Image
                src={figmaFrame.src}
                alt={figmaFrame.alt}
                width={1440}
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
            Final build {!finalShot ? <small>Placeholder</small> : null}
          </div>
          <div
            className={`case-area case-area-fin${finalShot ? " case-area-media case-area-shot" : ""}`}
          >
            {finalShot && finalSize ? (
              <Image
                src={finalShot.src}
                alt={finalShot.alt}
                width={finalSize.width}
                height={finalSize.height}
                sizes="(max-width: 720px) 100vw, 40vw"
                className="case-media-img case-media-contain"
                loading="lazy"
              />
            ) : (
              <div className="work-mock h-full">
                <WorkMock slug={slug} instance="final" />
              </div>
            )}
          </div>
          {finalShot ? (
            <p className="case-cmp-caption">{FIGMA_FINAL_BUILD_CAPTION}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
