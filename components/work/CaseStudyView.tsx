import Image from "next/image";
import Link from "next/link";
import CaseStudyContent from "@/components/work/CaseStudyContent";
import CaseStudyFigmaCompare from "@/components/work/CaseStudyFigmaCompare";
import CaseStudyMilestones from "@/components/work/CaseStudyMilestones";
import CaseStudyPrototype from "@/components/work/CaseStudyPrototype";
import CaseStudyScreens from "@/components/work/CaseStudyScreens";
import { WorkMock } from "@/components/work/WorkMocks";
import type { WorkCase, WorkMeta } from "@/lib/content";
import { workImageSize } from "@/lib/work-images";

type CaseStudyViewProps = {
  work: WorkCase;
  prev: WorkMeta | null;
  next: WorkMeta | null;
};

export default function CaseStudyView({ work, prev, next }: CaseStudyViewProps) {
  const screenshots = work.screenshots ?? [];
  const milestones = work.milestones ?? [];
  const showScreens = screenshots.length > 0;
  const comparisons = work.comparisons ?? [];
  const showFigmaCompare = work.figma && comparisons.length > 0;
  const prototype = work.prototype;
  const cover = work.cover;
  const coverSize = cover ? workImageSize(cover.src) : null;

  return (
    <article className="case">
      <section className="case-hero">
        <div className="wrap">
          <Link href="/#work" className="case-back">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 12H5" />
              <path d="m11 18-6-6 6-6" />
            </svg>
            Back to work
          </Link>

          <div className="case-top">
            <div className="case-intro">
              <div className="kicker">Case study</div>
              <h1>{work.title}</h1>
              <p className="case-sum">{work.summary}</p>
            </div>
            <div
              className={`case-visual${cover ? " case-visual-cover" : ""}${
                coverSize && coverSize.height > coverSize.width
                  ? " case-visual-cover-portrait"
                  : ""
              }`}
              style={
                coverSize
                  ? {
                      aspectRatio: `${coverSize.width} / ${coverSize.height}`,
                    }
                  : undefined
              }
            >
              {cover && coverSize ? (
                <Image
                  src={cover.src}
                  alt={cover.alt}
                  width={coverSize.width}
                  height={coverSize.height}
                  sizes="(max-width: 980px) 100vw, 45vw"
                  className="case-cover-img"
                  priority
                />
              ) : (
                <>
                  <span className="work-ph-tag">Placeholder visual</span>
                  <div className="work-mock h-full">
                    <WorkMock slug={work.slug} instance="hero" />
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="case-meta">
            <div>
              <small>Role</small>
              <span>{work.role}</span>
            </div>
            {work.client ? (
              <div>
                <small>Client</small>
                <span>{work.client}</span>
              </div>
            ) : null}
            {work.status ? (
              <div>
                <small>Status</small>
                <span>{work.status}</span>
              </div>
            ) : null}
            <div>
              <small>Period</small>
              <span>{work.period}</span>
            </div>
            <div>
              <small>Stack</small>
              <div className="case-stack">
                {work.stack.map((item) => (
                  <span key={item} className="case-stack-tag">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="case-body">
        <div className="wrap">
          <div className="case-cols">
            <CaseStudyContent source={work.content} />

            <aside className="case-side">
              {milestones.length > 0 ? (
                <CaseStudyMilestones milestones={milestones} />
              ) : null}

              {work.results && work.results.length > 0 ? (
                <div className="case-side-card case-results">
                  <h3>Results</h3>
                  <ul>
                    {work.results.map((result) => (
                      <li key={result}>{result}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {work.link ? (
                <div className="case-side-card">
                  <h3>Live product</h3>
                  <p>
                    <a
                      href={work.link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {work.link.label} ↗
                    </a>
                  </p>
                </div>
              ) : null}

              <div className="case-side-card">
                <h3>Want to talk about it?</h3>
                <p>
                  I can walk you through the design decisions and the code.{" "}
                  <Link href="/#contact">Get in touch</Link>.
                </p>
              </div>
            </aside>
          </div>

          {showFigmaCompare ? (
            <CaseStudyFigmaCompare
              figmaFrames={work.figmaFrames}
              comparisons={comparisons}
            />
          ) : null}

          {prototype ? <CaseStudyPrototype prototype={prototype} /> : null}

          {showScreens ? (
            <CaseStudyScreens screenshots={screenshots} />
          ) : null}

          <nav className="case-nav" aria-label="Case study navigation">
            {prev ? (
              <Link
                href={`/work/${prev.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="case-nav-link"
              >
                <small>← Previous project</small>
                <b>{prev.title}</b>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link
                href={`/work/${next.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="case-nav-link case-nav-link-next"
              >
                <small>Next project →</small>
                <b>{next.title}</b>
              </Link>
            ) : null}
          </nav>
        </div>
      </div>
    </article>
  );
}
