import About from "@/components/About";
import ContactForm from "@/components/ContactForm";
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
        <ContactForm />
      </main>
    </div>
  );
}
