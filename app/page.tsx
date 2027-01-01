import About from "@/components/About";
import FlowDemo from "@/components/FlowDemo";
import Hero from "@/components/Hero";
import ToyLoader from "@/components/hero/toy-live/ToyLoader";
import WorkList from "@/components/WorkList";

export default function Home() {
  return (
    <div id="top">
      <ToyLoader />
      <main id="main">
        <Hero />
        <FlowDemo />
        <WorkList />
        <About />

        <section
          id="contact"
          className="border-t border-line py-28"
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
