"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_CONTENT, mergeContent, type Content, type FaqItem, type Settings, type TextValue } from "@/lib/content";
import { locales, localeNames, type Locale } from "@/lib/i18n";
import { SECTIONS, type FieldDef, type ImageDef, type SectionDef, type UiLang } from "./schema";
import { UI, type UiKey } from "./ui-text";
import type { ContentStore } from "./store";
import { AccountPanel } from "./AccountPanel";

type Props = { store: ContentStore; uiLang: UiLang; setUiLang: (l: UiLang) => void; onLogout?: () => void };
type Toast = { kind: "ok" | "err" | "info"; text: string } | null;

const isEmpty = (v: unknown) => (typeof v === "string" ? v.trim() === "" : Array.isArray(v) ? v.length === 0 : v == null);
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const L = (pair: [string, string], ui: UiLang) => (ui === "ro" ? pair[0] : pair[1]);

function Ico({ name }: { name: string }) {
  return (
    <svg className="icon" aria-hidden="true">
      <use href={`#${name}`} />
    </svg>
  );
}

/** A field counts as missing when it is empty although the built-in text for that language is not. */
function isMissing(content: Content, lang: Locale, key: string) {
  return isEmpty(content.texts[lang][key]) && !isEmpty(DEFAULT_CONTENT.texts[lang][key]);
}

function AutoText({ value, onChange, rows = 2, mono, placeholder }: { value: string; onChange: (v: string) => void; rows?: number; mono?: boolean; placeholder?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);
  return <textarea ref={ref} className={mono ? "mono" : undefined} rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />;
}

export function Editor({ store, uiLang, setUiLang, onLogout }: Props) {
  const ui = UI[uiLang];
  const u = (k: UiKey) => ui[k];
  const [content, setContent] = useState<Content | null>(null);
  const [savedJson, setSavedJson] = useState("");
  const [meta, setMeta] = useState<{ at?: string; by?: string }>({});
  const [lang, setLang] = useState<Locale>("de");
  const [sectionId, setSectionId] = useState(SECTIONS[0]!.id);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<Toast>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const mainRef = useRef<HTMLDivElement>(null);

  const showToast = useCallback((t: Toast) => {
    setToast(t);
    if (t) setTimeout(() => setToast((cur) => (cur === t ? null : cur)), t.kind === "err" ? 7000 : 4000);
  }, []);

  useEffect(() => {
    (async () => {
      const row = await store.load();
      if (row.error) showToast({ kind: "err", text: `${UI[uiLang].saveError} ${row.error}` });
      const merged = mergeContent(row.data);
      setContent(merged);
      setSavedJson(JSON.stringify(merged));
      setMeta({ at: row.updated_at, by: row.updated_by });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store]);

  const dirty = useMemo(() => !!content && JSON.stringify(content) !== savedJson, [content, savedJson]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = useCallback(async () => {
    if (!content || saving) return;
    setSaving(true);
    const res = await store.save(content);
    setSaving(false);
    if (res.error) {
      showToast({ kind: "err", text: `${ui.saveError} ${res.error}` });
      return;
    }
    setSavedJson(JSON.stringify(content));
    setMeta({ at: res.at, by: store.email || undefined });
    showToast({ kind: "ok", text: res.live ? ui.saved : ui.savedSlow });
  }, [content, saving, store, showToast, ui]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirty) save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirty, save]);

  const missingCount = useCallback(
    (sec: SectionDef, l: Locale) => (content && sec.fields ? sec.fields.filter((f) => isMissing(content, l, f.key)).length : 0),
    [content],
  );
  const missingTotal = useCallback((l: Locale) => SECTIONS.reduce((n, s) => n + missingCount(s, l), 0), [missingCount]);

  if (!content) {
    return (
      <div className="adm-login">
        <p className="adm-muted">{ui.loading}</p>
      </div>
    );
  }

  const setText = (l: Locale, key: string, v: TextValue) => setContent((c) => (c ? { ...c, texts: { ...c.texts, [l]: { ...c.texts[l], [key]: v } } } : c));
  const setSetting = (key: keyof Settings, v: string) => setContent((c) => (c ? { ...c, settings: { ...c.settings, [key]: v } } : c));

  const section = SECTIONS.find((s) => s.id === sectionId)!;
  const q = query.trim().toLowerCase();
  const searchHits: { sec: SectionDef; field: FieldDef }[] = q
    ? SECTIONS.flatMap((sec) =>
        (sec.fields ?? [])
          .filter((field) => {
            const v = content.texts[lang][field.key];
            const hay = [L(field.label, uiLang), typeof v === "string" ? v : JSON.stringify(v ?? "")].join(" ").toLowerCase();
            return hay.includes(q);
          })
          .map((field) => ({ sec, field })),
      )
    : [];

  const move = <T,>(arr: T[], i: number, d: number) => {
    const next = [...arr];
    const j = i + d;
    if (j < 0 || j >= next.length) return next;
    [next[i], next[j]] = [next[j]!, next[i]!];
    return next;
  };

  const renderField = (field: FieldDef, secTitle?: string) => {
    const type = field.type ?? "text";
    const value = content.texts[lang][field.key];
    const de = content.texts.de[field.key];
    const def = DEFAULT_CONTENT.texts[lang][field.key];
    const missing = isMissing(content, lang, field.key);
    const changedFromDefault = JSON.stringify(value ?? "") !== JSON.stringify(def ?? "");
    const showRef = lang !== "de" && !isEmpty(de);

    let input: React.ReactNode;
    if (type === "list") {
      const items = (Array.isArray(value) ? value : []) as string[];
      input = (
        <div className="adm-list">
          {items.map((item, i) => (
            <div className="adm-row" key={i}>
              <span className="adm-num">{i + 1}</span>
              <AutoText value={item} rows={1} onChange={(v) => setText(lang, field.key, items.map((x, j) => (j === i ? v : x)))} />
              <div className="adm-row-tools">
                <button type="button" title={ui.up} aria-label={ui.up} disabled={i === 0} onClick={() => setText(lang, field.key, move(items, i, -1))}>
                  ↑
                </button>
                <button type="button" title={ui.down} aria-label={ui.down} disabled={i === items.length - 1} onClick={() => setText(lang, field.key, move(items, i, 1))}>
                  ↓
                </button>
                <button type="button" className="del" title={ui.remove} aria-label={ui.remove} onClick={() => setText(lang, field.key, items.filter((_, j) => j !== i))}>
                  ✕
                </button>
              </div>
            </div>
          ))}
          <button type="button" className="adm-add" onClick={() => setText(lang, field.key, [...items, ""])}>
            + {ui.addItem}
          </button>
        </div>
      );
    } else if (type === "faq") {
      const items = (Array.isArray(value) ? value : []) as FaqItem[];
      const upd = (i: number, patch: Partial<FaqItem>) => setText(lang, field.key, items.map((x, j) => (j === i ? { ...x, ...patch } : x)));
      input = (
        <div className="adm-list">
          {items.map((item, i) => (
            <div className="adm-faq" key={i}>
              <div className="adm-faq-head">
                <span className="adm-num">{i + 1}</span>
                <div className="adm-row-tools">
                  <button type="button" aria-label={ui.up} title={ui.up} disabled={i === 0} onClick={() => setText(lang, field.key, move(items, i, -1))}>
                    ↑
                  </button>
                  <button type="button" aria-label={ui.down} title={ui.down} disabled={i === items.length - 1} onClick={() => setText(lang, field.key, move(items, i, 1))}>
                    ↓
                  </button>
                  <button type="button" className="del" aria-label={ui.remove} title={ui.remove} onClick={() => setText(lang, field.key, items.filter((_, j) => j !== i))}>
                    ✕
                  </button>
                </div>
              </div>
              <label className="adm-sub">{ui.question}</label>
              <input value={item.q} onChange={(e) => upd(i, { q: e.target.value })} />
              <label className="adm-sub">{ui.answer}</label>
              <AutoText value={item.a} rows={2} onChange={(v) => upd(i, { a: v })} />
            </div>
          ))}
          <button type="button" className="adm-add" onClick={() => setText(lang, field.key, [...items, { q: "", a: "" }])}>
            + {ui.addFaq}
          </button>
        </div>
      );
    } else if (type === "text") {
      input = <input value={typeof value === "string" ? value : ""} onChange={(e) => setText(lang, field.key, e.target.value)} />;
    } else {
      input = <AutoText value={typeof value === "string" ? value : ""} rows={type === "md" ? 12 : 3} mono={type === "md" || type === "html"} onChange={(v) => setText(lang, field.key, v)} />;
    }

    const refView =
      type === "list" ? (
        <ol>{(de as string[]).map((x, i) => <li key={i}>{x}</li>)}</ol>
      ) : type === "faq" ? (
        <ol>{(de as FaqItem[]).map((x, i) => <li key={i}>{x.q}</li>)}</ol>
      ) : (
        <p className={type === "md" ? "clamp" : undefined}>{String(de)}</p>
      );

    return (
      <div className={`adm-field${missing ? " is-missing" : ""}`} key={`${secTitle ?? ""}${field.key}`} id={`f-${field.key}`}>
        <div className="adm-field-head">
          <label>{L(field.label, uiLang)}</label>
          {secTitle && <span className="adm-chip">{secTitle}</span>}
          {missing && <span className="adm-badge warn">{lang === "de" ? ui.emptyDe : ui.missing}</span>}
          <span className="adm-spacer" />
          {lang !== "de" && !isEmpty(de) && (
            <button type="button" className="adm-mini" onClick={() => setText(lang, field.key, clone(de))}>
              {ui.copyDe}
            </button>
          )}
          {changedFromDefault && !isEmpty(def) && (
            <button type="button" className="adm-mini" onClick={() => setText(lang, field.key, clone(def))}>
              ↺ {ui.reset}
            </button>
          )}
        </div>
        {field.hint && <p className="adm-hint">{L(field.hint, uiLang)}</p>}
        {input}
        {missing && lang !== "de" && <p className="adm-hint warn">{ui.missingHint}</p>}
        {showRef && (
          <details className="adm-ref" open={missing}>
            <summary>{ui.reference}</summary>
            {refView}
          </details>
        )}
      </div>
    );
  };

  const uploadImage = async (img: ImageDef, file: File | undefined) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return showToast({ kind: "err", text: ui.imgType });
    if (file.size > 5 * 1024 * 1024) return showToast({ kind: "err", text: ui.imgTooBig });
    setUploading(img.key);
    const res = await store.upload(img.key, file);
    setUploading(null);
    if (!res.url) return showToast({ kind: "err", text: `${ui.saveError} ${res.error ?? ""}` });
    setSetting(img.key, res.url);
    showToast({ kind: "info", text: ui.imgUploaded });
  };

  const fmtDate = (iso?: string) =>
    iso ? new Intl.DateTimeFormat(uiLang === "ro" ? "ro-RO" : "de-DE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso)) : "";

  const previewHref = `/${lang}${section.anchor ? `#${section.anchor}` : section.id === "legal" ? "/impressum" : ""}`;

  return (
    <div className="adm">
      <aside className={`adm-side${navOpen ? " open" : ""}`}>
        <div className="adm-side-top">
          <div className="adm-brand">
            <svg aria-hidden="true">
              <use href="#shield" />
            </svg>
            <span>
              <b>VIGAS</b>
              <i>{ui.appTitle}</i>
            </span>
          </div>
          <button type="button" className="adm-burger" aria-label="Menu" aria-expanded={navOpen} onClick={() => setNavOpen((o) => !o)}>
            <Ico name="i-menu" />
          </button>
        </div>
        <div className="adm-search">
          <Ico name="i-search" />
          <input type="search" placeholder={ui.search} value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <nav className="adm-nav">
          {SECTIONS.map((s) => {
            const miss = missingCount(s, lang);
            return (
              <button
                key={s.id}
                type="button"
                className={s.id === sectionId && !q ? "active" : undefined}
                onClick={() => {
                  setSectionId(s.id);
                  setQuery("");
                  setNavOpen(false);
                  mainRef.current?.scrollTo({ top: 0 });
                  window.scrollTo({ top: 0 });
                }}
              >
                <Ico name={s.icon} />
                <span>{L(s.title, uiLang)}</span>
                {miss > 0 && <em className="warn">{miss}</em>}
              </button>
            );
          })}
        </nav>
        <div className="adm-side-foot">
          <div className="adm-uilang" role="group" aria-label={ui.panelLang}>
            {(["ro", "de"] as UiLang[]).map((l) => (
              <button key={l} type="button" aria-pressed={uiLang === l} onClick={() => setUiLang(l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
          <a className="adm-sitelink" href={`/${lang}`} target="_blank" rel="noopener">
            {ui.openSite} ↗
          </a>
          {store.demo && <p className="adm-demo">{ui.demoMode}</p>}
          <div className="adm-user">
            <span title={store.email}>{store.email}</span>
            {onLogout && (
              <button type="button" onClick={onLogout}>
                {ui.logout}
              </button>
            )}
          </div>
        </div>
      </aside>

      <div className="adm-main" ref={mainRef}>
        <header className="adm-top">
          <div className="adm-langs" role="tablist" aria-label={ui.editing}>
            <span className="adm-langs-label">{ui.editing}</span>
            {locales.map((l) => {
              const miss = missingTotal(l);
              return (
                <button key={l} type="button" role="tab" aria-selected={lang === l} onClick={() => setLang(l)}>
                  <b>{l.toUpperCase()}</b>
                  <span>{localeNames[l]}</span>
                  {miss > 0 ? <em className="warn">{miss}</em> : <em className="ok">✓</em>}
                </button>
              );
            })}
          </div>
          <div className="adm-actions">
            <span className={`adm-status${dirty ? " dirty" : ""}`}>
              {dirty ? ui.unsaved : meta.at ? `${ui.lastSaved}: ${fmtDate(meta.at)}${meta.by ? ` · ${ui.by} ${meta.by}` : ""}` : ui.neverSaved}
            </span>
            <a className="adm-btn ghost" href={previewHref} target="_blank" rel="noopener">
              {ui.preview} ↗
            </a>
            <button type="button" className="adm-btn gold" disabled={!dirty || saving} onClick={save} title={ui.shortcut}>
              {saving ? ui.saving : ui.save}
            </button>
          </div>
        </header>

        <div className="adm-content">
          {q ? (
            <>
              <div className="adm-head">
                <h1>
                  {ui.results} „{query}”
                </h1>
              </div>
              {searchHits.length ? searchHits.map(({ sec, field }) => renderField(field, L(sec.title, uiLang))) : <p className="adm-muted">{ui.noResults}</p>}
            </>
          ) : (
            <>
              <div className="adm-head">
                <span className="adm-head-ic">
                  <Ico name={section.icon} />
                </span>
                <div>
                  <h1>{L(section.title, uiLang)}</h1>
                  <p>{L(section.intro, uiLang)}</p>
                </div>
                {section.fields && (
                  <span className="adm-head-lang">
                    {localeNames[lang]} · {missingCount(section, lang) ? `${missingCount(section, lang)} ${ui.missing}` : ui.complete}
                  </span>
                )}
              </div>

              {section.fields?.map((field) => renderField(field))}

              {section.settings && (
                <div className="adm-field">
                  <p className="adm-hint">{ui.sameAll}</p>
                  <div className="adm-grid">
                    {section.settings.map((s) => (
                      <label key={s.key} className="adm-setting">
                        <span>{L(s.label, uiLang)}</span>
                        <input value={content.settings[s.key]} onChange={(e) => setSetting(s.key, e.target.value)} />
                        {s.hint && <small>{L(s.hint, uiLang)}</small>}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {section.account &&
                (store.demo ? (
                  <p className="adm-hint">{ui.demoMode}</p>
                ) : (
                  <AccountPanel uiLang={uiLang} notify={(kind, text) => showToast({ kind, text })} />
                ))}

              {section.images && (
                <div className="adm-images">
                  {section.images.map((img) => (
                    <div className="adm-image" key={img.key}>
                      <div className="adm-image-prev">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={content.settings[img.key]} alt="" />
                      </div>
                      <div className="adm-image-body">
                        <h3>{L(img.label, uiLang)}</h3>
                        <p className="adm-hint">{L(img.hint, uiLang)}</p>
                        <div className="adm-image-tools">
                          <label className="adm-btn navy">
                            {uploading === img.key ? ui.uploading : ui.upload}
                            <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => uploadImage(img, e.target.files?.[0])} />
                          </label>
                          {content.settings[img.key] !== DEFAULT_CONTENT.settings[img.key] && (
                            <button type="button" className="adm-btn ghost" onClick={() => setSetting(img.key, DEFAULT_CONTENT.settings[img.key])}>
                              ↺ {ui.resetImage}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  <p className="adm-hint">{ui.sameAll}</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {toast && (
        <div className={`adm-toast ${toast.kind}`} role="status">
          {toast.text}
        </div>
      )}
    </div>
  );
}
