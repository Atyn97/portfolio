const FIRST_KEY = "toy-cat-speech-dismissed";
const SECOND_KEY = "toy-cube-speech-dismissed";
const SHOW_AFTER_MS = 5000;
const SECOND_AFTER_MS = 3500;
const HIDE_MS = 250;
const FIRST_TEXT = "You can pet the cats, they won't bite! 🐾";
const SECOND_TEXT = "You can play with my Rubik's cube too! Drag it anywhere you like.";
const CUBE_TEXT = {
  invite: "Put it on my table and I'll solve it for you!",
  done: "Done, here you go!",
};

const MISU_TEXT = "Careful with Misu! She gets a bit nervous around new people.";
const MISU_AFTER_MS = 600; // let the hiss land first
const MISU_OPEN_MS = 4500;

type Kind = "first" | "second" | "cube" | "misu";

type SceneApi = {
  projectSpeechAnchor: () => { x: number; y: number; visible: boolean } | null;
  projectHeadlineRect: () => {
    left: number;
    top: number;
    right: number;
    bottom: number;
  } | null;
  cubeMoved?: () => boolean;
};

function overlaps(
  a: { left: number; top: number; right: number; bottom: number },
  b: { left: number; top: number; right: number; bottom: number },
) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function portraitView() {
  const canvas = document.querySelector("#gl");
  if (!(canvas instanceof HTMLCanvasElement)) return window.innerWidth / window.innerHeight < 0.9;
  const w = canvas.clientWidth || window.innerWidth;
  const h = canvas.clientHeight || window.innerHeight;
  return w / h < 0.9;
}

export function startSpeechBubble(
  bubble: HTMLElement,
  scene: SceneApi,
): () => void {
  if (typeof window === "undefined") return () => {};
  if (document.body.classList.contains("no-gl")) return () => {};

  const firstDone = sessionStorage.getItem(FIRST_KEY) === "1";
  const secondDone = sessionStorage.getItem(SECOND_KEY) === "1";
  const tipsDone = firstDone && secondDone;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const textEl = bubble.querySelector(".toy-speech-text");
  const inner = bubble.querySelector(".toy-speech-inner");
  let timer = 0;
  let secondTimer = 0;
  let hideTimer = 0;
  let raf = 0;
  let shown = false;
  let hiding = false;
  let which: Kind | null = null;
  let firstDismissed = firstDone;
  let secondDismissed = secondDone;
  let petted = false;
  let cubeMoved = false;
  let stopped = false;
  let revealId = 0;
  let misuTimer = 0; // pending open, then the auto close
  let misuPending = false;
  let tipAfterCube = false;

  const setText = (text: string) => {
    if (textEl) textEl.textContent = text;
  };

  const markFirst = () => {
    firstDismissed = true;
    sessionStorage.setItem(FIRST_KEY, "1");
  };

  const markSecond = () => {
    secondDismissed = true;
    sessionStorage.setItem(SECOND_KEY, "1");
  };

  const place = () => {
    if (stopped || !shown) return;
    raf = requestAnimationFrame(place);

    const anchor = scene.projectSpeechAnchor();
    if (!anchor || !anchor.visible) return;

    const width = bubble.offsetWidth || 240;
    const height = bubble.offsetHeight || 64;
    const pad = 12;
    let left = anchor.x;
    let top = anchor.y;

    const half = width / 2;
    left = Math.min(window.innerWidth - pad - half, Math.max(pad + half, left));
    top = Math.min(window.innerHeight - pad, Math.max(pad + height + 10, top));

    const rect = {
      left: left - half,
      right: left + half,
      top: top - height - 10,
      bottom: top,
    };
    const headline = scene.projectHeadlineRect();
    if (headline && overlaps(rect, headline)) {
      const shiftRight = headline.right + pad + half;
      const shiftLeft = headline.left - pad - half;
      if (shiftRight + half <= window.innerWidth - pad) left = shiftRight;
      else if (shiftLeft - half >= pad) left = shiftLeft;
      else top = Math.min(window.innerHeight - pad, headline.bottom + height + 18);
    }

    bubble.style.left = `${left}px`;
    bubble.style.top = `${top}px`;
  };

  // Shows the bubble with one pop. Replacing an open message replays it.
  const reveal = (kind: Kind) => {
    const id = ++revealId;
    void bubble.offsetWidth; // apply the starting style so the fade-in runs
    requestAnimationFrame(() => {
      if (stopped || !shown || hiding || which !== kind || id !== revealId) return;
      if (bubble.classList.contains("is-visible")) {
        bubble.classList.remove("is-visible");
        void bubble.offsetWidth;
      }
      bubble.classList.add("is-visible");
      window.dispatchEvent(new Event("toy:bubble-pop"));
    });
  };

  const startHide = () => {
    hiding = true;
    // Shrink from wherever the pop or float animation currently is.
    if (inner) bubble.style.setProperty("--hide-from", getComputedStyle(inner).transform);
    bubble.classList.add("is-hiding");
    bubble.classList.remove("is-visible");
  };

  const show = (kind: "first" | "second") => {
    if (stopped) return;
    if (kind === "first" && !firstDismissed && which === "cube") {
      // Wait for the cube bubble to finish.
      timer = window.setTimeout(() => show("first"), SHOW_AFTER_MS);
      return;
    }
    if (shown || hiding) return;
    if (kind === "first" && firstDismissed) return;
    if (kind === "second") {
      if (secondDismissed || cubeMoved || scene.cubeMoved?.() || portraitView()) return;
      if (!firstDismissed) return;
    }
    which = kind;
    shown = true;
    setText(kind === "first" ? FIRST_TEXT : SECOND_TEXT);
    bubble.hidden = false;
    bubble.classList.toggle("is-reduced", reduceMotion.matches);
    bubble.classList.remove("is-hiding");
    reveal(kind);
    raf = requestAnimationFrame(place);
  };

  const finishHide = () => {
    bubble.hidden = true;
    bubble.classList.remove("is-hiding", "is-reduced", "is-visible");
    bubble.style.removeProperty("--hide-from");
    shown = false;
    hiding = false;
    which = null;
    cancelAnimationFrame(raf);
    raf = 0;
  };

  const hide = (kind: "first" | "second") => {
    if (stopped) return;
    if (kind === "first") {
      window.clearTimeout(timer);
      timer = 0;
      markFirst();
    } else {
      window.clearTimeout(secondTimer);
      secondTimer = 0;
      markSecond();
    }
    if (!shown || which !== kind) return;
    if (hiding) return;
    startHide();
    hideTimer = window.setTimeout(() => {
      finishHide();
      if (kind === "first") scheduleSecond();
    }, HIDE_MS);
  };

  const scheduleSecond = () => {
    if (stopped || secondDismissed || cubeMoved || scene.cubeMoved?.() || !petted) return;
    if (portraitView()) return;
    if (!firstDismissed || shown || hiding || misuPending) return;
    window.clearTimeout(secondTimer);
    secondTimer = window.setTimeout(() => show("second"), SECOND_AFTER_MS);
  };

  const onPet = () => {
    petted = true;
    if (shown && which === "first") {
      hide("first");
      return;
    }
    if (!firstDismissed) {
      window.clearTimeout(timer);
      timer = 0;
      markFirst();
    }
    scheduleSecond();
  };

  const onCube = () => {
    cubeMoved = true;
    window.clearTimeout(secondTimer);
    secondTimer = 0;
    if (shown && which === "second") hide("second");
    else markSecond();
  };

  const onResize = () => {
    if (portraitView() && shown && which === "second") hide("second");
    else if (!portraitView()) scheduleSecond();
  };

  const clearMisu = () => {
    window.clearTimeout(misuTimer);
    misuTimer = 0;
    misuPending = false;
  };

  const showMisu = () => {
    clearMisu();
    if (stopped) return;
    if (which === "cube") {
      scheduleSecond();
      return;
    }
    // An open cube tip steps aside without being dismissed and returns afterwards.
    window.clearTimeout(hideTimer);
    window.clearTimeout(secondTimer);
    cancelAnimationFrame(raf);
    which = "misu";
    shown = true;
    hiding = false;
    setText(MISU_TEXT);
    bubble.hidden = false;
    bubble.classList.toggle("is-reduced", reduceMotion.matches);
    bubble.classList.remove("is-hiding");
    reveal("misu");
    place();
    misuTimer = window.setTimeout(() => {
      misuTimer = 0;
      if (stopped || which !== "misu" || hiding) return;
      startHide();
      hideTimer = window.setTimeout(() => {
        finishHide();
        scheduleSecond();
      }, HIDE_MS);
    }, MISU_OPEN_MS);
  };

  const onMisuPet = (event: Event) => {
    if (stopped) return;
    if ((event as CustomEvent<{ cat?: string }>).detail?.cat !== "tiramisu") return;
    if (misuTimer) return; // already open or about to open
    if (which === "cube" && !hiding) return;
    window.clearTimeout(secondTimer);
    secondTimer = 0;
    misuPending = true;
    misuTimer = window.setTimeout(showMisu, MISU_AFTER_MS);
  };

  // Cube-solving bubbles take over the same bubble and ignore the dismissed tips.
  const onCubeSpeech = (event: Event) => {
    if (stopped) return;
    const say = (event as CustomEvent<{ say: keyof typeof CUBE_TEXT | null }>).detail?.say;
    if (say && CUBE_TEXT[say]) {
      if (which === "misu" || misuPending) tipAfterCube = true;
      clearMisu();
      window.clearTimeout(hideTimer);
      window.clearTimeout(secondTimer);
      cancelAnimationFrame(raf);
      which = "cube";
      shown = true;
      hiding = false;
      setText(CUBE_TEXT[say]);
      bubble.hidden = false;
      bubble.classList.toggle("is-reduced", reduceMotion.matches);
      bubble.classList.remove("is-hiding");
      reveal("cube");
      place();
      return;
    }
    if (!shown || which !== "cube" || hiding) return;
    startHide();
    hideTimer = window.setTimeout(() => {
      finishHide();
      if (!firstDismissed && !tipsDone) {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => show("first"), SHOW_AFTER_MS);
      }
      if (tipAfterCube) {
        tipAfterCube = false;
        scheduleSecond();
      }
    }, HIDE_MS);
  };

  window.addEventListener("toy:cube-speech", onCubeSpeech);
  window.addEventListener("toy:cat-petted", onMisuPet);
  if (!tipsDone) {
    window.addEventListener("toy:cat-petted", onPet);
    window.addEventListener("toy:cube-moved", onCube);
    window.addEventListener("resize", onResize);
  }
  if (!firstDismissed) timer = window.setTimeout(() => show("first"), SHOW_AFTER_MS);

  return () => {
    stopped = true;
    window.clearTimeout(timer);
    window.clearTimeout(secondTimer);
    window.clearTimeout(hideTimer);
    clearMisu();
    cancelAnimationFrame(raf);
    if (which === "cube" || which === "misu") finishHide();
    window.removeEventListener("toy:cube-speech", onCubeSpeech);
    window.removeEventListener("toy:cat-petted", onMisuPet);
    window.removeEventListener("toy:cat-petted", onPet);
    window.removeEventListener("toy:cube-moved", onCube);
    window.removeEventListener("resize", onResize);
  };
}
