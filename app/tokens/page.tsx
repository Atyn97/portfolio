const colors = [
  { name: "bg", hex: "#F7F3EE", className: "bg-bg" },
  { name: "bg2", hex: "#F1EBE3", className: "bg-bg2" },
  { name: "paper", hex: "#FBF9F6", className: "bg-paper" },
  { name: "text", hex: "#3B2A20", className: "bg-text" },
  { name: "muted", hex: "#6B5647", className: "bg-muted" },
  { name: "soft", hex: "#8C7663", className: "bg-soft" },
  { name: "brown", hex: "#8B5E3C", className: "bg-brown" },
  { name: "brown-deep", hex: "#6E4729", className: "bg-brown-deep" },
  { name: "tan", hex: "#D8C3A5", className: "bg-tan" },
  { name: "tan-light", hex: "#EADFCF", className: "bg-tan-light" },
  { name: "line", hex: "#E3D8CA", className: "bg-line" },
] as const;

export default function TokensPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-16">
      <p className="mb-3 text-sm tracking-[0.14em] uppercase text-soft">
        Temporary preview
      </p>
      <h1 className="text-4xl text-text sm:text-5xl">Design tokens</h1>
      <p className="mt-4 max-w-xl text-muted">
        Brand colours and fonts from PLAN.md section 2. Compare this page with{" "}
        <code className="text-brown-deep">reference/minimal-brown/</code> side
        by side.
      </p>

      <section className="mt-14">
        <h2 className="text-2xl text-text">Colours</h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {colors.map((color) => (
            <li
              key={color.name}
              className="overflow-hidden rounded border border-line bg-paper"
            >
              <div className={`h-20 ${color.className}`} />
              <div className="flex items-baseline justify-between gap-3 px-4 py-3">
                <span className="font-medium text-text">{color.name}</span>
                <span className="font-mono text-sm text-muted">{color.hex}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-16 border-t border-line pt-14">
        <h2 className="text-2xl text-text">Fonts</h2>
        <div className="mt-8 space-y-10">
          <div>
            <p className="mb-3 text-xs tracking-[0.14em] uppercase text-soft">
              font-display · Fraunces
            </p>
            <p className="font-display text-4xl leading-tight text-text sm:text-5xl">
              Hi, I&apos;m Fatin Nooraina.
            </p>
            <p className="mt-3 font-display text-3xl italic text-brown">
              Soft optical size · italic accent
            </p>
          </div>

          <div>
            <p className="mb-3 text-xs tracking-[0.14em] uppercase text-soft">
              font-serif · Instrument Serif
            </p>
            <p className="font-serif text-3xl leading-snug text-text sm:text-4xl">
              I design it in Figma, then build it for real.
            </p>
            <p className="mt-3 font-serif text-2xl italic text-brown">
              designer &amp; engineer
            </p>
          </div>

          <div>
            <p className="mb-3 text-xs tracking-[0.14em] uppercase text-soft">
              font-sans · Inter
            </p>
            <p className="max-w-xl text-base leading-[1.7] text-text">
              Body copy uses Inter at 16px with a 1.7 line height. Muted
              supporting text sits at{" "}
              <span className="text-muted">#6B5647</span>, soft labels at{" "}
              <span className="text-soft">#8C7663</span>, and accents at{" "}
              <span className="text-brown">#8B5E3C</span>.
            </p>
          </div>
        </div>
      </section>

      <p className="mt-16 border-t border-line pt-8 text-sm text-soft">
        Remove <code className="text-muted">/tokens</code> once the real
        sections are in place.
      </p>
    </main>
  );
}
