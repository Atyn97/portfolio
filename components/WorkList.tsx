import Link from "next/link";
import { WorkMock } from "@/components/work/WorkMocks";
import { getAllWork } from "@/lib/content";

function formatIndex(order: number) {
  return String(order).padStart(2, "0");
}

export default function WorkList() {
  const projects = getAllWork();

  return (
    <section id="work" aria-labelledby="work-heading">
      <div className="wrap">
        <div className="sec-head">
          <div className="kicker">Selected work</div>
          <h2 id="work-heading">From design file to live product</h2>
          <p>
            Three recent projects: an AI process-modelling product, a Microsoft
            365 and Teams setup for a marine logistics company, and a mobile app
            I&apos;m building on my own.
          </p>
        </div>

        <div className="work-grid">
          {projects.map((project) => (
            <Link
              key={project.slug}
              href={`/work/${project.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="work-card"
              data-idx={formatIndex(project.order)}
              aria-label={`Read the ${project.title} case study`}
            >
              <div className="work-mock-wrap">
                <span className="work-ph-tag">Placeholder visual</span>
                <div className="work-mock">
                  <WorkMock slug={project.slug} instance="list" />
                </div>
              </div>
              <div className="work-card-body">
                <div className="work-tags">
                  {project.tags.map((tag) => (
                    <span key={tag} className="work-tag">
                      {tag}
                    </span>
                  ))}
                </div>
                <h3>{project.title}</h3>
                <p>{project.summary}</p>
                <span className="work-read">
                  Read case study{" "}
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 12h14" />
                    <path d="m13 6 6 6-6 6" />
                  </svg>
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
