import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_TOTAL = 4 * 1024 * 1024; // stay under the ~4.5 MB request limit common on hosts
const FILE_FIELDS: Record<string, string[]> = {
  cv: ["pdf", "doc", "docx"],
  extra: ["pdf", "doc", "docx", "jpg", "jpeg", "png"],
  jd: ["pdf", "doc", "docx"],
};
const MIME: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
};

// Best-effort limit per server instance: 5 submissions per IP every 10 minutes.
const hits = new Map<string, number[]>();
function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((ts) => now - ts < 10 * 60 * 1000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const clean = (v: FormDataEntryValue | null, max = 2000) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const safeName = (n: string) => n.replace(/[^\p{L}\p{N}._ -]+/gu, "_").slice(0, 120) || "datei";

const LABELS: Record<string, string> = {
  first: "Vorname",
  last: "Nachname",
  email: "E-Mail",
  phone: "Telefon",
  position: "Gewünschte Tätigkeit",
  industry: "Bereich",
  german: "Deutschkenntnisse",
  start: "Verfügbar ab / benötigt ab",
  license: "Führerschein",
  message: "Nachricht",
  need: "Gewünschte Leistung",
  company: "Firma",
  contact: "Ansprechpartner",
  location: "Einsatzort",
  count: "Anzahl Mitarbeiter",
  locale: "Sprache der Website",
};
const FIELDS = {
  cand: ["first", "last", "email", "phone", "position", "industry", "german", "start", "license", "message", "locale"],
  comp: ["need", "company", "contact", "email", "phone", "industry", "location", "count", "start", "message", "locale"],
};
const REQUIRED = { cand: ["first", "last", "email", "phone"], comp: ["company", "contact", "email", "message"] };
const INDUSTRY: Record<string, string> = { log: "Lager & Logistik", prod: "Produktion", tech: "Technik & Handwerk", drive: "Fahrdienst", other: "Sonstiges" };
const NEED: Record<string, string> = { "AÜ": "Arbeitnehmerüberlassung", PV: "Personalvermittlung", Beratung: "Beratung" };

function reference() {
  const d = new Date();
  return `VP-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export async function POST(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0]!.trim() || "unknown";
  if (rateLimited(ip)) return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });

  let fd: FormData;
  try {
    fd = await req.formData();
  } catch {
    return NextResponse.json({ ok: false, error: "bad_request" }, { status: 400 });
  }

  const kind = fd.get("kind") === "comp" ? "comp" : "cand";
  const ref = reference();

  // Spam traps: hidden field filled in, or sent faster than a person can type. Pretend success.
  const started = Number(fd.get("started") ?? 0);
  if (clean(fd.get("website")) || !started || Date.now() - started < 3000) {
    return NextResponse.json({ ok: true, ref });
  }

  const values: Record<string, string> = {};
  for (const k of FIELDS[kind]) values[k] = clean(fd.get(k), k === "message" ? 5000 : 300);
  if (values.industry) values.industry = INDUSTRY[values.industry] ?? values.industry;
  if (values.need) values.need = NEED[values.need] ?? values.need;
  if (values.german === "none") values.german = "keine";

  const missing = REQUIRED[kind].filter((k) => !values[k]);
  if (missing.length || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email ?? "") || fd.get("consent") !== "yes") {
    return NextResponse.json({ ok: false, error: "invalid", missing }, { status: 400 });
  }

  const attachments: { filename: string; content: Buffer; contentType: string }[] = [];
  let total = 0;
  for (const [field, exts] of Object.entries(FILE_FIELDS)) {
    if ((kind === "cand" && field === "jd") || (kind === "comp" && field !== "jd")) continue;
    for (const entry of fd.getAll(field)) {
      if (!(entry instanceof File) || entry.size === 0) continue;
      const ext = (entry.name.split(".").pop() || "").toLowerCase();
      if (!exts.includes(ext)) return NextResponse.json({ ok: false, error: "file_type" }, { status: 400 });
      total += entry.size;
      if (total > MAX_TOTAL) return NextResponse.json({ ok: false, error: "too_large" }, { status: 413 });
      attachments.push({ filename: safeName(entry.name), content: Buffer.from(await entry.arrayBuffer()), contentType: MIME[ext]! });
    }
  }
  if (kind === "cand" && !fd.getAll("cv").some((f) => f instanceof File && f.size > 0)) {
    return NextResponse.json({ ok: false, error: "cv_missing" }, { status: 400 });
  }

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_SECURE, MAIL_FROM, MAIL_TO } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !MAIL_TO) {
    console.error("[contact] SMTP is not configured; message not sent", { ref, kind });
    return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
  }

  const who = kind === "cand" ? `${values.first} ${values.last}` : values.company!;
  const subject =
    kind === "cand"
      ? `Bewerbung: ${who}${values.position ? ` – ${values.position}` : ""} [${ref}]`
      : `Personalanfrage: ${who}${values.need ? ` – ${values.need}` : ""} [${ref}]`;
  const rows = FIELDS[kind].filter((k) => values[k]).map((k) => [LABELS[k] ?? k, values[k]!] as const);
  const heading = kind === "cand" ? "Neue Bewerbung über die Website" : "Neue Personalanfrage über die Website";
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#0E1A2E">
<h2 style="color:#0B1F3A;margin:0 0 4px">${esc(heading)}</h2>
<p style="color:#56637A;margin:0 0 16px">Vorgangsnummer ${esc(ref)}</p>
<table cellpadding="8" style="border-collapse:collapse">${rows
    .map(([l, v]) => `<tr><td style="background:#F4F6FA;font-weight:bold;vertical-align:top;white-space:nowrap">${esc(l)}</td><td style="white-space:pre-wrap">${esc(v)}</td></tr>`)
    .join("")}</table>
<p style="color:#56637A;margin-top:16px">Anhänge: ${attachments.length ? attachments.map((a) => esc(a.filename)).join(", ") : "keine"}<br>Einwilligung zur Datenverarbeitung: ja</p></div>`;
  const text = `${heading}\nVorgangsnummer ${ref}\n\n${rows.map(([l, v]) => `${l}: ${v}`).join("\n")}\n\nAnhänge: ${attachments.map((a) => a.filename).join(", ") || "keine"}`;

  try {
    const port = Number(SMTP_PORT || 587);
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port,
      secure: SMTP_SECURE ? SMTP_SECURE === "true" : port === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
    await transporter.sendMail({
      from: MAIL_FROM || SMTP_USER,
      to: MAIL_TO.split(",").map((s) => s.trim()),
      replyTo: `${who} <${values.email}>`,
      subject,
      text,
      html,
      attachments,
    });
  } catch (err) {
    console.error("[contact] sending failed", { ref, err });
    return NextResponse.json({ ok: false, error: "send_failed" }, { status: 502 });
  }

  return NextResponse.json({ ok: true, ref });
}
