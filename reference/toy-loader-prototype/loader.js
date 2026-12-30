/* Isolated loader for the toy hero. Classic script: runs before Three.js.
   Demo controls: ?loader=slow and ?loader=hold&p=55 */
(() => {
  const root = document.getElementById('toy-loader');
  if (!root) return;

  const params = new URLSearchParams(location.search);
  const mode = params.get('loader');
  const hold = mode === 'hold';
  const slow = mode === 'slow';
  const requested = Number(params.get('p') ?? 55);
  const held = Number.isFinite(requested) ? Math.max(0, Math.min(100, Math.round(requested))) : 55;

  const bar = root.querySelector('[role="progressbar"]');
  const fill = root.querySelector('.tl-fill');
  const percent = root.querySelector('.tl-percent');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const started = performance.now();
  const MIN_DISPLAY = 1200;
  const SAFETY_TIMEOUT = slow ? 30000 : 12000;

  // Actual loading stages and their weights (sum = 100).
  const weights = { modules: 40, fonts: 20, scene: 15, shaders: 15, frame: 10 };
  const stages = { modules: 0, fonts: 0, scene: 0, shaders: 0, frame: 0 };
  const parts = { webfonts: 0, letters: 0, pill: 0, walltext: 0 };
  const history = [];
  let displayed = 0;
  let ready = false;
  let leaving = false;
  let removed = false;
  let failed = false;
  let raf = 0;
  let wakeTimer = 0;
  let fadeTimer = 0;
  let finishing = false;
  let last = performance.now();

  const html = document.documentElement;
  const body = document.body;
  const locked = [html, body].map(el => ({
    el,
    overflow: el.style.getPropertyValue('overflow'),
    overflowPriority: el.style.getPropertyPriority('overflow'),
    overscroll: el.style.getPropertyValue('overscroll-behavior'),
    overscrollPriority: el.style.getPropertyPriority('overscroll-behavior')
  }));
  html.classList.add('toy-loading');
  for (const { el } of locked) {
    el.style.setProperty('overflow', 'hidden', 'important');
    el.style.setProperty('overscroll-behavior', 'none', 'important');
  }

  const inertElements = new Set();
  function disableBackground(el) {
    if (el === root || el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.inert) return;
    el.inert = true;
    inertElements.add(el);
  }
  [...body.children].forEach(disableBackground);
  const mutations = new MutationObserver(records => {
    if (removed) return;
    for (const record of records) for (const node of record.addedNodes) {
      if (node.nodeType === 1 && node.parentElement === body) disableBackground(node);
    }
  });
  mutations.observe(body, { childList: true });

  const prevent = e => { if (e.cancelable) e.preventDefault(); };
  const preventKeys = e => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Spacebar'].includes(e.key)) prevent(e);
  };
  window.addEventListener('wheel', prevent, { passive: false });
  window.addEventListener('touchmove', prevent, { passive: false });
  window.addEventListener('keydown', preventKeys, { passive: false });

  const scriptURL = document.currentScript ? document.currentScript.src : new URL('./loader.js', location.href).href;
  const base = new URL('./', scriptURL);
  const moduleSizes = {
    'scene.js': 57241, 'cats.js': 17678, 'letters.js': 9431, 'live.js': 21261,
    'pill.js': 12627, 'softshadow.js': 4396, 'walltext.js': 20942,
    'vendor/three.module.js': 658900, 'vendor/three.core.js': 1474799,
    'vendor/addons/geometries/RoundedBoxGeometry.js': 6470,
    'vendor/addons/geometries/TextGeometry.js': 3312,
    'vendor/addons/loaders/FontLoader.js': 5364,
    'vendor/addons/utils/BufferGeometryUtils.js': 39153
  };
  const modulePaths = new Map(Object.entries(moduleSizes).map(([p, n]) => [new URL(p, base).pathname, n]));
  const totalModuleBytes = Object.values(moduleSizes).reduce((a, b) => a + b, 0);
  const loadedModules = new Set();

  function total() {
    return Object.keys(weights).reduce((sum, k) => sum + weights[k] * stages[k], 0);
  }
  function set(stage, value = 1) {
    if (!(stage in stages)) return;
    const v = Math.max(0, Math.min(1, value));
    if (stage === 'frame' && v > 0 && !ready) return;
    if (v <= stages[stage]) return;
    stages[stage] = v;
    history.push({ stage, value: v, total: Math.round(total() * 10) / 10, time: Math.round(performance.now() - started) });
  }

  let resources = null;
  try {
    resources = new PerformanceObserver(list => {
      for (const entry of list.getEntries()) {
        const path = new URL(entry.name, location.href).pathname;
        if (modulePaths.has(path)) loadedModules.add(path);
      }
      let bytes = 0;
      for (const p of loadedModules) bytes += modulePaths.get(p);
      // Only resolving the module import completes this stage.
      set('modules', Math.min(.95, bytes / totalModuleBytes));
    });
    resources.observe({ type: 'resource', buffered: true });
  } catch {}

  // Web fonts are 30% of the font stage; the three typeface-dependent groups share 70%.
  function fontPart(name) {
    if (!(name in parts) || parts[name]) return;
    parts[name] = 1;
    const value = parts.webfonts * .3 + (parts.letters + parts.pill + parts.walltext) / 3 * .7;
    set('fonts', value);
  }
  const webFonts = (async () => {
    try {
      if (document.fonts) {
        await Promise.all([
          document.fonts.load('400 16px Inter', "Shh, the cat is sleeping… 0123456789%"),
          document.fonts.load('500 28px Fraunces', 'zzz 0123456789%'),
          document.fonts.load('italic 400 28px "Instrument Serif"', 'I design it in Figma'),
        ]);
        await document.fonts.ready;
      }
    } catch {}
    fontPart('webfonts');
  })();

  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

  function paint() {
    let value;
    if (hold) value = held === 100 && !ready ? 99 : held;
    else value = Math.floor(displayed + 1e-6);
    if (!ready) value = Math.min(value, 99);
    const s = String(value);
    if (bar.getAttribute('aria-valuenow') !== s || bar.dataset.initialized !== '1') {
      bar.setAttribute('aria-valuenow', s);
      bar.setAttribute('aria-valuetext', s + '% loaded');
      bar.dataset.initialized = '1';
      percent.textContent = s + '%';
    }
    fill.style.width = (hold ? value : Math.min(displayed, ready ? 100 : 99)) + '%';
  }

  function cleanup() {
    if (removed) return;
    removed = true;
    cancelAnimationFrame(raf);
    clearInterval(interval);
    clearTimeout(safety);
    clearTimeout(wakeTimer);
    clearTimeout(fadeTimer);
    mutations.disconnect();
    if (resources) resources.disconnect();

    html.classList.remove('toy-loading');
    for (const o of locked) {
      if (o.overflow) o.el.style.setProperty('overflow', o.overflow, o.overflowPriority);
      else o.el.style.removeProperty('overflow');
      if (o.overscroll) o.el.style.setProperty('overscroll-behavior', o.overscroll, o.overscrollPriority);
      else o.el.style.removeProperty('overscroll-behavior');
    }
    for (const el of inertElements) el.inert = false;
    inertElements.clear();
    window.removeEventListener('wheel', prevent);
    window.removeEventListener('touchmove', prevent);
    window.removeEventListener('keydown', preventKeys);
    root.remove();
    window.dispatchEvent(new CustomEvent('toy:loader-done', {
      detail: { reason: failed ? 'fallback' : ready ? 'ready' : 'timeout', history }
    }));
  }

  function fade() {
    if (leaving || removed) return;
    leaving = true;
    clearTimeout(safety);
    root.classList.add('toy-loader--leaving');
    root.setAttribute('aria-hidden', 'true');
    fadeTimer = setTimeout(cleanup, motion.matches ? 320 : 620);
  }

  function finish() {
    if (finishing || leaving || removed || hold) return;
    finishing = true;
    clearTimeout(safety);
    if (motion.matches) {
      fade();
      return;
    }
    root.classList.add('toy-loader--awake');
    wakeTimer = setTimeout(fade, 480);
  }

  function tick(now) {
    if (removed) return;
    const dt = Math.max(0, ((now - last) / 1000));
    last = now;
    if (!hold) {
      const target = ready ? 100 : Math.min(99, total());
      if (target > displayed) {
        const next = displayed + (target - displayed) * (1 - Math.exp(-dt / (slow ? .28 : .13)));
        displayed = Math.max(displayed, next);
      }
      if (ready && displayed > 99.5) displayed = 100;
      if (ready && displayed === 100 && now - started >= MIN_DISPLAY) finish();
    } else if (held === 100 && ready && !motion.matches) {
      root.classList.add('toy-loader--awake');
    }
    paint();
  }
  function loop(now) {
    tick(now);
    if (!removed) raf = requestAnimationFrame(loop);
  }
  // Keeps completion moving if the browser throttles animation frames.
  const interval = setInterval(() => tick(performance.now()), 100);

  function fallback() {
    if (hold || removed) return;
    failed = true;
    clearTimeout(wakeTimer);
    body.classList.add('no-gl');
    const canvas = document.getElementById('gl');
    if (canvas) canvas.style.visibility = 'hidden';
    if (!leaving) fade();
  }

  const safety = hold ? 0 : setTimeout(() => {
    if (removed || leaving) return;
    if (ready) {
      fade();
    } else {
      failed = true;
      body.classList.add('no-gl');
      const canvas = document.getElementById('gl');
      if (canvas) canvas.style.visibility = 'hidden';
      timedOut = true;
      fade();
    }
  }, SAFETY_TIMEOUT);
  let timedOut = false;

  const painted = new Promise(resolve => {
    let done = false;
    const go = () => { if (!done) { done = true; resolve(); } };
    requestAnimationFrame(() => setTimeout(go, 0));
    setTimeout(go, 120);
  });
  const images = [...root.querySelectorAll('.tl-bed, .tl-sleeping')];
  const beforeLoad = Promise.all([
    painted,
    Promise.race([
      Promise.all(images.map(img => img.decode ? img.decode().catch(() => {}) : Promise.resolve())),
      sleep(400)
    ])
  ]);

  window.toyLoader = {
    beforeLoad,
    webFonts,
    set,
    fontPart,
    async gate(ms = 850) {
      if (slow) await sleep(ms);
    },
    firstFrame() {
      if (ready) return;
      // A late successful render replaces a timeout fallback.
      if (timedOut && body.classList.contains('no-gl')) {
        body.classList.remove('no-gl');
        const canvas = document.getElementById('gl');
        if (canvas) canvas.style.removeProperty('visibility');
        failed = false;
      }
      if (failed) return;
      ready = true;
      for (const k of Object.keys(stages)) set(k, 1);
    },
    fail: fallback,
    dispose: cleanup,
    get state() {
      return { stages: { ...stages }, displayed: Number(bar.getAttribute('aria-valuenow')), ready, leaving, removed, failed, history: [...history] };
    }
  };
  paint();
  raf = requestAnimationFrame(loop);
})();
