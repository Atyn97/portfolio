"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const SECTIONS = ["work", "about", "contact"] as const;

type SectionId = (typeof SECTIONS)[number];

export default function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState<SectionId | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);

      let current: SectionId | null = null;
      for (const id of SECTIONS) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < 200) {
          current = id;
        }
      }

      if (
        window.innerHeight + window.scrollY >=
        document.body.offsetHeight - 4
      ) {
        current = "contact";
      }

      setActive(current);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  const linkClass = (id: SectionId) =>
    `nav-link relative px-3.5 py-2 text-[15px] transition-colors max-[720px]:px-1 max-[720px]:py-3 ${
      active === id
        ? "nav-link-active text-text"
        : "text-muted hover:text-text"
    }`;

  return (
    <header
      className={`nav sticky top-0 z-50 border-b bg-bg/86 backdrop-blur-[12px] transition-[border-color] duration-200 ${
        scrolled ? "border-line" : "border-transparent"
      }`}
    >
      <div className="wrap relative flex h-[74px] items-center justify-between">
        <Link
          href="/#top"
          className="flex items-baseline gap-2.5 font-serif text-2xl tracking-[0.005em]"
          aria-label="Fatin Nooraina, home"
          onClick={closeMenu}
        >
          <span className="grid size-8 place-items-center self-center rounded-full border border-brown font-sans text-[11px] font-semibold tracking-[0.04em] text-brown">
            FN
          </span>
          Fatin Nooraina
        </Link>

        <button
          type="button"
          className="hidden size-[42px] items-center justify-center rounded-full border border-tan bg-transparent max-[720px]:inline-flex"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="navLinks"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="relative block h-[1.5px] w-[18px] bg-text before:absolute before:top-[-6px] before:left-0 before:h-[1.5px] before:w-[18px] before:bg-text before:content-[''] after:absolute after:top-[6px] after:left-0 after:h-[1.5px] after:w-[18px] after:bg-text after:content-['']" />
        </button>

        <nav
          id="navLinks"
          aria-label="Primary"
          className={`flex items-center gap-1 max-[720px]:absolute max-[720px]:top-[74px] max-[720px]:right-0 max-[720px]:left-0 max-[720px]:flex-col max-[720px]:items-stretch max-[720px]:gap-1 max-[720px]:border-b max-[720px]:border-line max-[720px]:bg-bg max-[720px]:px-5 max-[720px]:pt-3 max-[720px]:pb-5 ${
            menuOpen ? "max-[720px]:flex" : "max-[720px]:hidden"
          }`}
        >
          <Link
            href="/#work"
            className={linkClass("work")}
            onClick={closeMenu}
          >
            Work
          </Link>
          <Link
            href="/#about"
            className={linkClass("about")}
            onClick={closeMenu}
          >
            About
          </Link>
          <Link
            href="/#contact"
            className={linkClass("contact")}
            onClick={closeMenu}
          >
            Contact
          </Link>
          <a
            href="/CV.pdf"
            download="Fatin_Nooraina_CV.pdf"
            className="inline-flex items-center justify-center gap-2.5 rounded-full border border-text bg-transparent px-[18px] py-[9px] text-sm font-medium whitespace-nowrap text-text transition-colors hover:bg-text hover:text-bg max-[720px]:mt-2"
            onClick={closeMenu}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4"
              aria-hidden="true"
            >
              <path d="M12 3v12" />
              <path d="m7 10 5 5 5-5" />
              <path d="M5 21h14" />
            </svg>
            Download CV
          </a>
        </nav>
      </div>
    </header>
  );
}
