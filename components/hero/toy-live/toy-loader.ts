import {
  disableToySound,
  enableToySound,
  playLoaderMeow,
} from "./sound";

export type LoaderStage = "modules" | "fonts" | "scene" | "shaders" | "frame";
export type FontPart = "webfonts" | "letters" | "pill" | "walltext";

export interface ToyLoaderController {
  readonly beforeLoad: Promise<unknown>;
  readonly webFonts: Promise<void>;
  set(stage: LoaderStage, value?: number): void;
  fontPart(name: FontPart): void;
  gate(ms?: number): Promise<void>;
  firstFrame(): void;
  fail(): void;
  dispose(): void;
}

type Waiter = (loader: ToyLoaderController | null) => void;

let activeLoader: ToyLoaderController | null = null;
let loaderFinished = false;
const waiters = new Set<Waiter>();
const goneWaiters = new Set<() => void>();

function notifyWaiters() {
  for (const waiter of waiters) waiter(loaderFinished ? null : activeLoader);
}

function notifyGone() {
  for (const waiter of goneWaiters) waiter();
  goneWaiters.clear();
}

export function registerToyLoader(loader: ToyLoaderController) {
  activeLoader = loader;
  loaderFinished = false;
  notifyWaiters();
}

export function unregisterToyLoader(loader: ToyLoaderController) {
  if (activeLoader === loader) activeLoader = null;
  notifyWaiters();
}

export function markToyLoaderFinished() {
  loaderFinished = true;
  notifyWaiters();
  notifyGone();
}

export function getToyLoader(): ToyLoaderController | null {
  return activeLoader;
}

export function waitForToyLoader(): Promise<ToyLoaderController | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (loaderFinished) return Promise.resolve(activeLoader);
  if (activeLoader) return Promise.resolve(activeLoader);
  return new Promise((resolve) => {
    const waiter: Waiter = (loader) => {
      if (!loaderFinished && !loader) return;
      waiters.delete(waiter);
      resolve(loaderFinished ? activeLoader : loader);
    };
    waiters.add(waiter);
  });
}

export function waitForToyLoaderGone(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (loaderFinished || !document.getElementById("toy-loader")) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    goneWaiters.add(resolve);
  });
}

function cssFont(variable: string, fallback: string) {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(variable)
    .trim();
  return value || fallback;
}

function hideCanvas() {
  const canvas = document.getElementById("gl");
  if (canvas) canvas.style.visibility = "hidden";
}

function showCanvas() {
  const canvas = document.getElementById("gl");
  if (canvas) canvas.style.removeProperty("visibility");
}

export function createToyLoader(
  root: HTMLElement,
  onDone: () => void,
): ToyLoaderController {
  const params = new URLSearchParams(location.search);
  const mode = params.get("loader");
  const hold = mode === "hold";
  const slow = mode === "slow";
  const requested = Number(params.get("p") ?? 55);
  const held = Number.isFinite(requested)
    ? Math.max(0, Math.min(100, Math.round(requested)))
    : 55;

  const bar = root.querySelector('[role="progressbar"]');
  const fill = root.querySelector(".tl-fill");
  const percent = root.querySelector(".tl-percent");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const started = performance.now();
  const MIN_DISPLAY = 1200;
  const SAFETY_TIMEOUT = slow ? 30000 : 12000;

  const weights = { modules: 40, fonts: 20, scene: 15, shaders: 15, frame: 10 };
  const stages = { modules: 0, fonts: 0, scene: 0, shaders: 0, frame: 0 };
  const parts = { webfonts: 0, letters: 0, pill: 0, walltext: 0 };
  const history: Array<{
    stage: string;
    value: number;
    total: number;
    time: number;
  }> = [];
  let displayed = 0;
  let ready = false;
  let leaving = false;
  let removed = false;
  let failed = false;
  let raf = 0;
  let wakeTimer = 0;
  let fadeTimer = 0;
  let chooseTimer = 0;
  let choosing = false;
  let finishing = false;
  let last = performance.now();
  let timedOut = false;
  let canvasWatch: MutationObserver | null = null;

  const html = document.documentElement;
  const body = document.body;
  const locked = [html, body].map((el) => ({
    el,
    overflow: el.style.getPropertyValue("overflow"),
    overflowPriority: el.style.getPropertyPriority("overflow"),
    overscroll: el.style.getPropertyValue("overscroll-behavior"),
    overscrollPriority: el.style.getPropertyPriority("overscroll-behavior"),
  }));
  html.classList.add("toy-loading");
  for (const { el } of locked) {
    el.style.setProperty("overflow", "hidden", "important");
    el.style.setProperty("overscroll-behavior", "none", "important");
  }

  const inertElements = new Set<HTMLElement>();
  function disableBackground(el: Element) {
    if (!(el instanceof HTMLElement)) return;
    if (el === root || el.tagName === "SCRIPT" || el.tagName === "STYLE" || el.inert)
      return;
    el.inert = true;
    inertElements.add(el);
  }
  function disableAroundLoader() {
    let node: HTMLElement | null = root;
    while (node && node !== body) {
      const parent: HTMLElement | null = node.parentElement;
      if (!parent) break;
      for (const sibling of parent.children) {
        if (sibling !== node) disableBackground(sibling);
      }
      node = parent;
    }
  }
  disableAroundLoader();
  const mutations = new MutationObserver((records) => {
    if (removed) return;
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType !== 1 || !(node instanceof Element)) continue;
        if (node.parentElement === body) disableBackground(node);
        else disableAroundLoader();
      }
    }
  });
  mutations.observe(body, { childList: true, subtree: true });

  const prevent = (e: Event) => {
    if (e.cancelable) e.preventDefault();
  };
  const preventKeys = (e: KeyboardEvent) => {
    const target = e.target;
    if (
      target instanceof HTMLElement &&
      target.closest("#toy-loader button")
    ) {
      return;
    }
    if (
      ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Spacebar"].includes(
        e.key,
      )
    ) {
      prevent(e);
    }
  };
  window.addEventListener("wheel", prevent, { passive: false });
  window.addEventListener("touchmove", prevent, { passive: false });
  window.addEventListener("keydown", preventKeys, { passive: false });

  const loadedChunks = new Set<string>();
  let loadedBytes = 0;

  function total() {
    return (Object.keys(weights) as LoaderStage[]).reduce(
      (sum, key) => sum + weights[key] * stages[key],
      0,
    );
  }
  function set(stage: LoaderStage, value = 1) {
    if (!(stage in stages)) return;
    const v = Math.max(0, Math.min(1, value));
    if (stage === "frame" && v > 0 && !ready) return;
    if (v <= stages[stage]) return;
    stages[stage] = v;
    history.push({
      stage,
      value: v,
      total: Math.round(total() * 10) / 10,
      time: Math.round(performance.now() - started),
    });
  }

  let resources: PerformanceObserver | null = null;
  try {
    resources = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const url = new URL(entry.name, location.href);
        if (!url.pathname.includes("/_next/static/")) continue;
        if (!/\.(js|mjs)(?:$|\?)/.test(url.pathname) && !url.pathname.includes("/chunks/"))
          continue;
        if (loadedChunks.has(url.pathname)) continue;
        loadedChunks.add(url.pathname);
        const resource = entry as PerformanceResourceTiming;
        loadedBytes += resource.transferSize || resource.encodedBodySize || 1;
      }
      if (loadedBytes > 0) {
        set("modules", Math.min(0.95, loadedBytes / (loadedBytes + 350000)));
      }
    });
    resources.observe({ type: "resource", buffered: true });
  } catch {
    /* PerformanceObserver is optional */
  }

  function fontPart(name: FontPart) {
    if (!(name in parts) || parts[name]) return;
    parts[name] = 1;
    const value =
      parts.webfonts * 0.3 +
      ((parts.letters + parts.pill + parts.walltext) / 3) * 0.7;
    set("fonts", value);
  }

  const webFonts = (async () => {
    try {
      if (document.fonts) {
        const inter = cssFont("--font-inter", "Inter");
        const fraunces = cssFont("--font-fraunces", "Fraunces");
        const instrument = cssFont("--font-instrument", '"Instrument Serif"');
        await Promise.all([
          document.fonts.load(
            `400 16px ${inter}`,
            "Shh, the cat is sleeping… 0123456789%",
          ),
          document.fonts.load(`500 28px ${fraunces}`, "zzz 0123456789%"),
          document.fonts.load(
            `italic 400 28px ${instrument}`,
            "I design it in Figma",
          ),
        ]);
        await document.fonts.ready;
      }
    } catch {
      /* typeface files are optional for finishing the loader */
    }
    fontPart("webfonts");
  })();

  const sleep = (ms: number) =>
    new Promise<void>((resolve) => {
      window.setTimeout(resolve, ms);
    });

  function paint() {
    if (!(bar instanceof HTMLElement) || !(fill instanceof HTMLElement) || !(percent instanceof HTMLElement))
      return;
    let value: number;
    if (hold) value = held === 100 && !ready ? 99 : held;
    else value = Math.floor(displayed + 1e-6);
    if (!ready) value = Math.min(value, 99);
    const s = String(value);
    if (bar.getAttribute("aria-valuenow") !== s || bar.dataset.initialized !== "1") {
      bar.setAttribute("aria-valuenow", s);
      bar.setAttribute("aria-valuetext", s + "% loaded");
      bar.dataset.initialized = "1";
      percent.textContent = s + "%";
    }
    fill.style.width =
      (hold ? value : Math.min(displayed, ready ? 100 : 99)) + "%";
  }

  function restorePage() {
    html.classList.remove("toy-loading");
    for (const o of locked) {
      if (o.overflow) o.el.style.setProperty("overflow", o.overflow, o.overflowPriority);
      else o.el.style.removeProperty("overflow");
      if (o.overscroll)
        o.el.style.setProperty("overscroll-behavior", o.overscroll, o.overscrollPriority);
      else o.el.style.removeProperty("overscroll-behavior");
    }
    for (const el of inertElements) el.inert = false;
    inertElements.clear();
    window.removeEventListener("wheel", prevent);
    window.removeEventListener("touchmove", prevent);
    window.removeEventListener("keydown", preventKeys);
  }

  function stopRuntime() {
    cancelAnimationFrame(raf);
    raf = 0;
    clearInterval(interval);
    clearTimeout(safety);
    clearTimeout(wakeTimer);
    clearTimeout(fadeTimer);
    clearTimeout(chooseTimer);
    mutations.disconnect();
    resources?.disconnect();
    canvasWatch?.disconnect();
    canvasWatch = null;
    soundBtn?.removeEventListener("click", onSoundClick);
    quietBtn?.removeEventListener("click", onQuietClick);
  }

  function cleanup(finished: boolean) {
    if (removed) return;
    removed = true;
    stopRuntime();
    restorePage();
    if (finished) {
      window.dispatchEvent(
        new CustomEvent("toy:loader-done", {
          detail: {
            reason: failed ? "fallback" : ready ? "ready" : "timeout",
            history,
          },
        }),
      );
      onDone();
    }
  }

  const soundBtn = root.querySelector(".tl-enter-sound");
  const quietBtn = root.querySelector(".tl-enter-quiet");

  function setEnterEnabled(on: boolean) {
    if (soundBtn instanceof HTMLButtonElement) soundBtn.disabled = !on;
    if (quietBtn instanceof HTMLButtonElement) quietBtn.disabled = !on;
  }

  function fade() {
    if (leaving || removed) return;
    leaving = true;
    choosing = false;
    clearTimeout(safety);
    clearTimeout(chooseTimer);
    root.classList.add("toy-loader--leaving");
    root.setAttribute("aria-hidden", "true");
    fadeTimer = window.setTimeout(
      () => cleanup(true),
      motion.matches ? 320 : 620,
    );
  }

  function enterQuietly() {
    if (leaving || removed) return;
    disableToySound();
    fade();
  }

  async function enterWithSound() {
    if (leaving || removed || !choosing) return;
    choosing = false;
    clearTimeout(chooseTimer);
    setEnterEnabled(false);
    try {
      await enableToySound();
      await playLoaderMeow();
    } catch {
      /* missing audio must never trap the visitor */
    }
    fade();
  }

  function showChoice() {
    if (leaving || removed || choosing) return;
    choosing = true;
    root.classList.add("toy-loader--awake", "toy-loader--choose");
    setEnterEnabled(true);
    if (!hold) chooseTimer = window.setTimeout(enterQuietly, 4000);
  }

  function finish() {
    if (finishing || leaving || removed || hold) return;
    finishing = true;
    clearTimeout(safety);
    showChoice();
  }

  function tick(now: number) {
    if (removed) return;
    const dt = Math.max(0, (now - last) / 1000);
    last = now;
    if (!hold) {
      const target = ready ? 100 : Math.min(99, total());
      if (target > displayed) {
        const next =
          displayed +
          (target - displayed) * (1 - Math.exp(-dt / (slow ? 0.28 : 0.13)));
        displayed = Math.max(displayed, next);
      }
      if (ready && displayed > 99.5) displayed = 100;
      if (ready && displayed === 100 && now - started >= MIN_DISPLAY) finish();
    } else if (held === 100 && ready) {
      showChoice();
    }
    paint();
  }
  function loop(now: number) {
    tick(now);
    if (!removed) raf = requestAnimationFrame(loop);
  }
  const interval = window.setInterval(() => tick(performance.now()), 100);

  function watchCanvas() {
    hideCanvas();
    if (canvasWatch) return;
    canvasWatch = new MutationObserver(() => {
      if (document.body.classList.contains("no-gl")) hideCanvas();
    });
    canvasWatch.observe(document.body, { childList: true, subtree: true });
  }

  function fallback() {
    if (hold || removed) return;
    failed = true;
    clearTimeout(wakeTimer);
    body.classList.add("no-gl");
    watchCanvas();
    if (!leaving) fade();
  }

  const onSoundClick = () => {
    void enterWithSound();
  };
  const onQuietClick = () => {
    enterQuietly();
  };
  soundBtn?.addEventListener("click", onSoundClick);
  quietBtn?.addEventListener("click", onQuietClick);

  const safety = hold
    ? 0
    : window.setTimeout(() => {
        if (removed || leaving) return;
        if (choosing) {
          enterQuietly();
          return;
        }
        if (ready) {
          fade();
        } else {
          failed = true;
          timedOut = true;
          body.classList.add("no-gl");
          watchCanvas();
          fade();
        }
      }, SAFETY_TIMEOUT);

  const painted = new Promise<void>((resolve) => {
    let done = false;
    const go = () => {
      if (!done) {
        done = true;
        resolve();
      }
    };
    requestAnimationFrame(() => setTimeout(go, 0));
    setTimeout(go, 120);
  });
  const images = [...root.querySelectorAll(".tl-bed, .tl-sleeping")];
  const beforeLoad = Promise.all([
    painted,
    Promise.race([
      Promise.all(
        images.map((img) =>
          img instanceof HTMLImageElement && img.decode
            ? img.decode().catch(() => {})
            : Promise.resolve(),
        ),
      ),
      sleep(400),
    ]),
  ]);

  paint();
  raf = requestAnimationFrame(loop);

  return {
    beforeLoad,
    webFonts,
    set,
    fontPart,
    async gate(ms = 850) {
      if (slow) await sleep(ms);
    },
    firstFrame() {
      if (ready) return;
      if (timedOut && body.classList.contains("no-gl")) {
        body.classList.remove("no-gl");
        showCanvas();
        canvasWatch?.disconnect();
        canvasWatch = null;
        failed = false;
      }
      if (failed) return;
      ready = true;
      for (const key of Object.keys(stages) as LoaderStage[]) set(key, 1);
    },
    fail: fallback,
    dispose() {
      cleanup(false);
    },
  };
}
