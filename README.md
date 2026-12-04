# VIGAS Personal GmbH — website

The website for VIGAS Personal GmbH (Groß-Umstadt), a temporary-staffing and recruitment company, in 4 languages (DE / RO / RU / EN), with an editing panel for all texts and photos.

- **Stack:** Next.js 14 (App Router) + React 18, plain CSS (`src/app/globals.css`); fonts are self-hosted through `next/font`.
- **Texts and photos:** Supabase (Frankfurt region). The built-in texts in `src/content/defaults.json` are the starting point, and also the fallback if Supabase can't be reached.
- **Form:** `/api/contact` sends an email with the attachments over SMTP. Nothing personal is stored.
- **Hosting:** Vercel (`fra1` region). A daily cron job keeps the free Supabase project awake.
- **Design:** the prototype the client approved is in `design/prototype.html`.

## Structure

| Path | What it is |
| --- | --- |
| `/de`, `/ro`, `/ru`, `/en` | The site. `/` redirects based on the browser's language (and then a `lang` cookie). |
| `/{lang}/impressum`, `/{lang}/datenschutz` | Legal pages, edited from the panel |
| `/admin` | Editing panel (Supabase login) |
| `src/content/defaults.json` | All built-in texts for the 4 languages + company details |
| `src/components/admin/schema.ts` | What the panel shows: sections, fields, labels (RO/DE) |
| `supabase/schema.sql` | Tables, access rules (RLS) and the photo bucket |

## Local setup

```bash
npm install
cp .env.example .env.local   # fill in the values (see below)
npm run dev                  # http://localhost:3000
```

Without Supabase the site runs with the built-in texts. Without SMTP the form replies "not configured" and sends nothing.

**Panel demo mode (local only):** with `npm run dev` and no Supabase, `/admin` saves to `.local-content.json` and asks for the password in `ADMIN_DEMO_PASSWORD` (`.env.local`). Without that password set, the panel won't open. In production this mode is switched off, and the panel only accepts Supabase accounts (email + password) listed in `admins`.

## Supabase setup (once)

1. Create a project at supabase.com, region **Frankfurt (eu-central-1)**.
2. SQL Editor → paste and run `supabase/schema.sql`.
3. Authentication → Providers → Email: **turn off "Allow new users to sign up"** (only invited people should get in).
   In Authentication → Policies (or Password settings), set a minimum password length of **12 characters** with letters and digits.
4. Authentication → URL Configuration: Site URL = the site's domain, and add `https://DOMAIN/admin` to Redirect URLs (needed for password reset).
5. Authentication → Users → **Add user** (email + password) for each person who edits.
6. Copy their UUID and run in SQL Editor: `insert into public.admins (user_id) values ('UUID');`
7. Settings → API: copy the `Project URL` and the `anon public` key into `.env.local` / Vercel.

On the first save the panel creates the `main` row with all texts. Until then the site shows the built-in texts.

## Vercel

Environment variables (Production + Preview): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `MAIL_TO`, `CRON_SECRET`.

- After changing `NEXT_PUBLIC_*` → **redeploy** (those values are baked into the build).
- The cron job in `vercel.json` calls `/api/keepalive` daily. Vercel sends `CRON_SECRET` automatically as a Bearer token.
- Attachments: at most **4 MB** in total per message (Vercel's request limit is ~4.5 MB). The form checks this and shows the error in the visitor's language.

## How the panel works

- Pick the **language** at the top (DE/RO/RU/EN) and the **section** on the left. The number next to a language or section counts the untranslated fields.
- For RO/RU/EN the German original is shown under each field. "Preia din germană" copies it, and "Textul inițial" restores the built-in text.
- A field cleared in RO/RU/EN shows the **German** text on the site.
- Hero title, line 2: the word between `*asterisks*` turns gold.
- Legal pages: `## Heading` on its own line, a blank line starts a new paragraph, and `> text` is a highlighted note. In other languages the German version is shown if none is filled in.
- **Salvează** (or Ctrl/⌘+S) saves to Supabase and refreshes the site straight away (`/api/revalidate`).
- New photos go to the `site-images` bucket and appear on the site after **Salvează**.

## Before launch (open items)

- [ ] Domain + mailbox (e.g. `info@vigas-personal.de`) → SMTP credentials in Vercel; test the form for real.
- [ ] Impressum: HRB number, registry court, VAT ID, AÜG permit (marked `[…]` in the text).
- [ ] Datenschutz: legal review, retention periods, data processing agreements with Vercel and Supabase.
- [ ] Have the company confirm the promises on the site (permanent contracts, holiday/Christmas pay, pension, Equal Pay) and whether support is offered in Russian too.
- [ ] Own photos (optional): the FAQ photo comes from Unsplash (free license). The hero photo was provided by the client.
