import Link from "next/link";
import HeroAvatarMount from "@/components/HeroAvatarMount";

const SKILLS = [
  "Figma",
  "React",
  "Angular",
  "TypeScript",
  "Node.js",
  "AI / LLM",
] as const;

export default function Hero() {
  return (
    <section className="relative h-[90vh] w-full overflow-hidden bg-[#F3E3CC]">
      <div className="absolute inset-0">
        <HeroAvatarMount />
      </div>

      <div className="wrap relative z-10 flex h-full items-center">
        <div className="relative z-10 w-full max-w-[45%] max-[980px]:max-w-[52%] max-[767px]:max-w-none">
          <span className="inline-flex items-center gap-2.5 border-b border-tan pb-1.5 text-[13.5px] tracking-[0.02em] text-brown-deep">
            <span
              className="size-[7px] shrink-0 rounded-full bg-[#6B8E4E] shadow-[0_0_0_3px_rgba(107,142,78,0.16)]"
              aria-hidden="true"
            />
            Available for freelance &amp; part-time work
          </span>

          <h1 className="mt-[26px] mb-[18px] text-[clamp(44px,6.2vw,84px)] font-[380] tracking-[-0.025em] leading-[1.02] max-[720px]:text-[48px]">
            Hi, I&apos;m Fatin{" "}
            <span className="relative inline-block font-serif font-[360] text-brown italic">
              Nooraina
              <svg
                viewBox="0 0 200 14"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-[0.12em] -left-[2%] h-[0.22em] w-[104%] overflow-visible"
              >
                <path
                  d="M3 9 C 40 3, 80 12, 120 6 S 180 4, 197 8"
                  fill="none"
                  stroke="#C9A27E"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            .
          </h1>

          <p className="m-0 text-lg text-muted max-[720px]:text-[16.5px]">
            Full-stack Software Engineer &amp; UI/UX Designer, Shah Alam
          </p>

          <p className="mt-[26px] mb-0 font-serif text-[clamp(24px,2.6vw,34px)] leading-[1.25] text-text italic">
            I design it in Figma, then build it for real.
          </p>

          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              href="/#work"
              className="inline-flex shrink-0 items-center justify-center gap-2.5 rounded-full border border-transparent bg-text px-6 py-[13px] text-[15px] font-medium whitespace-nowrap text-bg transition-colors hover:bg-brown-deep"
            >
              See my work
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
                <path d="m13 6 6 6-6 6" />
              </svg>
            </Link>
            <a
              href="/CV.pdf"
              download="Fatin_Nooraina_CV.pdf"
              className="inline-flex shrink-0 items-center justify-center gap-2.5 rounded-full border border-tan bg-transparent px-6 py-[13px] text-[15px] font-medium whitespace-nowrap text-text transition-colors hover:border-brown hover:text-brown-deep"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4"
                aria-hidden="true"
              >
                <path d="M12 3v12" />
                <path d="m7 10 5 5 5-5" />
                <path d="M5 21h14" />
              </svg>
              Download CV
            </a>
          </div>

          <div
            className="mt-10 flex flex-wrap items-baseline gap-x-1.5 text-[14.5px] text-muted"
            aria-label="Core skills"
          >
            <span className="mr-2.5 text-xs tracking-[0.14em] text-soft uppercase">
              Working with
            </span>
            {SKILLS.map((skill, i) => (
              <span key={skill} className="text-text">
                {skill}
                {i < SKILLS.length - 1 ? (
                  <span className="ml-1.5 font-bold text-tan" aria-hidden="true">
                    ·
                  </span>
                ) : null}
              </span>
            ))}
          </div>

          <p className="mt-8 font-serif text-lg text-brown italic max-[980px]:hidden">
            designer &amp; engineer · three cats in residence
          </p>
        </div>
      </div>
    </section>
  );
}
