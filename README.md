# VIGAS Personal GmbH — website

The website for VIGAS Personal GmbH (Groß-Umstadt), a temporary-staffing and recruitment company, in 4 languages (DE / RO / RU / EN), with an editing panel for all texts and photos.

- **Stack:** Next.js 14 (App Router) + React 18, plain CSS (`src/app/globals.css`); fonts are self-hosted through `next/font`.
- **Texts, photos, admins:** the hosting's **MySQL** database (GoDaddy app → Hosted Database). The tables are created automatically on first start (`db/schema.sql` if you want to create them by hand). The built-in texts in `src/content/defaults.json` are the starting point, and the fallback if the database is unreachable.
- **Panel login:** own accounts in MySQL (scrypt-hashed passwords, signed `HttpOnly` + `SameSite=Strict` cookie, 12 h sessions, brute-force brake).
- **Form:** `/api/contact` sends an email with the attachments over SMTP. Nothing personal is stored.
- **Hosting:** any Node.js host (GoDaddy Node.js app). Requires Node ≥ 18.18.
- **Design:** the prototype the client approved is in `design/prototype.html`.

## Structure

| Path | What it is |
| --- | --- |
| `/de`, `/ro`, `/ru`, `/en` | The site. `/` redirects based on the browser's language (and then a `lang` cookie). |
| `/{lang}/impressum`, `/{lang}/datenschutz` | Legal pages, edited from the panel |
| `/admin` | Editing panel (email + password) |
| `/api/admin/*` | Panel API: login, setup, content, photo upload, accounts |
| `/api/images/{id}` | Photos uploaded from the panel (stored in MySQL) |
| `src/content/defaults.json` | All built-in texts for the 4 languages + company details |
| `src/components/admin/schema.ts` | What the panel shows: sections, fields, labels (RO/DE) |
| `db/schema.sql` | MySQL tables (optional; created automatically) |

## Local setup

```bash
npm install
cp .env.example .env.local   # fill in what you need (see below)
npm run dev                  # http://localhost:3000
```

- **Without a database** the site runs with the built-in texts, and `/admin` starts in **demo mode**: it saves to `.local-content.json` and asks for `ADMIN_DEMO_PASSWORD`. The demo mode is switched off in production.
- **With a database** (`DB_*` filled in), everything works as in production.
- **Without SMTP** the form replies "not configured" and sends nothing.

## Going live on GoDaddy (Node.js app)

1. **Connect the code:** app → Settings → Integrations → GitHub → this repository, branch `main`.
2. **Build and start commands** (if the app asks): build `npm ci && npm run build`, start `npm start`. Next.js reads the port from `PORT`.
3. **Secrets** (app → Settings → Secrets):

   | Name | Value |
   | --- | --- |
   | `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | from Settings → Hosted Database → Open database guide |
   | `SESSION_SECRET` | random, at least 32 characters (changing it logs everyone out) |
   | `ADMIN_SETUP_TOKEN` | secret code, at least 12 characters: creates the first admin and resets forgotten passwords |
   | `NEXT_PUBLIC_SITE_URL` | `https://www.vigas-personal.de` (redeploy after changing it) |
   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `MAIL_TO` | the mailbox that sends the form |

4. **Deploy**, then open `https://DOMAIN/admin`. The first screen asks for `ADMIN_SETUP_TOKEN`, your email and a password, and creates the first admin.
5. In the panel, under **Cont și administratori**, add the other admins (e.g. Vitalie).
6. **Domain:** app → Settings → Domains → add `vigas-personal.de` and `www.vigas-personal.de`.
7. **Test the form** with a real CV.

Attachments: at most **4 MB** in total per message (kept below the ~4.5 MB request limit common on hosts). The form checks this and shows the error in the visitor's language.

**Forgot the password?** On the login screen, "Ai uitat parola?" sets a new password for any admin email, with `ADMIN_SETUP_TOKEN`.

## How the panel works

- Pick the **language** at the top (DE/RO/RU/EN) and the **section** on the left. The number next to a language or section counts the untranslated fields.
- For RO/RU/EN the German original is shown under each field. "Preia din germană" copies it, and "Textul inițial" restores the built-in text.
- A field cleared in RO/RU/EN shows the **German** text on the site.
- Hero title, line 2: the word between `*asterisks*` turns gold.
- Legal pages: `## Heading` on its own line, a blank line starts a new paragraph, and `> text` is a highlighted note. In other languages the German version is shown if none is filled in.
- **Salvează** (or Ctrl/⌘+S) saves to MySQL and refreshes the site straight away.
- New photos are stored in the database and appear on the site after **Salvează**.

## Before launch (open items)

- [ ] Domain + mailbox (e.g. `info@vigas-personal.de`) → SMTP values in Secrets; test the form for real.
- [ ] Impressum: HRB number, registry court, VAT ID, AÜG permit (marked `[…]` in the text).
- [ ] Datenschutz: legal review, retention periods, data processing agreement with the host. Fill in the server location in the "Hosting" paragraph.
- [ ] Have the company confirm the promises on the site (permanent contracts, holiday/Christmas pay, pension) and whether support is offered in Russian too.
- [ ] Own photos (optional): the FAQ photo comes from Unsplash (free license). The hero photo was provided by the client.
