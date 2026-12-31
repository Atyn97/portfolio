import {
  milestoneStatusLabel,
  type WorkMilestone,
} from "@/lib/content";

export default function CaseStudyMilestones({
  milestones,
}: {
  milestones: WorkMilestone[];
}) {
  return (
    <div className="case-side-card case-status-card">
      <h3>Status</h3>
      <ul className="case-milestones">
        {milestones.map((item) => (
          <li key={item.label} className="case-milestone">
            <div className="case-milestone-top">
              <span className="case-milestone-label">{item.label}</span>
              <span
                className={`case-status-pill case-status-pill-${item.status}`}
              >
                {milestoneStatusLabel(item.status)}
              </span>
            </div>
            {item.note ? (
              <p className="case-milestone-note">{item.note}</p>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
