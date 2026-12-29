import Image from "next/image";
import Link from "next/link";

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
    <section className="relative pt-[92px] pb-[84px] max-[720px]:pt-9 max-[720px]:pb-14">
      <div className="wrap grid grid-cols-[1.3fr_0.7fr] items-center gap-16 max-[980px]:grid-cols-1 max-[980px]:gap-16">
        <div>
          <span className="inline-flex items-center gap-2.5 border-b border-tan pb-1.5 text-[13.5px] tracking-[0.02em] text-brown-deep">
            <span
              className="size-[7px] shrink-0 rounded-full bg-[#6B8E4E] shadow-[0_0_0_3px_rgba(107,142,78,0.16)]"
              aria-hidden="true"
            />
            Available for freelance &amp; part-time work
          </span>

          <h1 className="mt-[26px] mb-[18px] text-[clamp(52px,7vw,92px)] font-[380] tracking-[-0.025em] leading-[1.02] max-[720px]:text-[54px]">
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

          <p className="mt-[26px] mb-0 font-serif text-[clamp(26px,2.8vw,34px)] leading-[1.25] text-text italic">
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
        </div>

        <div className="relative w-[min(330px,100%)] justify-self-end max-[980px]:w-[260px] max-[980px]:justify-self-center max-[720px]:mb-[26px] max-[720px]:w-[200px]">
          <span
            className="absolute -top-[30px] -right-2 font-serif text-xl text-brown italic -rotate-[4deg]"
            aria-hidden="true"
          >
            designer &amp; engineer
          </span>

          <div
            className="pointer-events-none absolute inset-[18px_-18px_-18px_18px] rounded-[200px_200px_12px_12px] border border-tan"
            aria-hidden="true"
          />

          <Image
            src="/photo.jpg"
            alt="Portrait of Fatin Nooraina"
            width={580}
            height={725}
            priority
            className="relative aspect-[4/5] w-full rounded-[200px_200px_10px_10px] object-cover object-[50%_30%] [filter:sepia(0.22)_saturate(0.82)_contrast(0.97)_brightness(1.02)]"
          />

          <div className="absolute -left-[46px] bottom-[34px] z-[2] flex items-center gap-3 rounded-md border border-line bg-paper px-4 py-2.5 text-[13px] shadow-[0_14px_30px_-22px_rgba(59,42,32,0.45)] max-[720px]:bottom-[-26px] max-[720px]:left-1/2 max-[720px]:-translate-x-1/2 max-[720px]:whitespace-nowrap max-[720px]:px-3 max-[720px]:py-2">
            <span
              className="grid size-[30px] shrink-0 place-items-center rounded-full border border-tan text-brown"
              aria-hidden="true"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M3 12h18" />
                <path d="M12 3a14 14 0 0 1 0 18" />
                <path d="M12 3a14 14 0 0 0 0 18" />
              </svg>
            </span>
            <span>
              <b className="block font-serif text-[19px] font-normal leading-[1.2]">
                Malay · English · German
              </b>
              <small className="text-muted">Based in Shah Alam, Selangor</small>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
