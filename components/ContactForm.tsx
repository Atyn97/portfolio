"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";

type Status = "idle" | "sending" | "success" | "error";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || "there";
}

export default function ContactForm() {
  const formId = useId();
  const nameId = `${formId}-name`;
  const emailId = `${formId}-email`;
  const messageId = `${formId}-message`;
  const honeypotId = `${formId}-company`;
  const statusId = `${formId}-status`;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  function showToast(msg: string, next: Status) {
    setStatus(next);
    setStatusMessage(msg);
    setToastVisible(true);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastVisible(false), 3800);
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (honeypot.trim()) {
      showToast("Thanks! Your message was sent.", "success");
      setName("");
      setEmail("");
      setMessage("");
      return;
    }

    if (!trimmedName || !trimmedEmail || !trimmedMessage) {
      showToast("Please fill in your name, email and message.", "error");
      return;
    }

    if (!EMAIL_RE.test(trimmedEmail)) {
      showToast("Please enter a valid email address.", "error");
      return;
    }

    const formspreeId = process.env.NEXT_PUBLIC_FORMSPREE_ID?.trim();
    if (!formspreeId) {
      showToast(
        "Contact form is not configured yet. Email me at developer@fatinnooraina.com.",
        "error",
      );
      return;
    }

    setStatus("sending");
    setStatusMessage("Sending…");
    setToastVisible(true);

    try {
      const res = await fetch(`https://formspree.io/f/${formspreeId}`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          message: trimmedMessage,
          _gotcha: honeypot,
        }),
      });

      if (!res.ok) {
        throw new Error(`Formspree responded with ${res.status}`);
      }

      setName("");
      setEmail("");
      setMessage("");
      setHoneypot("");
      showToast(
        `Thanks, ${firstName(trimmedName)}! I'll get back to you soon.`,
        "success",
      );
    } catch {
      showToast(
        "Something went wrong. Please try again or email developer@fatinnooraina.com.",
        "error",
      );
    }
  }

  return (
    <section id="contact" aria-labelledby="contact-heading">
      <div className="wrap contact-grid">
        <div>
          <div className="kicker">Contact</div>
          <h2 id="contact-heading">Let&apos;s build something together</h2>
          <p className="contact-lead">
            Have a product to design, an app to build, or a team that needs an
            engineer? Send me a message and I&apos;ll get back to you.
          </p>
          <div className="contact-links">
            <a className="clink" href="mailto:developer@fatinnooraina.com">
              <span className="ic" aria-hidden="true">
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </svg>
              </span>
              <span>
                <small>Email</small>
                <b>developer@fatinnooraina.com</b>
              </span>
            </a>
            <a
              className="clink"
              href="https://github.com/Atyn97"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="ic" aria-hidden="true">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.43-2.7 5.4-5.27 5.69.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z" />
                </svg>
              </span>
              <span>
                <small>GitHub</small>
                <b>github.com/Atyn97</b>
              </span>
            </a>
            <a
              className="clink"
              href="https://linkedin.com/in/fatinnooraina"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="ic" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5.5c0-1.3-.02-3-1.83-3-1.83 0-2.11 1.43-2.11 2.9V21H9z" />
                </svg>
              </span>
              <span>
                <small>LinkedIn</small>
                <b>linkedin.com/in/fatinnooraina</b>
              </span>
            </a>
          </div>
        </div>

        <form className="contact-form" onSubmit={onSubmit} noValidate>
          <div
            className="contact-honeypot"
            aria-hidden="true"
          >
            <label htmlFor={honeypotId}>Company</label>
            <input
              id={honeypotId}
              name="_gotcha"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          <div className="contact-row">
            <label htmlFor={nameId}>Name</label>
            <input
              id={nameId}
              name="name"
              type="text"
              placeholder="Your name"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={status === "sending"}
            />
          </div>

          <div className="contact-row">
            <label htmlFor={emailId}>Email</label>
            <input
              id={emailId}
              name="email"
              type="email"
              placeholder="you@company.com"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={status === "sending"}
            />
          </div>

          <div className="contact-row">
            <label htmlFor={messageId}>Message</label>
            <textarea
              id={messageId}
              name="message"
              placeholder="Tell me a little about your project"
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              disabled={status === "sending"}
            />
          </div>

          <button
            className="btn btn-primary"
            type="submit"
            disabled={status === "sending"}
          >
            {status === "sending" ? "Sending…" : "Send message"}
            {status !== "sending" ? (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m22 2-7 20-4-9-9-4z" />
                <path d="M22 2 11 13" />
              </svg>
            ) : null}
          </button>

          <p
            id={statusId}
            className="contact-form-note"
            role="status"
            aria-live="polite"
          >
            {status === "idle"
              ? "I usually reply within a couple of days."
              : statusMessage}
          </p>
        </form>
      </div>

      <div
        className={`contact-toast${toastVisible ? " show" : ""}`}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        <i aria-hidden="true" />
        <span>{statusMessage}</span>
      </div>
    </section>
  );
}
