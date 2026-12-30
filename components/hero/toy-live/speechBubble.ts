const STORAGE_KEY = "toy-cat-speech-dismissed";
const SHOW_AFTER_MS = 5000;
const HIDE_MS = 250;

type SceneApi = {
  projectSpeechAnchor: () => { x: number; y: number; visible: boolean } | null;
  projectHeadlineRect: () => {
    left: number;
    top: number;
    right: number;
    bottom: number;
  } | null;
};

function overlaps(
  a: { left: number; top: number; right: number; bottom: number },
  b: { left: number; top: number; right: number; bottom: number },
) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

export function startSpeechBubble(
  bubble: HTMLElement,
  scene: SceneApi,
): () => void {
  if (typeof window === "undefined") return () => {};
  if (document.body.classList.contains("no-gl")) return () => {};
  if (sessionStorage.getItem(STORAGE_KEY) === "1") return () => {};

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let timer = 0;
  let hideTimer = 0;
  let raf = 0;
  let shown = false;
  let dismissed = false;
  let stopped = false;

  const markDismissed = () => {
    dismissed = true;
    sessionStorage.setItem(STORAGE_KEY, "1");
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

  const show = () => {
    if (stopped || dismissed || shown) return;
    shown = true;
    bubble.hidden = false;
    bubble.classList.toggle("is-reduced", reduceMotion.matches);
    bubble.classList.remove("is-hiding");
    requestAnimationFrame(() => {
      if (!stopped && shown && !dismissed) bubble.classList.add("is-visible");
    });
    raf = requestAnimationFrame(place);
  };

  const hide = () => {
    if (stopped) return;
    window.clearTimeout(timer);
    timer = 0;
    if (!shown) {
      markDismissed();
      return;
    }
    if (dismissed) return;
    markDismissed();
    bubble.classList.add("is-hiding");
    bubble.classList.remove("is-visible");
    hideTimer = window.setTimeout(() => {
      bubble.hidden = true;
      bubble.classList.remove("is-hiding", "is-reduced");
      shown = false;
      cancelAnimationFrame(raf);
      raf = 0;
    }, HIDE_MS);
  };

  const onPet = () => hide();
  window.addEventListener("toy:cat-petted", onPet);
  timer = window.setTimeout(show, SHOW_AFTER_MS);

  return () => {
    stopped = true;
    window.clearTimeout(timer);
    window.clearTimeout(hideTimer);
    cancelAnimationFrame(raf);
    window.removeEventListener("toy:cat-petted", onPet);
  };
}
