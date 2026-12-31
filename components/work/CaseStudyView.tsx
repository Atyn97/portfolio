import Link from "next/link";
import CaseStudyContent from "@/components/work/CaseStudyContent";
import { FigmaPlaceholder, WorkMock } from "@/components/work/WorkMocks";
import type { WorkCase, WorkMeta } from "@/lib/content";

type CaseStudyViewProps = {
  work: WorkCase;
  prev: WorkMeta | null;
  next: WorkMeta | null;
};

export default function CaseStudyView({ work, prev, next }: CaseStudyViewProps) {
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
            <div>
              <div className="kicker">Case study</div>
              <h1>{work.title}</h1>
              <p className="case-sum">{work.summary}</p>
            </div>
            <div className="case-visual">
              <span className="work-ph-tag">Placeholder visual</span>
              <div className="work-mock h-full">
                <WorkMock slug={work.slug} instance="hero" />
              </div>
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

          <div className="case-compare">
            <h2>Figma design → Final build</h2>
            <p>
              Side-by-side comparison of the original Figma frames and the
              finished screens.
            </p>
            <div className="case-cmp-grid">
              <div className="case-cmp">
                <div className="case-cap">
                  Figma design <small>Placeholder</small>
                </div>
                <div className="case-area case-area-fig">
                  <FigmaPlaceholder />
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
                  Final build <small>Placeholder</small>
                </div>
                <div className="case-area case-area-fin">
                  <div className="work-mock h-full">
                    <WorkMock slug={work.slug} instance="final" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <nav className="case-nav" aria-label="Case study navigation">
            {prev ? (
              <Link href={`/work/${prev.slug}`} className="case-nav-link">
                <small>← Previous project</small>
                <b>{prev.title}</b>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link
                href={`/work/${next.slug}`}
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
