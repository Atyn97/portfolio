export default function Home() {
  return (
    <div id="top">
      <main id="main">
        <section className="wrap py-24" aria-label="Introduction">
          <p className="text-sm tracking-[0.14em] text-soft uppercase">
            Layout preview
          </p>
          <h1 className="mt-3 max-w-xl text-4xl text-text sm:text-5xl">
            Sticky nav, sections, and footer
          </h1>
          <p className="mt-4 max-w-lg text-muted">
            Scroll to watch the active nav link update. On phone width, open the
            menu button to reach Work, About, Contact, and Download CV.
          </p>
        </section>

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
