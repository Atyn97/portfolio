# Sleeping cat loading screen

Approved loading screen for Fatin's toy 3D portfolio hero. Keep this design unchanged.

## Run the prototype

Serve this folder over HTTP (do not open `index.html` as a file):

```powershell
python -m http.server 8000
```

Open `http://localhost:8000/index.html`.

- Normal: `index.html`
- Slow demo: `index.html?loader=slow`. This delays the stages for demonstration and extends the safety timeout to 30 seconds.
- Frozen screenshot: `index.html?loader=hold&p=55`. `p` is clamped to 0–100 and defaults to 55. Hold mode stays on screen and disables the safety timeout. With `p=100`, it shows 99% until the hero has rendered its first frame.

## Files

- `index.html`: static `#toy-loader` markup at the start of the body, image preloads, and the startup script.
- `loader.css`: appearance and animations.
- `loader.js`: standalone controller, exposed as `window.toyLoader`.
- `loader-assets/bed.webp`, `cat-sleeping.webp`, `cat-awake-eyes.webp`: pre-rendered transparent images. The bed and cat are separate so only the cat breathes; the eyes image is overlaid when the cat wakes.
- `screens/loader-*.png`: reference screenshots.
- The remaining hero, font and `vendor/` files run the reference hero.

## Progress

| Stage | Weight | When it advances |
| --- | ---: | --- |
| `modules` | 40% | A `PerformanceObserver` tracks completed downloads of the known module files, up to 95% of this stage. Resolving `import('./scene.js')` completes it. |
| `fonts` | 20% | Web fonts count for 30% of this stage (6 points). The letters, availability pill and wall text share the other 70% equally (about 4.67 points each). Each reports through `fontPart()`. |
| `scene` | 15% | The synchronous scene construction has finished. |
| `shaders` | 15% | `renderer.compileAsync(scene, camera)` has resolved. |
| `frame` | 10% | The hero has rendered its first frame. |

The displayed value is smoothed toward the actual total and never decreases. It stays at 99% or below until the first frame, even if every other stage is done.

## Behaviour

- **Exit:** Show the loader for at least 1.2 seconds. At 100%, the cat opens its eyes for 480 ms, then the loader fades over 600 ms and is removed from the DOM (the removal timer is 620 ms).
- **Fallback:** If the module fails to load, WebGL cannot start, shader compilation fails, or the first frame throws, `fail()` adds `no-gl` to the body, hides the canvas and fades to the existing flat HTML fallback. If only the typeface files fail, the hero keeps its existing text fallbacks and the loader can still finish.
- **Timeout:** After 12 seconds, reveal the page. If the first frame has not rendered, show the existing fallback. If the first frame rendered but the exit had not started, fade out. If the hero renders successfully after a timeout, that late first frame removes the timeout fallback and restores the canvas.
- **Reduced motion:** `prefers-reduced-motion: reduce` disables breathing, the floating z letters and the eye-opening animation. The loader uses a plain 300 ms fade.
- **Accessibility:** The bar has `role="progressbar"`, a label, `aria-valuemin="0"`, `aria-valuemax="100"`, `aria-valuenow` and `aria-valuetext`. The cat artwork is decorative.
- **Scroll lock:** While loading, add `toy-loading` to `<html>`, hide overflow on `<html>` and `<body>`, block wheel, touch and scrolling keys, and make the background inert. Cleanup restores the previous inline styles and only removes `inert` from elements the loader made inert.

## Exact differences between this prototype and the approved hero

Compared with the approved standalone hero (`toy-live-hero-prototype`), only `index.html` and `scene.js` among the existing hero files changed. `cats.js`, `letters.js`, `live.js`, `live-src.ts`, `pill.js`, `softshadow.js`, `walltext.js`, the fonts and `vendor/` are identical. The hero's appearance, cat models and other scene content are unchanged.

Added files: `loader.js`, `loader.css`, the three WebP files in `loader-assets/`, this document, and the loader screenshots.

### index.html

1. Added preloads for `bed.webp` and `cat-sleeping.webp`, a stylesheet link to `loader.css`, and a `<noscript>` rule that hides the loader.
2. Added the `#toy-loader` markup and a classic `<script src="./loader.js">` at the beginning of the body.
3. Replaced the static import of `init` from `./scene.js` with this startup sequence:
   - Wait for `loader.beforeLoad` (first paint and loader images, with short limits).
   - Dynamically import `./scene.js`, then call `loader.set('modules', 1)`.
   - Wait for `loader.webFonts`, then call `init(document.getElementById('gl'), loader)`.
   - Any thrown error adds `no-gl` and calls `loader.fail()`.

### scene.js

See "Exact scene.js diff" at the end of this document. In summary:

1. `init(canvas)` becomes `init(canvas, loader = null)`.
2. The promise chains for `createLetters`, `createPill` and `createWallText` are saved as `lettersReady`, `pillReady` and `wallTextReady`. Each gets a `.finally()` calling `loader?.fontPart('letters')`, `'pill'` or `'walltext'`. The existing fallback catches remain.
3. The animation loop catches errors during the first frame and calls `loader.fail()`. After the first successful update, it schedules `loader.firstFrame()` on the next animation frame.
4. Without a loader, the original immediate start remains. With a loader, the scene reports `scene` complete, waits for all three text promises and `loader.webFonts`, compiles shaders with `renderer.compileAsync()`, reports `shaders` complete, and then starts the loop. A compilation error calls `loader.fail()`.
5. `loader.gate()` calls only wait in the `?loader=slow` demo.

## Port to Next.js 16 / React 19 / TypeScript

The portfolio already has the toy hero in `components/hero/toy-live/`, rendered by `components/Hero.tsx` through `ToyLiveHeroMount.tsx`. **Apply the hooks to the existing portfolio files; do not overwrite them with the prototype.** The portfolio version has later additions: plant interactions (`plants.js`), the interactive cube (`cube.js`), the speech bubble (`speechBubble.ts`), cat changes, and cleanup on unmount.

Existing files: `cats.js`, `cube.js`, `letters.js`, `live.js`, `pill.js`, `plants.js`, `scene.d.ts`, `scene.js`, `softshadow.js`, `speechBubble.ts`, `toy-live-hero.css`, `ToyLiveHero.tsx`, `ToyLiveHeroMount.tsx`, `walltext.js`.

### 1. Files and images

Create:

- `components/hero/toy-live/ToyLoader.tsx`: the loader markup and its React lifecycle.
- `components/hero/toy-live/toy-loader.ts`: the controller ported from `loader.js` to a typed ES module.
- `components/hero/toy-live/loader.css`: a copy of this `loader.css`, with the small adaptations below.

Copy the three WebP files to `public/loader-assets/`:

- `public/loader-assets/bed.webp`
- `public/loader-assets/cat-sleeping.webp`
- `public/loader-assets/cat-awake-eyes.webp`

Use root-relative URLs such as `/loader-assets/bed.webp`. Use plain `<img>` elements or `next/image` with the same classes and dimensions; do not lazy-load the bed or sleeping cat. Preload those two images with `preload` from `react-dom`, and set `fetchPriority="high"`.

### 2. Server-render the loader

The loader markup **must be present in the initial server HTML**, so the cat appears before hydration and before the 3D chunk downloads.

- Render `<ToyLoader />` directly from the Server Component `components/Hero.tsx`, as a sibling of `<ToyLiveHeroMount />`, or from `app/page.tsx`.
- `ToyLoader.tsx` can be a normal `"use client"` component imported directly: Next.js still pre-renders it to HTML. **Do not** load it with `next/dynamic(..., { ssr: false })`, and do not place it inside the dynamically loaded `ToyLiveHero.tsx`.
- Keep `ToyLiveHeroMount.tsx` as the `next/dynamic` wrapper with `ssr: false`. Do not statically import `scene.js` or `three` into `ToyLoader`, `toy-loader.ts` or `Hero.tsx`.
- Verify by viewing the server HTML response (`View Source`): it should contain `id="toy-loader"` and the cat image.

The hero section may clip its contents or create a containing block or stacking context. Make the loader cover the whole viewport, including the navigation. If its ancestors restrict `position: fixed`, render the same server-rendered loader at the top of `app/page.tsx`. Check z-index against the navigation.

### 3. Convert the controller

Replace the automatically running IIFE in `loader.js` with an exported factory. Access `window`, `document` and `location` only when that factory runs in the browser.

```ts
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

export function createToyLoader(
  root: HTMLElement,
  onDone: () => void,
): ToyLoaderController;
```

Share one controller instance between the loader and the hero through a small, browser-only module store in `toy-loader.ts` (a React context also works). Provide a way for the hero to wait until the controller exists, for example `getToyLoader(): ToyLoaderController | null` and a subscribe function, because React runs child effects before parent effects. Do not require `window.toyLoader`. Once the loader has finished, the hero should continue normally without creating a second loader.

Adapt these prototype details:

- **Bundled modules:** The prototype's `moduleSizes` and `document.currentScript` refer to standalone files, which Next.js bundles into different chunks. Remove that file observer, or replace it with progress from `_next/static` chunks. Call `set('modules', 1)` when the dynamic import of `./scene` resolves.
- **Fonts:** `next/font` generates its own font-family names. Replace the literal `Inter`, `Fraunces` and `Instrument Serif` in `document.fonts.load()` with the computed CSS variables `--font-inter`, `--font-fraunces` and `--font-instrument` (add italic for Instrument Serif). Map the loader's font variables `--sans` and `--serif` to `--font-inter` and `--font-fraunces` if the portfolio does not already define them.
- **Background inert:** The prototype makes direct children of `<body>` inert, except the loader itself. If the loader is nested inside the page, walk from the loader up to `<body>` and make the siblings at each level inert. This disables the navigation and the rest of the page without disabling the loader. Also handle the overlay links that `walltext.js` appends to `<body>`.
- **React owns the DOM:** Do not call `root.remove()` on a React-rendered element. In cleanup, restore the page and call `onDone()`; the component then sets state to stop rendering the loader. On an early unmount, only clean up and leave DOM removal to React.

### 4. Real progress hooks

`ToyLiveHero.tsx` currently waits for `document.fonts.ready`, dynamically imports `./scene`, and calls `init(canvasRef.current)`. Change it as follows:

```ts
const loader = await waitForToyLoader(); // resolves when the controller exists; returns null if already finished
if (cancelled) return;
await loader?.beforeLoad;
if (cancelled) return;
await loader?.gate(650);

const { init } = await import("./scene");
if (cancelled || !canvasRef.current) return;
loader?.set("modules", 1);
await loader?.gate();

await (loader ? loader.webFonts : document.fonts.ready);
if (cancelled || !canvasRef.current) return;

const scene = init(canvasRef.current, loader);
destroy = scene.destroy;
```

Keep the existing speech-bubble startup. On an error, keep `document.body.classList.add("no-gl")` and also call `loader?.fail()`. If the loader has already finished because of an earlier timeout, still allow the hero to load; passing `null` retains the immediate scene start.

In `components/hero/toy-live/scene.js`, add the hooks from the exact diff below, adapting them to the current code:

1. Change to `export function init(canvas, loader = null)`.
2. Save the existing `createLetters`, `createPill` and `createWallText` chains as `lettersReady`, `pillReady` and `wallTextReady`, keeping their `signal` arguments and disposal checks. Append `.finally(() => { if (!disposed) loader?.fontPart(...); })` to each.
3. Add `let firstFrame = true;` near the loop. Inside `loop()`, keep `if (manual || disposed) return;`. Wrap `update(dt)` so a first-frame error calls `loader.fail()`. After a successful first update, schedule the following, storing its animation-frame id so `destroy()` can cancel it:

   ```js
   firstFrame = false;
   firstFrameRaf = requestAnimationFrame(() => {
     if (!disposed) loader?.firstFrame();
   });
   ```

4. Replace the initial `raf = requestAnimationFrame(loop);` with the delayed start. Without a loader, start immediately as before. With a loader:

   ```js
   loader.set("scene", 1);
   (async () => {
     await loader.gate(650);
     if (disposed) return;
     await Promise.all([lettersReady, pillReady, wallTextReady, loader.webFonts]);
     if (disposed) return;
     await loader.gate();
     if (disposed) return;
     await renderer.compileAsync(scene, camera);
     if (disposed) return;
     loader.set("shaders", 1);
     await loader.gate();
     if (disposed) return;
     last = performance.now();
     raf = requestAnimationFrame(loop);
   })().catch((e) => {
     if (disposed) return;
     console.error(e);
     loader.fail();
   });
   ```

5. **Preserve the synchronous return value of `init()`.** In the standalone prototype, `init()` returns a promise, but the portfolio's `init()` returns `{ destroy, projectSpeechAnchor, projectHeadlineRect }`. Keep returning that object immediately while the async sequence runs in the background.
6. Update `scene.d.ts`:

   ```ts
   export function init(
     canvas: HTMLCanvasElement,
     loader?: ToyLoaderController | null,
   ): ToyLiveScene;
   ```

   Import the type with `import type`.

### 5. Fallback, timeout, reduced motion and scroll lock

- Keep the fallback in `components/Hero.tsx` (`.scene-fallback`) and the existing `body.no-gl` behaviour. On fatal errors, call `fail()`.
- `ToyLiveHero.tsx` currently removes `no-gl` immediately after `init()` returns. Do not let that hide a fallback caused by the 12-second timeout unless the hero has actually rendered.
- Start the 12-second timer when the loader controller starts, independently of the hero chunk, so it also fires if that chunk never loads. Keep the minimum display time of 1.2 seconds for a successful load.
- If the canvas did not exist when the timeout or error happened, hide it when it later mounts while the fallback is active, unless a late first frame restores it.
- Preserve the reduced-motion CSS and the controller's reduced-motion branch. Read the media query only on the client.
- The prototype locks scrolling when its classic script runs. To lock scrolling before React hydrates, add a CSS rule that applies whenever the server-rendered loader exists:

  ```css
  html:has(#toy-loader),
  html:has(#toy-loader) body {
    overflow: hidden !important;
    overscroll-behavior: none;
  }
  ```

  Keep the prototype's saved and restored inline styles, event blocking and inert handling. Add a server-rendered `<noscript>` style that hides `#toy-loader` if JavaScript is disabled.

### 6. Cleanup and React Strict Mode

- Start the controller in `useEffect` or `useLayoutEffect` in `ToyLoader.tsx`, using a ref to the server-rendered root. Return a cleanup function that calls `dispose()`.
- `dispose()` must cancel animation frames and the interval, clear the safety, wake and fade timers, disconnect observers, remove window listeners, restore scrolling and remove inert states. The prototype's `cleanup()` already does all of this.
- React Strict Mode in development mounts, unmounts and remounts effects. Keep the same server-rendered element on that first cleanup and reset any classes, attributes and inline styles the controller changed on it before initializing again, so only one loader and one timer remain active.
- Clear the shared store reference only if it still points to the disposed instance.
- In `ToyLiveHero.tsx` and `scene.js`, preserve the existing `cancelled` and `disposed` checks. Cancel the pending first-frame notification on destroy, and ignore late callbacks from a destroyed scene.

### 7. Verification

Run `npm run dev` and `npm run build`, and fix TypeScript or lint errors. Compare with the screenshots on desktop and mobile. Check a throttled load, successful handover to the hero, no WebGL, the 12-second timeout, reduced motion, restored scrolling, and unmounting during load. Do not change other sections, and do not commit anything until Fatin has reviewed the result.

## Exact scene.js diff

The following is the complete diff from the approved standalone hero to this loading-screen prototype.

```diff
--- approved/scene.js
+++ loader-prototype/scene.js
@@ -42,7 +42,7 @@
   key: '#E9DCCB',
 };
 
-export function init(canvas) {
+export function init(canvas, loader = null) {
   let letters = null;
   let wallText = null;
   let pill = null;
@@ -1059,7 +1059,7 @@
     bottom: document.getElementById('introBottom'),
   };
 
-  createLetters({ scene, camera, canvas, reduceMotion }).then((L) => {
+  const lettersReady = createLetters({ scene, camera, canvas, reduceMotion }).then((L) => {
     letters = L;
     const w = canvas.clientWidth || canvas.parentElement.clientWidth;
     const h = canvas.clientHeight || canvas.parentElement.clientHeight;
@@ -1068,10 +1068,10 @@
   }).catch((e) => {
     console.error('3D intro letters failed, showing the flat intro instead', e);
     document.body.classList.add('letters-fallback');
-  });
+  }).finally(() => loader?.fontPart('letters'));
 
   // ---------------------------------------------------------------- floating 3D availability pill
-  createPill({ scene, camera, canvas, reduceMotion }).then((P) => {
+  const pillReady = createPill({ scene, camera, canvas, reduceMotion }).then((P) => {
     pill = P;
     camera.updateMatrixWorld();
     placeNeutralCamera(); 
@@ -1080,10 +1080,10 @@
     document.body.classList.add('pill3d');
   }).catch((e) => {
     console.error('3D availability pill failed, showing the flat pill instead', e);
-  });
+  }).finally(() => loader?.fontPart('pill'));
 
   // ---------------------------------------------------------------- raised wall lettering + 3D buttons (later 30 Dec pass)
-  createWallText({ scene, camera, canvas, reduceMotion }).then((W) => {
+  const wallTextReady = createWallText({ scene, camera, canvas, reduceMotion }).then((W) => {
     wallText = W;
     const w = canvas.clientWidth || canvas.parentElement.clientWidth;
     const h = canvas.clientHeight || canvas.parentElement.clientHeight;
@@ -1093,7 +1093,7 @@
     document.body.classList.add("wall3d");
   }).catch((e) => {
     console.error('3D wall lettering failed, showing the flat intro text instead', e);
-  });
+  }).finally(() => loader?.fontPart('walltext'));
 
   // ---------------------------------------------------------------- intro locked to the wall
   // The HTML intro (#introHost) is mapped onto a rectangle on the wall plane with a CSS
@@ -1229,14 +1229,45 @@
 
   let last = performance.now();
   const manual = false;
+  let firstFrame = true;
   function loop(now) {
     if (manual) return;
     const dt = Math.min(0.1, (now - last) / 1000);
     last = now;
-    update(dt);
+    try {
+      update(dt);
+    } catch (e) {
+      if (loader && firstFrame) {
+        console.error(e);
+        loader.fail();
+        return;
+      }
+      throw e;
+    }
+    if (firstFrame) {
+      firstFrame = false;
+      requestAnimationFrame(() => loader?.firstFrame());
+    }
     requestAnimationFrame(loop);
   }
-  requestAnimationFrame(loop);
-
   document.body.classList.add('gl-ready');
+
+  if (!loader) {
+    requestAnimationFrame(loop);
+    return;
+  }
+  loader.set('scene', 1);
+  return (async () => {
+    await loader.gate(650);
+    await Promise.all([lettersReady, pillReady, wallTextReady, loader.webFonts]);
+    await loader.gate();
+    await renderer.compileAsync(scene, camera);
+    loader.set('shaders', 1);
+    await loader.gate();
+    last = performance.now();
+    requestAnimationFrame(loop);
+  })().catch((e) => {
+    console.error(e);
+    loader.fail();
+  });
 }
```
