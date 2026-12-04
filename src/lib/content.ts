import defaults from "@/content/defaults.json";
import { defaultLocale, locales, type Locale } from "@/lib/i18n";

export type FaqItem = { q: string; a: string };
export type TextValue = string | string[] | FaqItem[];
export type Texts = Record<string, TextValue>;

export type Settings = {
  companyName: string;
  managingDirector: string;
  phoneDisplay: string;
  phoneHref: string;
  email: string;
  street: string;
  city: string;
  heroImage: string;
  faqImage: string;
};

export type Content = {
  texts: Record<Locale, Texts>;
  settings: Settings;
};

export const DEFAULT_CONTENT = defaults as unknown as Content;
export const CONTENT_TAG = "site-content";
/** Dev-only demo storage used when no database is configured (see /api/dev-content). */
export const LOCAL_CONTENT_FILE = ".local-content.json";

function isFilled(v: unknown): boolean {
  if (typeof v === "string") return v.trim() !== "";
  if (Array.isArray(v)) return v.length > 0;
  return v != null;
}

/**
 * Overlay what is stored in the database on top of the built-in texts.
 * A text saved as empty stays empty, so the site shows the German text instead (see makeT).
 * Company settings left empty keep their default, so phone or images never disappear.
 */
export function mergeContent(stored: Partial<Content> | null | undefined): Content {
  const texts = {} as Record<Locale, Texts>;
  for (const l of locales) {
    const base = { ...DEFAULT_CONTENT.texts[l] };
    const over = stored?.texts?.[l] ?? {};
    for (const [k, v] of Object.entries(over)) if (k in base && v != null) base[k] = v as TextValue;
    texts[l] = base;
  }
  const settings = { ...DEFAULT_CONTENT.settings };
  for (const [k, v] of Object.entries(stored?.settings ?? {})) {
    if (isFilled(v)) (settings as Record<string, string>)[k] = String(v);
  }
  return { texts, settings };
}

export type T = {
  (key: string): string;
  list: (key: string) => string[];
  faq: (key: string) => FaqItem[];
};

/** Text lookup for one language; empty translations fall back to German. */
export function makeT(content: Content, locale: Locale): T {
  const own = content.texts[locale];
  const de = content.texts[defaultLocale];
  const pick = (key: string) => (isFilled(own[key]) ? own[key] : de[key]);
  const t = ((key: string) => {
    const v = pick(key);
    return typeof v === "string" ? v : "";
  }) as T;
  t.list = (key) => {
    const v = pick(key);
    return Array.isArray(v) ? (v as string[]).filter((s) => typeof s === "string" && s.trim()) : [];
  };
  t.faq = (key) => {
    const v = pick(key);
    return Array.isArray(v) ? (v as FaqItem[]).filter((i) => i && i.q && i.a) : [];
  };
  return t;
}
