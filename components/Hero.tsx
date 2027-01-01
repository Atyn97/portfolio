import SmartLink from "@/components/SmartLink";
import ToyLiveHeroMount from "@/components/hero/toy-live/ToyLiveHeroMount";
import "@/components/hero/toy-live/toy-live-hero.css";

export default function Hero() {
  return (
    <section className="hero" id="hero">
      <div className="scene">
        <ToyLiveHeroMount />
        <div className="scene-fallback">3D scene unavailable in this browser.</div>
      </div>
      <h1 className="sr-only">Hi, I&apos;m Fatin</h1>
      <div className="intro-layer" id="introLayer">
        <div className="intro-piece" id="introTop">
          <span className="pill">
            <span className="dot" aria-hidden="true" />
            Available for freelance &amp; part-time work
          </span>
        </div>
        <div className="intro-piece" id="introMid">
          <p className="role">
            Full-stack Software Engineer &amp; UI/UX Designer, Shah Alam
          </p>
        </div>
        <div className="intro-piece" id="introTag">
          <p className="tagline">
            I design it in Figma, then build it for real.
            <span className="baseline-mark" aria-hidden="true" />
          </p>
        </div>
        <div className="intro-piece" id="introBottom">
          <div className="cta">
            <SmartLink className="btn btn-dark" href="#work">
              See my work →
            </SmartLink>
            <SmartLink
              className="btn btn-outline"
              href="/CV.pdf"
              download="Fatin_Nooraina_CV.pdf"
            >
              Download CV
            </SmartLink>
          </div>
          <p className="stack">
            <b>Working with</b> <span className="sk">Figma ·</span>{" "}
            <span className="sk">React ·</span>{" "}
            <span className="sk">Angular ·</span>{" "}
            <span className="sk">TypeScript ·</span>{" "}
            <span className="sk">Node.js ·</span>{" "}
            <span className="nw">AI / LLM</span>
          </p>
        </div>
      </div>
      <div className="hero-text wall-intro" id="introHost" aria-hidden="true">
        <span className="pill">
          <span className="dot" aria-hidden="true" />
          Available for freelance &amp; part-time work
        </span>
        <h1 aria-hidden="true">Hi, I&apos;m Fatin</h1>
        <p className="role">
          Full-stack Software Engineer &amp; UI/UX Designer, Shah Alam
        </p>
        <p className="tagline" aria-hidden="true">
          I design it in Figma, then build it for real.
        </p>
        <div className="cta">
          <SmartLink className="btn btn-dark" href="#work">
            See my work →
          </SmartLink>
          <SmartLink
            className="btn btn-outline"
            href="/CV.pdf"
            download="Fatin_Nooraina_CV.pdf"
          >
            Download CV
          </SmartLink>
        </div>
        <p className="stack">
          <b>Working with</b> <span className="sk">Figma ·</span>{" "}
          <span className="sk">React ·</span>{" "}
          <span className="sk">Angular ·</span>{" "}
          <span className="sk">TypeScript ·</span>{" "}
          <span className="sk">Node.js ·</span>{" "}
          <span className="nw">AI / LLM</span>
        </p>
      </div>
    </section>
  );
}
