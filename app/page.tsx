import FlowDemo from "@/components/FlowDemo";
import Hero from "@/components/Hero";
import ToyLoader from "@/components/hero/toy-live/ToyLoader";

export default function Home() {
  return (
    <div id="top">
      <ToyLoader />
      <main id="main">
        <Hero />
        <FlowDemo />

        <section
          id="work"
          className="border-t border-line bg-bg2 py-28"
          aria-labelledby="work-heading"
        >
          <div className="wrap">
            <h2 id="work-heading" className="text-3xl text-text sm:text-4xl">
              Work
            </h2>
            <p className="mt-3 max-w-lg text-muted">
              Case studies land here in a later phase. This section is a scroll
              target for the nav.
            </p>
          </div>
        </section>

        <section
          id="about"
          className="border-t border-line py-28"
          aria-labelledby="about-heading"
        >
          <div className="wrap">
            <h2 id="about-heading" className="text-3xl text-text sm:text-4xl">
              About
            </h2>
            <p className="mt-3 max-w-lg text-muted">
              Bio and process content land here next. Placeholder height keeps
              scroll-spy easy to check.
            </p>
          </div>
        </section>

        <section
          id="contact"
          className="border-t border-line bg-bg2 py-28"
          aria-labelledby="contact-heading"
        >
          <div className="wrap">
            <h2 id="contact-heading" className="text-3xl text-text sm:text-4xl">
              Contact
            </h2>
            <p className="mt-3 max-w-lg text-muted">
              The Formspree form arrives in Phase 8. For now this is the final
              scroll target.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
