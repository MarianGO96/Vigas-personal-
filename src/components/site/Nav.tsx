"use client";

import { useEffect, useRef, useState } from "react";
import { locales, type Locale } from "@/lib/i18n";

type NavLink = { id: string; label: string };

export function Nav({ locale, links, onHome }: { locale: Locale; links: NavLink[]; onHome: boolean }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(links[0]?.id ?? "top");
  const linksRef = useRef<HTMLDivElement>(null);
  const indRef = useRef<HTMLSpanElement>(null);
  const progRef = useRef<HTMLDivElement>(null);

  // Gold underline follows the section in view.
  useEffect(() => {
    if (!onHome) return;
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    links.forEach((l) => {
      const el = document.getElementById(l.id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [links, onHome]);

  useEffect(() => {
    const move = () => {
      const a = linksRef.current?.querySelector<HTMLAnchorElement>(`a[data-id="${active}"]`);
      const ind = indRef.current;
      if (!a || !ind || !onHome) return;
      ind.style.width = `${a.offsetWidth - 28}px`;
      ind.style.transform = `translateX(${a.offsetLeft + 14}px)`;
    };
    move();
    window.addEventListener("resize", move);
    document.fonts?.ready.then(move);
    return () => window.removeEventListener("resize", move);
  }, [active, onHome]);

  // Reading progress bar under the menu.
  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        if (progRef.current) progRef.current.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const keepHash = (e: React.MouseEvent<HTMLAnchorElement>, l: Locale) => {
    if (onHome && window.location.hash) {
      e.preventDefault();
      window.location.href = `/${l}${window.location.hash}`;
    }
  };

  return (
    <nav className={`nav${open ? " open" : ""}`} aria-label="Navigation">
      <div className="wrap">
        <a className="mini-logo" href={`/${locale}`} aria-label="VIGAS Personal">
          <svg aria-hidden="true">
            <use href="#shield" />
          </svg>
          VIGAS
        </a>
        <div className="links" id="links" ref={linksRef}>
          {links.map((l) => (
            <a
              key={l.id}
              data-id={l.id}
              href={`/${locale}#${l.id}`}
              className={onHome && active === l.id ? "active" : undefined}
              onClick={() => setOpen(false)}
            >
              {l.label}
            </a>
          ))}
          <span className="ind" ref={indRef} aria-hidden="true" />
        </div>
        <div className="langs" role="group" aria-label="Sprache / Limba / Язык / Language">
          {locales.map((l) => (
            <a key={l} href={`/${l}`} hrefLang={l} aria-current={l === locale ? "true" : undefined} onClick={(e) => keepHash(e, l)}>
              {l.toUpperCase()}
            </a>
          ))}
        </div>
        <button className="menu-btn" type="button" aria-expanded={open} aria-controls="links" aria-label="Menu" onClick={() => setOpen((o) => !o)}>
          <svg className="icon" aria-hidden="true">
            <use href="#i-menu" />
          </svg>
        </button>
      </div>
      <div className="progress" ref={progRef} />
    </nav>
  );
}
