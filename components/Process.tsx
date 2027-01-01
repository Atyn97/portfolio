const STEPS = [
  {
    n: "1",
    title: "Design",
    body: "I start in Figma: user flows, wireframes and a clean interface designed for the people who will actually use it.",
  },
  {
    n: "2",
    title: "Build",
    body: "I turn the design into production code, frontend and backend, with multilingual interfaces, real-time features and AI where it helps.",
  },
  {
    n: "3",
    title: "Ship",
    body: "Automated tests and CI/CD pipelines make every release repeatable, and I stay on for maintenance and support after launch.",
  },
] as const;

export default function Process() {
  return (
    <>
      <h3 className="how-title">
        How I work: <span>Design → Build → Ship</span>
      </h3>
      <div className="steps">
        {STEPS.map((step) => (
          <div className="step" key={step.title}>
            <div className="n" aria-hidden="true">
              {step.n}
            </div>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
          </div>
        ))}
      </div>
    </>
  );
}
