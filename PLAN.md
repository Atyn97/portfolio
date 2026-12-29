# fatinnooraina.com — Portfolio Build Plan (Minimalist Brown)

Goal: turn the approved "Minimalist brown & white" prototype into a real, fast portfolio website on **fatinnooraina.com**, built step by step with Grok Build. You write the code with the agent, one phase at a time. Do not skip the "Check" at the end of each phase.

- Prototype (source of truth for look and content): `reference/minimal-brown/index.html`
- Screenshots: `reference/minimal-brown/preview-desktop.png`, `full-desktop.png`, `preview-mobile.png`
- Repo: `C:\Dev\fatinnooraina-portfolio` (git already initialised on branch `main`)

---

## 1. Tech stack (and why)

| Part | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router) + React + TypeScript** | React is what Malaysian companies (e.g. Aizztech) hire for; the site itself proves it |
| Styling | **Tailwind CSS** | Fast to build, design tokens in one place |
| Content | **MDX** files for case studies | Add a new project by writing one file |
| Fonts | `next/font` with **Fraunces**, **Instrument Serif** (headings) and **Inter** (body) | Self-hosted, no layout shift |
| Contact form | **Resend** or **Formspree** (decide in Phase 8) | No server to manage |
| Hosting | **Vercel** (free Hobby plan) | Auto-deploy on every push |
| Domain | **fatinnooraina.com** (DNS at Squarespace Domains) | Google Workspace mail records stay untouched |
| Analytics | Vercel Web Analytics | Privacy-friendly, one line |

## 2. Design tokens (copy from the prototype)

Colours
- Background `#F7F3EE`, alt background `#F1EBE3`, paper `#FBF9F6`
- Text (espresso) `#3B2A20`, muted `#6B5647`, soft `#8C7663`
- Brown accent `#8B5E3C`, deep brown `#6E4729`
- Tan `#D8C3A5`, light tan `#EADFCF`, lines `#E3D8CA`

Type
- Display headings: Fraunces (italic accents use Instrument Serif)
- Body: Inter
- Style: lots of whitespace, thin 1px rules, hand-drawn SVG underline under "Nooraina", projects as big numbered rows 01 / 02 / 03

## 3. Folder structure (target)

```
app/
  layout.tsx          fonts, metadata, nav, footer
  page.tsx            home: hero, demo, work, about, contact
  work/[slug]/page.tsx  case study pages
  not-found.tsx
  sitemap.ts, robots.ts, opengraph-image.tsx
components/           Nav, Hero, FlowDemo, WorkList, About, Process, ContactForm, Footer
content/work/         kicopro.mdx, petroschiff.mdx, tumboh.mdx
lib/                  flow-parser.ts (demo logic), content.ts (read MDX)
public/               photo, CV.pdf, favicon, og image
reference/            the prototype (do not ship)
```

## 4. Rules for the agent (paste once at the start of every Grok Build chat)

> You are helping me build my personal portfolio in this repo. Follow `PLAN.md`. Only do the phase I ask for. Match the look of `reference/minimal-brown/index.html` and its screenshots exactly (colours, fonts, spacing). Use Next.js App Router, TypeScript (strict), Tailwind. Keep components small and readable. Do not add libraries I didn't approve. Never put my phone number or home address on the site. When done, list the files you changed and tell me how to check it.

---

## 5. Phases

Each phase has: **Prompt** (paste into Grok Build), **Check** (what you verify yourself), **Commit** (message to use).

### Phase 0 — Prepare (no agent)
1. Open `C:\Dev\fatinnooraina-portfolio` in Grok Build.
2. Open `reference/minimal-brown/index.html` in your browser and keep it open to compare.
3. Create an empty **private GitHub repo** `fatinnooraina-portfolio` (on Atyn97 or AtynDev). Don't add a README there.

Check: Node `v22` (`node -v`), Git works.

### Phase 1 — Project setup
Prompt:
> Set up a new Next.js app in the current folder (not a subfolder) with TypeScript, Tailwind CSS, ESLint, App Router and no `src/` folder. Keep the existing `reference/` folder and `PLAN.md` untouched. Keep `reference/` in git but make sure it is not part of the build. Add a `.nvmrc` with 22. Then run the dev server and tell me the URL. (If create-next-app refuses because the folder isn't empty, create it in a temporary folder and move the files in.)

Check: `npm run dev` opens the default Next.js page at http://localhost:3000.
Commit: `chore: set up Next.js, TypeScript and Tailwind`
Then: `git remote add origin <your GitHub URL>` and `git push -u origin main`.

### Phase 2 — Design tokens and fonts
Prompt:
> Add the design tokens from PLAN.md section 2 to the Tailwind theme (colours named bg, bg2, paper, text, muted, soft, brown, brown-deep, tan, tan-light, line). Load Fraunces, Instrument Serif and Inter with next/font and expose them as font-display, font-serif and font-sans. Set the page background, text colour and base typography to match the prototype. Show a small test page with each colour and font so I can compare.

Check: colours and fonts look the same as the prototype side by side.
Commit: `feat: add brand colours and fonts`

### Phase 3 — Layout, nav and footer
Prompt:
> Build the site layout: sticky top nav (name on the left; Work, About, Contact, and a "Download CV" button on the right) and the footer ("© 2026 Fatin Nooraina · Also building Pixelkraf" linking to https://pixelkraf.com), matching the prototype. On mobile the links collapse into a menu button. Nav links scroll smoothly to sections and highlight the active section. Put CV.pdf and my photo in public/ from reference/minimal-brown/.

Check: resize the browser to phone width; menu opens and closes; active link changes as you scroll.
Commit: `feat: add layout, nav and footer`

### Phase 4 — Hero
Prompt:
> Build the hero section exactly like the prototype: "Available for freelance & part-time work" badge, "Hi, I'm Fatin Nooraina." with the hand-drawn SVG underline under "Nooraina", the role line, the tagline "I design it in Figma, then build it for real.", the two buttons, the skill chips, and the warm-toned photo card with the languages label. Use next/image for the photo. On mobile the name comes before the photo.

Check: compare with `preview-desktop.png` and `preview-mobile.png`.
Commit: `feat: add hero`

### Phase 5 — Flowchart demo (the signature piece)
Prompt:
> Rebuild the "Describe a process, watch it become a flowchart" demo from the prototype as a client component. Move the text-parsing logic into `lib/flow-parser.ts` as a pure function (input: sentence, output: list of steps and decisions), and the drawing into an SVG component with the brown line-art style and a simple draw-in animation. Keep the 3 example chips. Write unit tests for flow-parser with Vitest covering: a simple list, a sentence with "if … otherwise …", a sentence starting with "If", and steps that continue after an otherwise branch (they should rejoin after the decision).

Check: try the 3 examples plus your own sentence; run `npm test`.
Commit: `feat: add flowchart demo with tests`

Interview tip: this is the part to talk about. You wrote a small parser, tested it, and drew SVG.

### Phase 6 — Work list and case study pages
Prompt:
> Set up MDX content in `content/work/` and create kicopro.mdx, petroschiff.mdx and tumboh.mdx using the text from the prototype's case studies (frontmatter: title, summary, role, client, period, status, stack, order). On the home page show them as the big numbered rows (01, 02, 03) from the prototype. Each row links to `/work/[slug]`, a case study page with the header details, the content, a "Figma design → Final build" image block (placeholder images for now), and previous/next project links. Generate the pages statically.

Check: all 3 case study pages open; back/next links work; text is correct.
Commit: `feat: add work list and case study pages`

### Phase 7 — About and process
Prompt:
> Build the About section (bio, languages, education, design & build skills) and the "How I work: Design → Build → Ship" three steps, matching the prototype.

Check: compare with `full-desktop.png`.
Commit: `feat: add about and process sections`

### Phase 8 — Contact form that really sends
Decide first: **Formspree** (easiest, no code on the server) or **Resend** (sends from your own domain, needs an API key).
Prompt (Formspree example):
> Build the contact section and form from the prototype (name, email, message). Submit it to my Formspree endpoint from an environment variable NEXT_PUBLIC_FORMSPREE_ID. Validate fields, show sending / success / error states, and add a hidden honeypot field against spam. Show developer@fatinnooraina.com, GitHub and LinkedIn links next to the form.

Check: send yourself a test message; it arrives in your inbox.
Commit: `feat: add working contact form`

### Phase 9 — SEO, sharing and accessibility
Prompt:
> Add metadata for the whole site and each case study (title, description, canonical URL https://fatinnooraina.com), an Open Graph image in the brown style, favicon, sitemap.ts, robots.ts, and JSON-LD Person data (name, job title, sameAs GitHub and LinkedIn, no phone or address). Check accessibility: alt texts, focus styles, colour contrast, keyboard navigation for the menu and demo, and respect prefers-reduced-motion.

Check: run Lighthouse in Chrome DevTools; aim for 95+ in all four scores.
Commit: `feat: add SEO, sharing image and accessibility fixes`

### Phase 10 — Real visuals
No agent needed for most of it.
1. Export 2–3 Figma frames for KICoPro and matching screenshots of the real app (ask Dietmar first).
2. TumBoh: screenshots of the pixel garden and the daily checklist.
3. Petroschiff: a simple diagram of "old host → Cloudflare DNS → Microsoft 365" (ask the client before naming them).
Prompt:
> Replace the placeholder images in the case studies with the images I put in public/work/<slug>/. Use next/image with proper sizes and alt text.

Commit: `feat: add real project images`

### Phase 11 — Deploy to Vercel and connect the domain
1. In Vercel: Add New → Project → import `fatinnooraina-portfolio`. Framework: Next.js. Node 22. Add environment variables (e.g. Formspree ID). Deploy.
2. Settings → Domains → add `fatinnooraina.com` and `www.fatinnooraina.com`.
3. In Squarespace Domains → DNS: add the A and CNAME records Vercel shows; remove the old "Coming Soon" records. **Do not touch** the Google MX, SPF and DKIM records.
4. Wait for "Valid Configuration", then open https://fatinnooraina.com.
5. Turn on Vercel Web Analytics.

Check: site loads on phone and laptop; contact form works on the live site; email still works (send yourself one).

### Phase 12 — After launch
- Update the portfolio link on your CV and LinkedIn to https://fatinnooraina.com.
- Add the site to Google Search Console and submit the sitemap.
- Every new project = one new MDX file + images, then push.

---

## 6. Definition of done
- Looks like the prototype on desktop and mobile
- Flowchart demo works and has passing tests
- 3 case studies with real images (where allowed)
- Contact form delivers to your inbox
- Lighthouse 95+; no phone number or home address anywhere
- Live on https://fatinnooraina.com with email still working
