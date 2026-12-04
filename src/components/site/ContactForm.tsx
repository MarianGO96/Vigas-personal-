"use client";

import { isValidElement, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n";

type Kind = "cand" | "comp";
type DropKey = "cv" | "extra" | "jd";
type Tx = Record<string, string>;

const MAX_BYTES = 4 * 1024 * 1024;
const EXT: Record<DropKey, string[]> = {
  cv: ["pdf", "doc", "docx"],
  jd: ["pdf", "doc", "docx"],
  extra: ["pdf", "doc", "docx", "jpg", "jpeg", "png"],
};
const REQUIRED: Record<Kind, string[]> = {
  cand: ["first", "last", "email", "phone"],
  comp: ["company", "contact", "email", "message"],
};

const kb = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

function Ico({ name }: { name: string }) {
  return (
    <svg className="icon" aria-hidden="true">
      <use href={`#${name}`} />
    </svg>
  );
}

export function ContactForm({ tx, locale }: { tx: Tx; locale: Locale }) {
  const [tab, setTab] = useState<Kind>("cand");
  const [phase, setPhase] = useState<"form" | "sending" | "done">("form");
  const [files, setFiles] = useState<Record<DropKey, File[]>>({ cv: [], extra: [], jd: [] });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sendError, setSendError] = useState(false);
  const [step, setStep] = useState(0);
  const [pct, setPct] = useState(0);
  const [done, setDone] = useState<{ title: string; ref: string; files: string }>();
  const [minDate, setMinDate] = useState<string>();
  const [over, setOver] = useState<DropKey | null>(null);
  const started = useRef(Date.now());
  const forms = { cand: useRef<HTMLFormElement>(null), comp: useRef<HTMLFormElement>(null) };
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMinDate(new Date().toISOString().slice(0, 10)), []);
  useEffect(() => {
    setErrors({});
    setSendError(false);
  }, [tab]);

  // Any "#kontakt" button on the page with data-tab opens the right form tab.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[data-tab]");
      if (a && phase === "form") setTab(a.getAttribute("data-tab") === "comp" ? "comp" : "cand");
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [phase]);

  const setErr = (name: string, key?: string) =>
    setErrors((prev) => {
      const next = { ...prev };
      if (key) next[name] = key;
      else delete next[name];
      return next;
    });

  const addFiles = (k: DropKey, list: FileList | null, multiple: boolean) => {
    if (!list) return;
    let err: string | undefined;
    const ok: File[] = [];
    for (const f of Array.from(list)) {
      const ext = (f.name.split(".").pop() || "").toLowerCase();
      if (!EXT[k].includes(ext)) err = "err.type";
      else if (f.size > MAX_BYTES) err = "err.size";
      else ok.push(f);
    }
    if (ok.length) setFiles((prev) => ({ ...prev, [k]: multiple ? [...prev[k], ...ok].slice(0, 8) : [ok[0]!] }));
    setErr(k, err);
  };

  const removeFile = (k: DropKey, i: number) => setFiles((prev) => ({ ...prev, [k]: prev[k].filter((_, j) => j !== i) }));

  const validate = (kind: Kind, form: HTMLFormElement) => {
    const fd = new FormData(form);
    const next: Record<string, string> = {};
    for (const name of REQUIRED[kind]) {
      const v = String(fd.get(name) ?? "").trim();
      if (!v) next[name] = "err.req";
      else if (name === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) next[name] = "err.email";
    }
    const keys: DropKey[] = kind === "cand" ? ["cv", "extra"] : ["jd"];
    if (kind === "cand" && !files.cv.length) next.cv = "err.cv";
    const total = keys.reduce((sum, k) => sum + files[k].reduce((s, f) => s + f.size, 0), 0);
    if (total > MAX_BYTES) next[kind === "cand" ? "extra" : "jd"] = "err.total";
    if (!fd.get("consent")) next.consent = "err.consent";
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) {
      const el = form.querySelector<HTMLElement>(`[name="${first}"], [data-drop="${first}"] input`);
      el?.focus({ preventScroll: true });
      el?.closest(".field")?.scrollIntoView({ behavior: "smooth", block: "center" });
      const btn = form.querySelector<HTMLButtonElement>("button[type=submit]");
      btn?.classList.remove("shake");
      void btn?.offsetWidth;
      btn?.classList.add("shake");
    }
    return !first;
  };

  const submit = async (kind: Kind, e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setSendError(false);
    if (!validate(kind, form)) return;
    const fd = new FormData(form);
    fd.set("kind", kind);
    fd.set("locale", locale);
    fd.set("started", String(started.current));
    const keys: DropKey[] = kind === "cand" ? ["cv", "extra"] : ["jd"];
    keys.forEach((k) => files[k].forEach((f) => fd.append(k, f, f.name)));

    setPhase("sending");
    setStep(1);
    setPct(10);
    cardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    const timer = setInterval(() => setPct((p) => (p < 85 ? p + 5 : p)), 180);
    setTimeout(() => setStep((s) => Math.max(s, 2)), 600);
    try {
      const res = await fetch("/api/contact", { method: "POST", body: fd });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; ref?: string };
      clearInterval(timer);
      if (!res.ok || !data.ok) throw new Error("send failed");
      setStep(4);
      setPct(100);
      const name = String(fd.get("first") ?? "").trim();
      const list = keys.flatMap((k) => files[k]);
      setDone({
        title: (kind === "cand" ? tx["done.cand"] : tx["done.comp"]).replace("{name}", name),
        ref: data.ref ?? "",
        files: `${tx["done.files"]}: ${list.length ? list.map((f) => `${f.name} (${kb(f.size)})`).join(", ") : tx["done.none"]}`,
      });
      setTimeout(() => setPhase("done"), 400);
    } catch {
      clearInterval(timer);
      setPhase("form");
      setSendError(true);
    }
  };

  const again = () => {
    forms[tab].current?.reset();
    setFiles({ cv: [], extra: [], jd: [] });
    setErrors({});
    setDone(undefined);
    setPhase("form");
    started.current = Date.now();
  };

  const field = (name: string, label: string, input: ReactNode, opts: { req?: boolean; full?: boolean } = {}) => (
    <div className={`field${opts.full ? " full" : ""}${errors[name] ? " invalid" : ""}`}>
      <label htmlFor={isValidElement<{ id?: string }>(input) ? input.props.id : undefined} className={opts.req ? "req" : undefined}>
        {label}
      </label>
      {input}
      <p className="err" aria-live="polite">
        {errors[name] ? tx[errors[name]] : ""}
      </p>
    </div>
  );

  const drop = (k: DropKey, opts: { title: string; html: string; hint: string; accept: string; multiple?: boolean; req?: boolean; optional?: boolean }) => (
    <div className={`field full drop${errors[k] ? " invalid" : ""}`} data-drop={k}>
      <span className={`lbl${opts.req ? " req" : ""}`}>
        <span>{opts.title}</span>
        {opts.optional && <span className="opt">{tx["opt"]}</span>}
      </span>
      <input
        type="file"
        id={`file-${k}`}
        className="sr"
        accept={opts.accept}
        multiple={opts.multiple}
        onChange={(e) => {
          addFiles(k, e.target.files, !!opts.multiple);
          e.target.value = "";
        }}
      />
      <label
        htmlFor={`file-${k}`}
        className={`drop-zone${over === k ? " over" : ""}`}
        onDragEnter={(e) => {
          e.preventDefault();
          setOver(k);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={() => setOver(null)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(null);
          addFiles(k, e.dataTransfer.files, !!opts.multiple);
        }}
      >
        <span className="up">
          <Ico name={k === "extra" ? "i-file" : "i-up"} />
        </span>
        <span>
          <b dangerouslySetInnerHTML={{ __html: opts.html }} />
          <small>{opts.hint}</small>
        </span>
      </label>
      {files[k].length > 0 && (
        <ul className="files">
          {files[k].map((f, i) => (
            <li key={`${f.name}-${i}`}>
              <span className="ficon">
                <Ico name="i-file" />
              </span>
              <span className="fname">{f.name}</span>
              <span className="fsize">{kb(f.size)}</span>
              <button type="button" aria-label="Remove" onClick={() => removeFile(k, i)}>
                <Ico name="i-x" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="err" aria-live="polite">
        {errors[k] ? tx[errors[k]] : ""}
      </p>
    </div>
  );

  const industry = (id: string) => (
    <select id={id} name="industry" defaultValue="">
      {["none", "log", "prod", "tech", "drive", "other"].map((k) => (
        <option key={k} value={k === "none" ? "" : k}>
          {tx[`ind.${k}`]}
        </option>
      ))}
    </select>
  );

  const consent = (id: string) => (
    <div className={`field full${errors.consent ? " invalid" : ""}`}>
      <label className="consent" htmlFor={id}>
        <input type="checkbox" id={id} name="consent" value="yes" onChange={(e) => e.target.checked && setErr("consent")} />
        <span dangerouslySetInnerHTML={{ __html: tx["consent"]! }} />
      </label>
      <p className="err" aria-live="polite">
        {errors.consent ? tx[errors.consent] : ""}
      </p>
    </div>
  );

  const honeypot = (
    <div className="hp" aria-hidden="true">
      <label>
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );

  const submitRow = (label: string) => (
    <>
      {sendError && (
        <p className="form-error" role="alert">
          {tx["err.send"]}
        </p>
      )}
      <div className="submit-row">
        <button className="btn btn-gold" type="submit">
          <span>{label}</span>
          <Ico name="i-arrow" />
        </button>
        <p className="form-note">{tx["form.privacy"]}</p>
      </div>
    </>
  );

  const clearOnInput = (e: FormEvent<HTMLFormElement>) => {
    const name = (e.target as HTMLInputElement).name;
    if (name && errors[name]) setErr(name);
  };

  return (
    <div className="form-card" ref={cardRef}>
      <div hidden={phase !== "form"}>
        <div className="tabs" role="tablist" data-active={tab}>
          <span className="tab-ind" aria-hidden="true" />
          {(["cand", "comp"] as Kind[]).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              id={`tab-${k}`}
              aria-controls={`form-${k}`}
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft" || e.key === "ArrowRight") setTab(tab === "cand" ? "comp" : "cand");
              }}
            >
              <Ico name={k === "cand" ? "i-user" : "i-bldg"} />
              <span>{tx[`tab.${k}`]}</span>
            </button>
          ))}
        </div>

        <form id="form-cand" ref={forms.cand} className="fpanel" role="tabpanel" aria-labelledby="tab-cand" noValidate hidden={tab !== "cand"} onSubmit={(e) => submit("cand", e)} onInput={clearOnInput}>
          {honeypot}
          <div className="grid2">
            {field("first", tx["f.first"]!, <input id="cand-first" name="first" autoComplete="given-name" />, { req: true })}
            {field("last", tx["f.last"]!, <input id="cand-last" name="last" autoComplete="family-name" />, { req: true })}
            {field("email", tx["f.email"]!, <input id="cand-email" name="email" type="email" autoComplete="email" placeholder="name@beispiel.de" />, { req: true })}
            {field("phone", tx["f.phone"]!, <input id="cand-phone" name="phone" type="tel" autoComplete="tel" placeholder="+49 …" />, { req: true })}
            {field("position", tx["f.position"]!, <input id="cand-position" name="position" placeholder={tx["f.position.ph"]} />)}
            {field("industry", tx["f.industry"]!, industry("cand-industry"))}
            <div className="field full">
              <span className="lbl" id="cand-german-l">
                {tx["f.german"]}
              </span>
              <div className="seg" role="radiogroup" aria-labelledby="cand-german-l">
                {[
                  ["none", tx["f.german0"]],
                  ["A1", "A1"],
                  ["A2", "A2"],
                  ["B1", "B1"],
                  ["B2", "B2"],
                  ["C1", "C1+"],
                ].map(([v, l]) => (
                  <label key={v}>
                    <input type="radio" name="german" value={v} defaultChecked={v === "B1"} />
                    <span>{l}</span>
                  </label>
                ))}
              </div>
            </div>
            {field("start", tx["f.start"]!, <input id="cand-start" name="start" type="date" min={minDate} />)}
            {field(
              "license",
              tx["f.license"]!,
              <select id="cand-license" name="license" defaultValue="">
                <option value="">{tx["f.license0"]}</option>
                <option value="B">B</option>
                <option value="C/CE">C / CE</option>
                <option value="Stapler">{tx["f.forklift"]}</option>
              </select>,
            )}
            {field("message", tx["f.msg"]!, <textarea id="cand-message" name="message" placeholder={tx["f.msg.ph"]} />, { full: true })}
            {drop("cv", { title: tx["f.cv"]!, html: tx["drop.t"]!, hint: tx["drop.h"]!, accept: ".pdf,.doc,.docx", req: true })}
            {drop("extra", { title: tx["f.extra"]!, html: tx["drop.t2"]!, hint: tx["drop.h2"]!, accept: ".pdf,.doc,.docx,.jpg,.jpeg,.png", multiple: true, optional: true })}
            {consent("cand-consent")}
          </div>
          {submitRow(tx["submit.cand"]!)}
        </form>

        <form id="form-comp" ref={forms.comp} className="fpanel" role="tabpanel" aria-labelledby="tab-comp" noValidate hidden={tab !== "comp"} onSubmit={(e) => submit("comp", e)} onInput={clearOnInput}>
          {honeypot}
          <div className="grid2">
            <div className="field full">
              <span className="lbl" id="comp-need-l">
                {tx["f.need"]}
              </span>
              <div className="seg" role="radiogroup" aria-labelledby="comp-need-l">
                {[
                  ["AÜ", tx["s1.t"]],
                  ["PV", tx["s2.t"]],
                  ["Beratung", tx["f.need3"]],
                ].map(([v, l]) => (
                  <label key={v}>
                    <input type="radio" name="need" value={v} defaultChecked={v === "AÜ"} />
                    <span>{l}</span>
                  </label>
                ))}
              </div>
            </div>
            {field("company", tx["f.company"]!, <input id="comp-company" name="company" autoComplete="organization" />, { req: true })}
            {field("contact", tx["f.contact"]!, <input id="comp-contact" name="contact" autoComplete="name" />, { req: true })}
            {field("email", tx["f.email"]!, <input id="comp-email" name="email" type="email" autoComplete="email" placeholder="name@firma.de" />, { req: true })}
            {field("phone", tx["f.phone"]!, <input id="comp-phone" name="phone" type="tel" autoComplete="tel" placeholder="+49 …" />)}
            {field("industry", tx["f.industry"]!, industry("comp-industry"))}
            {field("location", tx["f.location"]!, <input id="comp-location" name="location" placeholder={tx["f.location.ph"]} />)}
            {field("count", tx["f.count"]!, <input id="comp-count" name="count" type="number" min={1} max={500} defaultValue={1} inputMode="numeric" />)}
            {field("start", tx["f.cstart"]!, <input id="comp-start" name="start" type="date" min={minDate} />)}
            {field("message", tx["f.cmsg"]!, <textarea id="comp-message" name="message" placeholder={tx["f.cmsg.ph"]} />, { full: true, req: true })}
            {drop("jd", { title: tx["f.jd"]!, html: tx["drop.t2"]!, hint: tx["drop.h2"]!, accept: ".pdf,.doc,.docx", multiple: true, optional: true })}
            {consent("comp-consent")}
          </div>
          {submitRow(tx["submit.comp"]!)}
        </form>
      </div>

      {phase === "sending" && (
        <div className="sending" aria-live="polite">
          <h3>{tx["s.title"]}</h3>
          <div className="pbar">
            <b style={{ width: `${pct}%` }} />
          </div>
          <ul className="sstep">
            {["s.check", "s.upload", "s.mail"].map((k, i) => (
              <li key={k} className={step > i + 1 ? "ok" : step === i + 1 ? "run" : ""}>
                <span className="st">
                  <Ico name="i-check" />
                </span>
                <span>{tx[k]}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {phase === "done" && done && (
        <div className="done" aria-live="polite">
          <div className="check">
            <svg viewBox="0 0 96 96" aria-hidden="true">
              <circle cx="48" cy="48" r="44" />
              <path d="M30 49l12 12 24-26" />
            </svg>
            <div className="burst" aria-hidden="true">
              {Array.from({ length: 18 }, (_, i) => {
                const a = (i / 18) * Math.PI * 2;
                const r = 70 + ((i * 37) % 40);
                const c = ["var(--gold)", "var(--navy)", "var(--gold-2)"][i % 3];
                return <i key={i} style={{ ["--x" as string]: `${Math.round(Math.cos(a) * r)}px`, ["--y" as string]: `${Math.round(Math.sin(a) * r)}px`, ["--c" as string]: c }} />;
              })}
            </div>
          </div>
          <h3>{done.title}</h3>
          <p>{tx["done.d"]}</p>
          {done.ref && <div className="ref">{done.ref}</div>}
          <p className="sum">{done.files}</p>
          <button type="button" className="btn btn-navy" onClick={again}>
            <span>{tx["done.again"]}</span>
          </button>
        </div>
      )}
    </div>
  );
}
