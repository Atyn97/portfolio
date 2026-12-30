const CAT_NAMES = {
  waffle: "Waffle",
  cookie: "Cookie",
  tiramisu: "Tiramisu",
} as const;

type CatId = keyof typeof CAT_NAMES;

type SceneApi = {
  projectCatAnchor: (
    cat: CatId,
  ) => { x: number; y: number; visible: boolean } | null;
};

type TagState = {
  id: CatId;
  el: HTMLDivElement;
  visible: boolean;
  hiding: boolean;
  hideTimer: number;
};

function isCatId(value: unknown): value is CatId {
  return value === "waffle" || value === "cookie" || value === "tiramisu";
}

function overlaps(
  a: { left: number; top: number; right: number; bottom: number },
  b: { left: number; top: number; right: number; bottom: number },
) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

export function startCatNames(scene: SceneApi): () => void {
  if (typeof window === "undefined") return () => {};
  if (document.body.classList.contains("no-gl")) return () => {};

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const tags = new Map<CatId, TagState>();
  let raf = 0;
  let stopped = false;

  for (const id of Object.keys(CAT_NAMES) as CatId[]) {
    const el = document.createElement("div");
    el.className = "toy-cat-name";
    el.setAttribute("aria-hidden", "true");
    el.textContent = CAT_NAMES[id];
    el.hidden = true;
    document.body.appendChild(el);
    tags.set(id, { id, el, visible: false, hiding: false, hideTimer: 0 });
  }

  const bubbleRect = () => {
    const bubble = document.querySelector(".toy-speech");
    if (!(bubble instanceof HTMLElement) || bubble.hidden) return null;
    const rect = bubble.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return null;
    return rect;
  };

  const place = (tag: TagState) => {
    const anchor = scene.projectCatAnchor(tag.id);
    if (!anchor || !anchor.visible) return;

    const width = tag.el.offsetWidth || 64;
    const height = tag.el.offsetHeight || 24;
    const pad = 10;
    let left = anchor.x;
    let top = anchor.y;

    const half = width / 2;
    left = Math.min(window.innerWidth - pad - half, Math.max(pad + half, left));
    top = Math.min(window.innerHeight - pad, Math.max(pad + height, top));

    const rect = {
      left: left - half,
      right: left + half,
      top: top - height,
      bottom: top,
    };
    const speech = bubbleRect();
    if (speech && overlaps(rect, speech)) {
      const up = speech.top - 8;
      const right = speech.right + pad + half;
      const leftShift = speech.left - pad - half;
      if (up - height >= pad) top = up;
      else if (right + half <= window.innerWidth - pad) left = right;
      else if (leftShift - half >= pad) left = leftShift;
      else top = Math.min(window.innerHeight - pad, speech.bottom + height + 8);
    }

    tag.el.style.left = `${left}px`;
    tag.el.style.top = `${top}px`;
  };

  const tick = () => {
    if (stopped) return;
    let any = false;
    for (const tag of tags.values()) {
      if (!tag.visible && !tag.hiding) continue;
      any = true;
      place(tag);
    }
    raf = any ? requestAnimationFrame(tick) : 0;
  };

  const startTick = () => {
    if (!raf && !stopped) raf = requestAnimationFrame(tick);
  };

  const show = (id: CatId) => {
    const tag = tags.get(id);
    if (!tag || stopped) return;
    if (tag.visible && !tag.hiding) {
      startTick();
      return;
    }
    window.clearTimeout(tag.hideTimer);
    tag.hideTimer = 0;
    tag.hiding = false;
    tag.visible = true;
    tag.el.hidden = false;
    tag.el.classList.toggle("is-reduced", reduceMotion.matches);
    tag.el.classList.remove("is-hiding");
    place(tag);
    requestAnimationFrame(() => {
      if (!stopped && tag.visible && !tag.hiding) tag.el.classList.add("is-visible");
    });
    startTick();
  };

  const hide = (id: CatId) => {
    const tag = tags.get(id);
    if (!tag || stopped || !tag.visible || tag.hiding) return;
    tag.hiding = true;
    tag.el.classList.add("is-hiding");
    tag.el.classList.remove("is-visible");
    tag.hideTimer = window.setTimeout(() => {
      tag.el.hidden = true;
      tag.el.classList.remove("is-hiding", "is-reduced", "is-visible");
      tag.visible = false;
      tag.hiding = false;
      tag.hideTimer = 0;
    }, reduceMotion.matches ? 0 : 300);
  };

  const onPet = (event: Event) => {
    const cat = (event as CustomEvent<{ cat?: string }>).detail?.cat;
    if (isCatId(cat)) show(cat);
  };
  const onEnd = (event: Event) => {
    const cat = (event as CustomEvent<{ cat?: string }>).detail?.cat;
    if (isCatId(cat)) hide(cat);
  };

  window.addEventListener("toy:cat-petted", onPet);
  window.addEventListener("toy:cat-pet-ended", onEnd);

  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
    window.removeEventListener("toy:cat-petted", onPet);
    window.removeEventListener("toy:cat-pet-ended", onEnd);
    for (const tag of tags.values()) {
      window.clearTimeout(tag.hideTimer);
      tag.el.remove();
    }
    tags.clear();
  };
}
