# Toy live hero: approved source handoff for Grok Build

This is the current toy-style Three.js portfolio hero that Fatin approved. Reproduce this version exactly. **Do not commit anything yet.**

The headline reads only **"Hi, I'm Fatin"** in light brown. The headline and the availability pill float. The role, tagline and skills are thin 3D lettering fixed to the wall, and the two buttons are raised 3D buttons attached to the wall. Port this into Fatin's Next.js 16 + React 19 + TypeScript + Tailwind CSS 4 portfolio at `C:\Dev\fatinnooraina-portfolio`.

- Editable source: `reference/toy-live-hero-source/` (this folder).
- Runnable reference: `reference/toy-live-hero-prototype/`, with screenshots in `screens/` (`final-1440x900.png`, `final-1024x768.png`, `final-390x844.png`, `cat-*.png`, `pill-*.png`, `button-pressed.png`).

Some comments inside the scene files describe earlier versions. Trust the current code and this document.

## Files

| Source file | Purpose |
| --- | --- |
| `index.html` | Full page: navigation, canvas, semantic intro HTML, fallback HTML, CSS, import map and startup script. It imports `./scene-src/scene.js`. |
| `scene-src/scene.js` | Entry point, `export function init(canvas)`. Builds the renderer, lights, room, desk, avatar and cats, and runs the camera, layout and animation loop. |
| `scene-src/letters.js` | Floating 3D headline and cursor scatter. |
| `scene-src/pill.js` | Floating 3D availability pill. Required by `scene.js`. |
| `scene-src/walltext.js` | Fixed 3D wall lettering, 3D buttons and accessible HTML overlays. |
| `scene-src/softshadow.js` | Shared soft wall shadows for the headline and pill. Required by both modules. |
| `scene-src/cats.js` | Cat hover/touch reactions. Required by `scene.js`. |
| `scene-src/live.js` | **Authoritative** monitor, tablet and phone canvas rendering. |
| `scene-src/live-src.ts` | Older TypeScript reference for the live screens. It is out of date: it redraws the small design screen and uses different timings. **Do not use it in place of `live.js`.** |
| `fonts/typeface/*.typeface.json` | The four Three.js typeface files described below. |
| `HANDOFF.md` | This document. |

All modules in `scene-src/` are byte-identical to the prototype. The only change to `index.html` is its module import path. The old Fraunces italic typeface is no longer used and has been removed, as have unused duplicate copies of Three.js addon files.

## Typeface JSON paths

The code fetches these URLs. Relative `fetch()` URLs resolve against the **page URL**, not against the location of `scene-src/`, so the files are stored here at `fonts/typeface/`.

| Source file | Prototype URL | Next.js file | Next.js URL | Used by |
| --- | --- | --- | --- | --- |
| `fonts/typeface/fraunces-extrabold.typeface.json` | `./fonts/typeface/fraunces-extrabold.typeface.json` | `public/fonts/typeface/fraunces-extrabold.typeface.json` | `/fonts/typeface/fraunces-extrabold.typeface.json` | `letters.js`: headline |
| `fonts/typeface/Inter-Medium.typeface.json` | `./fonts/typeface/Inter-Medium.typeface.json` | `public/fonts/typeface/Inter-Medium.typeface.json` | `/fonts/typeface/Inter-Medium.typeface.json` | `pill.js`: availability text; `walltext.js`: button labels |
| `fonts/typeface/Inter-Regular.typeface.json` | `./fonts/typeface/Inter-Regular.typeface.json` | `public/fonts/typeface/Inter-Regular.typeface.json` | `/fonts/typeface/Inter-Regular.typeface.json` | `walltext.js`: role and skills |
| `fonts/typeface/InstrumentSerif-Italic.typeface.json` | `./fonts/typeface/InstrumentSerif-Italic.typeface.json` | `public/fonts/typeface/InstrumentSerif-Italic.typeface.json` | `/fonts/typeface/InstrumentSerif-Italic.typeface.json` | `walltext.js`: tagline |

These are Three.js typeface JSON files, separate from the WOFF2 web fonts in the prototype's `fonts/fonts.css`.

### Previewing this source folder

Copy the prototype's `vendor/` folder and the contents of its `fonts/` folder next to this `index.html`, keeping the typeface files. To see the Download CV action, also copy `CV.pdf`. Serve over HTTP (do not open as `file://`), for example `python -m http.server 8000`. Afterwards, remove the copied preview assets but keep the four files in `fonts/typeface/`.

## How the features work

### Startup and rendering

`index.html` waits for `document.fonts.ready`, then calls `init()` on `#gl`. The import map points `three` to `./vendor/three.module.js` and `three/addons/` to `./vendor/addons/`. The version is vanilla three **0.187**. Addons used: `RoundedBoxGeometry`, `TextGeometry`, `FontLoader` (the `Font` class) and their shared `BufferGeometryUtils`.

The renderer uses antialiasing, a pixel ratio capped at 2, sRGB output, ACES Filmic tone mapping (exposure 1.05) and PCF shadow maps. Headline, pill and wall text load independently and asynchronously. Each one lays itself out and adds a body class when ready: `letters-ready`, `pill3d` and `wall3d`. Each frame updates the room, moves the camera, steps the intro and cats, renders, and then repositions the HTML pieces and button overlays. Frame delta is capped at 0.1 s.

### Floating headline and scatter

`letters.js` creates one separate extruded mesh per character of **"Hi, I'm Fatin"**. Color `#8B5E3C`, font size 0.50, depth 0.085, bevel thickness `size * 0.022`, bevel size 0.9 times that, 3 bevel segments. Each glyph is centred on its own bounding box so it can rotate independently. Characters advance by their font advance width plus kerning.

The headline floats on the plane `z = -2.38`, in front of the wall at `z = -2.6`. Desktop: left edge `-3.52`, baseline `2.26`, scale `1.16`. Tablet: left edge `-3.12`, baseline `2.29`, scale `0.94`. Portrait: centred at `x = 2.3`, baseline `5.97`, scale `0.88`.

At rest, each letter bobs with a different phase (`index * 1.37`). Amplitudes, multiplied by layout scale `S`: x `0.008`, y `0.022`, z `0.012`. Idle rotation amplitudes are 0.03, 0.05 and 0.025 rad on x, y and z.

The pointer is read directly every frame, without smoothing, and projected onto the letter plane. Distance is measured from each letter's **home** position.

- Influence radius: `R = 0.95 * S`. Maximum push: `0.62 * S`.
- Falloff: `f = 1 - d / R`, push `k = f² * (3 - 2f) * 0.62 * S` when `d < R`; otherwise 0.
- Push direction is away from the pointer, plus a forward z offset of `0.55 * k`.
- Tumble target uses `tumble = (k / maxPush) * 0.9`.
- Position spring: stiffness **90**, damping **2 × √90 ≈ 18.97**.
- Rotation spring: stiffness **80**, damping **2 × √80 ≈ 17.89**.
- Both are critically damped semi-implicit Euler springs, divided into substeps of at most **1/240 s** for normal frames. No starting delay and essentially no overshoot; letters settle back in under a second after the cursor leaves.
- A touch on the letters scatters them too. After touch release or cancellation, the touch stays active for 650 ms.
- Leaving the page or blurring the window clears the mouse pointer.

### Floating availability pill

`pill.js` builds **"Available for freelance & part-time work"** from the text in `#introTop .pill`. It is a single beveled 3D group: tan backing, cream front, Inter Medium text in `#6B5647`, and a green dot that pulses every 3.2 s with a small local glow.

Its position and size come from projecting the HTML pill's wall rectangle onto the floating plane `z = -2.38`. Keep the HTML pill in the DOM even though it becomes invisible.

The whole pill moves as one object. An elliptical pointer field is centred on its home position:

- Horizontal radius: 65% of the pill's half-width plus half of 1.35 (desktop/tablet) or 2.1 (portrait). Vertical radius: half-height + 0.52.
- Strength: `k = min(1, (1 - d) * 2.6)`, smoothed with `k²(3 - 2k)`.
- Displacement away from the pointer: up to `0.30` horizontally, `0.10` vertically and `0.035` forward, multiplied by 1 on desktop, 0.94 on tablet and 1.35 on portrait. Tilt is up to 0.16 rad on x and y.
- `tanh` soft limits keep it inside the screen and between the navigation bar and the headline.
- Same springs as the headline (90 and 80, critically damped), integrated with a fixed **1/240 s** accumulator. It uses the same gentle idle bob and the same 650 ms touch release.

### Light shadows

`softshadow.js` creates a blurred brown silhouette on a transparent plane at `z = -2.592`, just in front of the wall. The color is `rgb(59,42,32)` and opacity is **0.17**. Each letter and the pill has its own decal. Every frame the decal follows its object, offset down and to the right: x `+0.018 + distance * 0.08`, y `-0.022 - distance * 0.09`, and it rotates and compresses slightly with the object.

The headline and pill meshes themselves have `castShadow = false` and `receiveShadow = false`. The room still casts normal shadows. **Wall lettering and wall buttons have no shadows.**

### Fixed wall lettering

`walltext.js` makes shallow, unbeveled `TextGeometry` attached to the wall:

| Line | Font | Desktop size | Depth | Color |
| --- | --- | --- | --- | --- |
| Full-stack Software Engineer & UI/UX Designer, Shah Alam | Inter Regular | 0.125 | 0.011 | `#3B2A20` |
| I design it in Figma, then build it for real. | Instrument Serif Italic (regular weight) | 0.2 | 0.012 | `#6E4729` |
| WORKING WITH FIGMA · REACT · ANGULAR · TYPESCRIPT · NODE.JS · AI / LLM | Inter Regular, uppercase, tracking 0.06 em | 0.078 | 0.008 | label `#6E4729`, items `#3B2A20` |

The wall separator is at **y = 1.25**. On desktop and tablet, the tagline baseline is **y = 1.345** (`1.25 + 0.095`), just above the separator. The role sits above it at y = 1.660 (desktop) or 1.675 (tablet). Desktop left edge is x = -3.62; tablet is -3.20. Role and tagline sit at `z = -2.599`. Buttons and skills sit on the lower tan band, whose front is `z = -2.595`, at `z = -2.594`. These objects are fixed in world space, so they stay attached to the wall when the camera moves.

Tablet splits the skills into two lines. Portrait mode centres everything at the top of the wall and wraps the role onto two lines; the portrait tagline moves with that stacked column.

### Generating the typeface JSON files

The font files were generated offline with fontTools and **skia-pathops**. Some fonts draw glyphs from overlapping contours, especially W, M and V, and other letters contain holes, such as o. Converting those contours directly made Three.js render filled blobs. Skia PathOps merges each glyph into clean outlines while preserving its counters (holes).

1. Read the existing typeface JSON to retain its character set, resolution, advance widths (`ha`) and kerning.
2. Use fontTools to draw each glyph from the original TTF into a `pathops.Path`.
3. Simplify it with `pathops.simplify(p, fix_winding=True, keep_starting_points=False, clockwise=False)`.
4. Convert the result into three typeface commands: `m` move, `l` line, `q` quadratic, `b` cubic. Three's order for quadratic and cubic commands puts the **end point first**, followed by the control point(s). Expand TrueType implied on-curve midpoints between consecutive off-curve points.
5. Save the commands in each glyph's `o` field.

Use the supplied JSON files. If the copy changes and needs a new character, regenerate the relevant file the same way and compare the glyphs with the browser's rendering of the original font.

### Wall buttons and accessible overlays

There are two rounded pill buttons below the separator: a dark **"See my work →"** and a light outlined **"Download CV"**. Desktop height is 0.30 and extrusion depth parameter is 0.052; tablet height is 0.25 and its depth scales proportionally.

- Hover moves the button forward by up to 0.012 and brightens it slightly.
- On press, z-scale goes to **0.015** (flat against the wall) in **0.12 s** with quadratic ease-in. Holding keeps it flat.
- Release takes **0.25 s** with a small ease-out-back (c = 1.2). The navigation or download action runs when the release animation finishes.
- The label stays just in front of the face while flattening to avoid z-fighting.
- Moving off the button cancels the action.

The real links from `#introBottom`, `a.btn-dark` and `a.btn-outline`, get the class `wall-hit` and are moved to `document.body`, outside any CSS-transformed parent. They are transparent, fixed-position rectangles that are reprojected over the 3D buttons every frame. They remain focusable, keep their accessible link text, and support Enter and Space. Keyboard focus shows a 3D focus ring.

"See my work" smooth-scrolls to the link target and updates the URL hash. "Download CV" creates a download from the link's `href` and `download` attributes. With reduced motion, both actions run immediately without the press animation.

### Cat reactions

`cats.js` adds reactions to the three cats built in `scene.js`. Cats are still when idle.

- **Ginger** (asleep on the left end of the desk): lifts and turns its head, opens its eyes, twitches an ear, then goes back to sleep. Duration **2.9 s**.
- **Grey** (curled asleep on a round bed in front of the bookshelf): stands up, opens its eyes, raises its tail and does a short stretch, then curls back to sleep. Duration **3.0 s**: rising until 0.75 s, standing until 1.95 s, and back down by 2.9 s. While it is awake, its three dark stripes are drawn by a shader using the body's local coordinates, so they remain on the body surface. It has short, rounded legs with integrated white paws. When the animation ends, the original sleeping body material, torus stripes and all original transforms and visibility are restored, preserving the approved sleeping pose.
- **Brown** (sitting on the cat tree): turns its head left, then right, then back to centre. Duration **2.8 s**.

Movement between keyframes uses smoothstep easing. At the end, saved transforms and visibility are restored exactly.

Hit testing uses a Three.js `Raycaster` from the pointer through the camera, intersected with each cat's local bounding box. The resting boxes are computed at startup from visible meshes; an active cat also includes its current extent. The nearest intersected cat wins. Events whose target is a link, button, input, select, textarea or the navigation are ignored.

Mouse movement triggers a cat when the pointer enters it, and the cursor becomes a pointer. Touch and pen trigger on `pointerdown`. A reaction cannot restart while active. After it finishes there is a **0.8 s** cooldown. Keeping the mouse over the same cat does not retrigger it.

### Room, desk and avatar

The room is built from smooth, matte primitives. The cream wall has a tan lower band; its trim rail runs only along the right side so it does not cross the intro. Wall decor includes the "pixel by pixel" sign and framed tile art, above a warm wood floor.

- Deep burgundy rug under the desk and chair.
- Low bookshelf beneath the intro, with its back against the wall at `(-1.95, 0, -2.33)`. It holds books, a basket, a small plant and a Rubik's cube.
- Grey cat bed in front of the bookshelf at `(-0.55, 0, -0.25)`.
- Small cat tree to the right of the desk with the slim, upright brown cat, fluffy chest and dark stripes.
- Tall monstera in the right corner at `(4.85, 0, -2.33)`, leaves fanning upward and right, clear of the desk, lamp and cat tree.
- Desk on the right with drawers, keyboard, mouse, lamp, steaming mug, small plant, phone and tablet.
- Avatar in a hijab and black blazer, seen from behind. She sits 0.28 forward on the chair so the backrest remains visible even when she leans back. Her hands type alternately at about 3.5 presses per second per hand, in sync with the code being typed. Every 6.5 s she pauses, leans back slightly and glances at the big monitor.
- Ambient details: steam, dust motes and a subtle lamp flicker.

`live.js` draws the screens onto `CanvasTexture`s at about 24 fps. The big centre monitor (512×384) types and scrolls looping code at 13 characters per second, starting with text already visible. The small left monitor (614×384) shows a **static** Figma-style design, drawn once. The tablet and phone show small, slow animations.

### Camera

Perspective camera, vertical FOV 32. Layout depends on the canvas aspect ratio:

- **Desktop**, aspect ≥ 1.45: position `(1.3, 5.6, 7.4)`, looking at `(0.6, 1.1, -1.6)`.
- **Tablet**, 0.9 ≤ aspect < 1.45: the desktop camera moves farther away by `1.45 / aspect`, and camera and target shift by -0.25 in x.
- **Portrait**, aspect < 0.9: position `(2.3, 2.6, 12.5)`, looking at `(2.3, 3.3, -1.6)`.

The pointer adds gentle parallax: up to 0.12 sideways and 0.07 vertically, smoothed with `1 - exp(-dt * 3)`. Resizing the window recalculates the layout. There is no scroll-driven camera movement.

### Mobile

In portrait mode the intro is a centred column at the top of the screen and the desk is below it. The bookshelf is hidden because the left side of the floor is out of frame. The monstera may sit just beyond the right edge. Touch works for the headline, pill, cats and buttons.

### Reduced motion

`prefers-reduced-motion: reduce` stops the scene clock and camera parallax, removes the headline's idle bob and pointer response, and keeps the pill still with no pointer response. Cat reactions are disabled and any active reaction resets to its resting pose. Buttons act immediately. CSS disables entrance animations. `live.js` receives the initial reduced-motion preference and, if it is set, draws static screens once (the small design screen is always static).

### SEO HTML and fallback

Keep the semantic HTML from `index.html`:

- `h1.sr-only`: Hi, I'm Fatin.
- `#introLayer`: `#introTop` (availability), `#introMid` (role), `#introTag` (tagline with `.baseline-mark`) and `#introBottom` (the two links and skills).
- `#introHost.hero-text.wall-intro`: the visual fallback copy of the full intro.

`lockToWall()` maps each HTML piece onto the wall with a CSS `matrix3d` homography every frame. When the 3D versions load, their HTML copies remain in the DOM with opacity 0, so search engines and assistive technology can still read them.

If WebGL initialization throws, `body.no-gl` shows the fallback intro. If the headline font fails, `body.letters-fallback` hides the canvas and shows the same fallback intro. If only the pill or only the wall text fails to load, that part's HTML remains visible. Keep all the fallback CSS and class names.

## Porting to Next.js 16 + React 19 + TypeScript + Tailwind CSS 4

1. **Install or confirm dependencies.** Install `three@0.187.0` and `@types/three`. Keep all animation in vanilla Three.js. **Do not use React Three Fiber.** Next.js resolves the existing `three` and `three/addons/...` imports from the npm package.

2. **Copy the scene files** from `reference/toy-live-hero-source/scene-src/` into `components/hero/toy-live/`:
   `scene.js`, `letters.js`, `walltext.js`, `pill.js`, `softshadow.js`, `cats.js` and `live.js`.
   Keep them in the same directory so their relative imports still work. `live-src.ts` is not needed for the port. Either enable `allowJs` in `tsconfig.json` or add a TypeScript declaration for these modules. If converting to TypeScript, start from `live.js`, not the older `live-src.ts`.

3. **Copy assets.**
   - Copy all four typeface JSON files to `public/fonts/typeface/`.
   - In `letters.js`, `walltext.js` and `pill.js`, change every `./fonts/typeface/` URL to `/fonts/typeface/` (five occurrences in total). If the site uses a Next.js `basePath`, prefix that too.
   - Copy `CV.pdf` from the prototype to `public/CV.pdf`.
   - Reuse the portfolio's Fraunces, Instrument Serif and Inter web fonts, or copy the prototype's WOFF2 fonts and CSS. Match the CSS variables in `index.html`.

4. **Create `components/hero/ToyLiveHero.tsx`** as a client component. Render a full-size `canvas#gl` and the intro markup. In `useEffect`, dynamically import `./toy-live/scene.js` after the DOM exists and the fonts are ready, then call `init(canvas)`. Ignore stale imports if the component unmounts before loading finishes.

5. **Create `components/hero/ToyLiveHeroMount.tsx`**, following the existing `components/HeroAvatarMount.tsx` pattern:

   ```tsx
   "use client";
   import dynamic from "next/dynamic";
   
   const ToyLiveHero = dynamic(() => import("./ToyLiveHero"), { ssr: false });
   
   export default function ToyLiveHeroMount() {
     return <ToyLiveHero />;
   }
   ```

6. **Server-render the HTML intro for SEO.** A component loaded entirely with `ssr: false` is absent from the initial server HTML. Put the semantic intro in a server component (for example the existing hero), and render both that intro and `ToyLiveHeroMount` there. Alternatively, have the server parent pass the server-rendered intro into the client mount as children. Each required ID must exist only once, and all required elements must be in the document when `init()` runs. Also server-render the visual fallback so the hero is never blank while the 3D code loads.

   Port the markup from `section#hero` into JSX: use `className` and convert inline styles. Preserve these IDs and selectors:
   - `#gl`, `#introLayer`, `#introTop`, `#introMid`, `#introTag` (including `.baseline-mark`), `#introBottom`, `#introHost`.
   - `#introTop .pill`, `#introBottom a.btn-dark`, `#introBottom a.btn-outline`.
   - `.nav`, used by the pill to limit its upward movement. If the site navigation uses another class, update `pill.js`.

   Use **"Hi, I'm Fatin"** for the heading. Set "See my work" to `#work` or the site's actual work section, and "Download CV" to `/CV.pdf` with `download="Fatin_Nooraina_CV.pdf"`. The wall handler supports hash links by scrolling to the matching element; adapt `activate()` if the work link is a route instead.

   Copy the relevant CSS into a global stylesheet imported by the hero, scoped under a hero wrapper where possible. Body-level state classes and the button overlays moved to `body` still need global rules. CSS Modules rename classes, so do not rename classes that the scene queries. Tailwind utilities can handle the surrounding layout, but keep the hero relatively positioned, full width and at least viewport height. Avoid ancestors with CSS transforms, filters or containment if they would change the position of fixed elements.

7. **Add cleanup and call it on unmount.** The prototype's `init()` currently returns nothing. Add a `destroy()` that it returns:
   - Set a disposed flag, cancel the `requestAnimationFrame` loop, and stop further frames.
   - Remove every event listener in `scene.js`, `letters.js`, `pill.js`, `walltext.js` and `cats.js`. An `AbortController` passed as each listener's `signal` makes this simple; track listeners registered before and after asynchronous font loading. Remove the button listeners and the `document.fonts` listener too.
   - Handle font promises that resolve after unmount: dispose their newly created objects and do not attach them or change the DOM.
   - Move the two button links back to their original parent and restore their classes and styles, before React removes the tree.
   - Remove the body classes `gl-ready`, `letters-ready`, `pill3d`, `wall3d`, `intro-portrait`, `intro-tablet`, `no-gl` and `letters-fallback`, and reset the canvas cursor.
   - Traverse the scene, including hidden objects and shadow decals, and dispose each geometry, material and texture once. Also dispose materials not currently attached, such as the grey cat's alternate standing and sleeping materials.
   - Call `renderer.dispose()` and release the WebGL context.

   React 19 Strict Mode runs effects, cleans them up and runs them again in development. Cleanup must make repeated mounting safe, with only one animation loop and one set of overlays.

8. **Wire it in** to the portfolio hero, keeping the existing navigation and other sections. Do not commit until Fatin asks.

### Testing checklist

- [ ] `npm run lint`, TypeScript checks and `npm run build` pass.
- [ ] No console errors or failed requests at 1440×900, 1024×768 and 390×844, including when the portfolio page is opened on a nested route.
- [ ] All four typeface JSON files load from `/fonts/typeface/`; no old Fraunces italic file is requested.
- [ ] Screenshots match the prototype: headline is only "Hi, I'm Fatin", in light brown, on the left on desktop and tablet.
- [ ] The headline and availability pill float with the same light, soft shadows. Hovering scatters letters or pushes the pill immediately; both return smoothly.
- [ ] Wall letters are thin, fixed to the wall and have no shadows. Check W, M, V and o for correct shapes and holes.
- [ ] On desktop and tablet, the tagline baseline is just above the wall separator, and it stays there during camera parallax.
- [ ] Both buttons press flat. "See my work" reaches the work section; "Download CV" downloads the CV. Test mouse, touch and keyboard, including the focus ring.
- [ ] Each cat plays its reaction once on hover or tap and returns to its resting pose. The grey cat's standing stripes follow its back, its legs and white paws are rounded, and its sleeping pose is unchanged.
- [ ] The bookshelf is against the wall; the monstera does not intersect the desk, lamp or cat tree.
- [ ] The big monitor shows live code, the small monitor shows a static design, and the avatar types.
- [ ] Mobile has no horizontal scrolling. Scrolling the page does not move the camera.
- [ ] With reduced motion, the scene is still and both buttons still work.
- [ ] With WebGL disabled, and with a typeface request blocked, the corresponding HTML fallback is visible and usable.
- [ ] View source shows the intro text for SEO.
- [ ] Navigating away and back, including in Strict Mode, leaves no duplicate overlays or duplicated reactions.

## Ready-to-paste prompt

> Port the approved toy hero from `reference/toy-live-hero-source/` into this Next.js portfolio. Read `reference/toy-live-hero-source/HANDOFF.md` and follow it. Use `reference/toy-live-hero-prototype/` and its final screenshots as the visual reference. Keep vanilla three 0.187 and do not use React Three Fiber. Run the testing checklist and show me screenshots. **Do not commit anything yet.**
