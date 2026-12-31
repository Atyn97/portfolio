"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import FlowchartSvg from "@/components/FlowchartSvg";
import {
  countSteps,
  isEmptyModel,
  parseProcess,
  type FlowModel,
} from "@/lib/flow-parser";

export const FLOW_EXAMPLES = [
  "Customer places order, then we check stock, if in stock ship it, otherwise notify customer",
  "User signs up, then verifies email, then creates a profile",
  "Receive support ticket, if urgent assign to engineer, otherwise add to queue, then close ticket",
] as const;

const DEFAULT_INPUT = FLOW_EXAMPLES[0];

function fitTextarea(el: HTMLTextAreaElement) {
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight + (el.offsetHeight - el.clientHeight)}px`;
}

export default function FlowDemo() {
  const [input, setInput] = useState<string>(DEFAULT_INPUT);
  const [model, setModel] = useState<FlowModel | null>(() =>
    parseProcess(DEFAULT_INPUT),
  );
  const [status, setStatus] = useState("Flowchart generated");
  const [countLabel, setCountLabel] = useState(() => {
    const initial = parseProcess(DEFAULT_INPUT);
    if (isEmptyModel(initial)) return "";
    const steps = countSteps(initial!);
    return `${steps} step${steps === 1 ? "" : "s"}${initial!.decision ? " · 1 decision" : ""}`;
  });
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const formId = useId();

  const applyModel = useCallback((next: FlowModel | null) => {
    setModel(next);
    if (isEmptyModel(next)) {
      setStatus("Waiting for a description");
      setCountLabel("");
      return;
    }
    const steps = countSteps(next!);
    setStatus("Flowchart generated");
    setCountLabel(
      `${steps} step${steps === 1 ? "" : "s"}${next!.decision ? " · 1 decision" : ""}`,
    );
  }, []);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    const run = () => fitTextarea(el);
    run();
    window.addEventListener("resize", run);
    const fonts = document.fonts;
    if (fonts?.ready) fonts.ready.then(run);
    return () => window.removeEventListener("resize", run);
  }, [input]);

  function generate(text: string = input) {
    applyModel(parseProcess(text));
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    generate();
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      generate();
    }
  }

  function loadExample(example: string) {
    setInput(example);
    generate(example);
  }

  const empty = isEmptyModel(model);

  return (
    <section className="demo" id="demo">
      <div className="wrap">
        <div className="demo-card">
          <div className="demo-left">
            <div className="kicker">Interactive demo</div>
            <h2>Describe a process, watch it become a flowchart</h2>
            <p>
              A small nod to KICoPro, the web app I built that connects to AI
              models from our research team to turn plain-language descriptions
              into process diagrams. Type a few steps, add an “if … otherwise
              …”, and press Generate.
            </p>
            <form id={formId} autoComplete="off" onSubmit={onSubmit}>
              <div className="field">
                <textarea
                  ref={textareaRef}
                  id="demoInput"
                  rows={2}
                  aria-label="Describe a process"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={onKeyDown}
                />
                <button className="btn btn-primary" type="submit">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
                    <path d="M19 17v4" />
                    <path d="M17 19h4" />
                  </svg>
                  Generate
                </button>
              </div>
            </form>
            <div className="examples">
              <span className="lbl">Or try an example</span>
              <div className="ex-list">
                {FLOW_EXAMPLES.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    className="ex"
                    onClick={() => loadExample(ex)}
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </div>
            <div className="demo-note">
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v5" />
                <path d="M12 8h.01" />
              </svg>
              <span>
                Runs entirely in your browser with simple text rules, no AI
                service behind it. Separate steps with commas or “then”.
              </span>
            </div>
          </div>
          <div className="demo-right">
            <div className="demo-bar">
              <span className="status">
                <i aria-hidden="true" />
                <span>{status}</span>
              </span>
              <span className="demo-count">{countLabel}</span>
            </div>
            <div className="canvas" aria-live="polite">
              {empty || !model ? (
                <div className="placeholder-empty">
                  <svg
                    className="empty-ic"
                    width="40"
                    height="40"
                    viewBox="0 0 24 24"
                    fill="none"
                    strokeWidth="1.6"
                    aria-hidden="true"
                  >
                    <rect x="7" y="3" width="10" height="5" rx="2.5" />
                    <rect x="4" y="15" width="16" height="6" rx="2" />
                    <path d="M12 8v7" />
                  </svg>
                  Describe a process above, for example “Receive order, then
                  pack it, then ship it”.
                </div>
              ) : (
                <FlowchartSvg key={JSON.stringify(model)} model={model} />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
