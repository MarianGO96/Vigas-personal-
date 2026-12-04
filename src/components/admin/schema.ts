import type { Settings } from "@/lib/content";

export type UiLang = "ro" | "de";
export type L = [ro: string, de: string];
export type FieldType = "text" | "textarea" | "html" | "list" | "faq" | "md";
export type FieldDef = { key: string; label: L; type?: FieldType; hint?: L };
export type SettingDef = { key: keyof Settings; label: L; hint?: L };
export type ImageDef = { key: "heroImage" | "faqImage"; label: L; hint: L };

export type SectionDef = {
  id: string;
  icon: string;
  title: L;
  intro: L;
  anchor?: string;
  fields?: FieldDef[];
  settings?: SettingDef[];
  images?: ImageDef[];
  account?: boolean;
};

const f = (key: string, ro: string, de: string, type: FieldType = "text", hint?: L): FieldDef => ({ key, label: [ro, de], type, hint });
const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

export const SECTIONS: SectionDef[] = [
  {
    id: "hero",
    icon: "i-users",
    title: ["Partea de sus (Hero)", "Startbereich (Hero)"],
    intro: ["Primul ecran al site-ului: titlul, textul scurt și cele două butoane.", "Der erste Bildschirm: Überschrift, kurzer Text und die zwei Buttons."],
    anchor: "top",
    fields: [
      f("hero.eyebrow", "Supratitlu (auriu, mic)", "Überzeile (golden, klein)"),
      f("hero.l1", "Titlu – rândul 1", "Überschrift – Zeile 1"),
      f("hero.l2", "Titlu – rândul 2", "Überschrift – Zeile 2", "text", ["Cuvântul între *steluțe* apare auriu. Fără steluțe, ultimul cuvânt e auriu.", "Das Wort zwischen *Sternchen* wird golden. Ohne Sternchen ist das letzte Wort golden."]),
      f("hero.lead", "Text sub titlu", "Text unter der Überschrift", "textarea"),
      f("hero.ctaComp", "Buton companii (auriu)", "Button Unternehmen (golden)"),
      f("aca.cta", "Buton candidați", "Button Bewerber"),
      f("hero.alt", "Descrierea pozei (pentru nevăzători și Google)", "Bildbeschreibung (Barrierefreiheit und Google)"),
    ],
  },
  {
    id: "feats",
    icon: "i-shieldc",
    title: ["Bandă cu 4 avantaje", "Leiste mit 4 Vorteilen"],
    intro: ["Banda albă de sub poza mare.", "Die weiße Leiste unter dem großen Bild."],
    anchor: "top",
    fields: range(4).flatMap((i) => [f(`f${i}.t`, `Avantajul ${i} – titlu`, `Vorteil ${i} – Titel`), f(`f${i}.d`, `Avantajul ${i} – text`, `Vorteil ${i} – Text`)]),
  },
  {
    id: "audience",
    icon: "i-bldg",
    title: ["Companii și candidați", "Unternehmen und Bewerber"],
    intro: ["Cele două carduri mari: unul pentru firme, unul pentru candidați.", "Die zwei großen Karten für Unternehmen und Bewerber."],
    anchor: "unternehmen",
    fields: [
      f("aco.t", "Card companii – titlu", "Karte Unternehmen – Titel"),
      f("aco.d", "Card companii – text", "Karte Unternehmen – Text", "textarea"),
      ...range(3).map((i) => f(`aco.l${i}`, `Card companii – punctul ${i}`, `Karte Unternehmen – Punkt ${i}`)),
      f("aca.t", "Card candidați – titlu", "Karte Bewerber – Titel"),
      f("aca.d", "Card candidați – text", "Karte Bewerber – Text", "textarea"),
      ...range(3).map((i) => f(`aca.l${i}`, `Card candidați – punctul ${i}`, `Karte Bewerber – Punkt ${i}`)),
    ],
  },
  {
    id: "advantages",
    icon: "i-check",
    title: ["Ce oferim / Ce te așteaptă", "Das bieten wir / Das erwartet Sie"],
    intro: ["Cele două liste de avantaje. Păstrați același număr de puncte în ambele, ca să arate egal.", "Die zwei Vorteilslisten. Am besten gleich viele Punkte, damit beide Karten gleich hoch sind."],
    anchor: "vorteile",
    fields: [
      f("vt.eyebrow", "Supratitlu", "Überzeile"),
      f("vt.title", "Titlu", "Überschrift"),
      f("vt.lead", "Text sub titlu", "Text unter der Überschrift", "textarea"),
      f("vt.co.t", "Companii – titlul listei", "Unternehmen – Titel der Liste"),
      f("vt.co.list", "Companii – puncte", "Unternehmen – Punkte", "list"),
      f("vt.ca.t", "Candidați – titlul listei", "Bewerber – Titel der Liste"),
      f("vt.ca.list", "Candidați – puncte", "Bewerber – Punkte", "list"),
    ],
  },
  {
    id: "services",
    icon: "i-swap",
    title: ["Servicii", "Leistungen"],
    intro: ["Leasing de personal și recrutare directă.", "Arbeitnehmerüberlassung und Personalvermittlung."],
    anchor: "leistungen",
    fields: [
      f("svc.eyebrow", "Supratitlu", "Überzeile"),
      f("svc.title", "Titlu", "Überschrift"),
      ...(["s1", "s2"] as const).flatMap((k, n) => {
        const [ro, de] = n === 0 ? ["Leasing", "Zeitarbeit"] : ["Recrutare", "Vermittlung"];
        return [
          f(`${k}.t`, `${ro} – nume`, `${de} – Name`),
          f(`${k}.sub`, `${ro} – subtitlu`, `${de} – Untertitel`),
          f(`${k}.d`, `${ro} – descriere`, `${de} – Beschreibung`, "textarea"),
          ...range(4).map((i) => f(`${k}.l${i}`, `${ro} – punctul ${i}`, `${de} – Punkt ${i}`)),
          f(`${k}.emp`, `${ro} – cine e angajatorul`, `${de} – wer ist Arbeitgeber`),
        ];
      }),
    ],
  },
  {
    id: "process",
    icon: "i-arrow",
    title: ["Cum lucrăm (4 pași)", "Ablauf (4 Schritte)"],
    intro: ["Pașii de la prima cerere până la începerea lucrului.", "Die Schritte von der Anfrage bis zum Einsatz."],
    anchor: "ablauf",
    fields: [
      f("proc.eyebrow", "Supratitlu", "Überzeile"),
      f("proc.title", "Titlu", "Überschrift"),
      ...range(4).flatMap((i) => [
        f(`p${i}.m`, `Pasul ${i} – când (ex. Ziua 1)`, `Schritt ${i} – wann (z. B. Tag 1)`),
        f(`p${i}.t`, `Pasul ${i} – titlu`, `Schritt ${i} – Titel`),
        f(`p${i}.d`, `Pasul ${i} – text`, `Schritt ${i} – Text`, "textarea"),
      ]),
    ],
  },
  {
    id: "about",
    icon: "i-badge",
    title: ["Despre noi", "Über uns"],
    intro: ["Prezentarea firmei și cardul cu administratorul.", "Firmenvorstellung und Karte mit dem Geschäftsführer."],
    anchor: "ueber-uns",
    fields: [
      f("ab.eyebrow", "Supratitlu", "Überzeile"),
      f("ab.title", "Titlu", "Überschrift"),
      f("ab.p1", "Paragraful 1", "Absatz 1", "textarea"),
      f("ab.p2", "Paragraful 2", "Absatz 2", "textarea"),
      ...range(4).map((i) => f(`v${i}`, `Valoarea ${i}`, `Wert ${i}`)),
      f("gf.role", "Funcția administratorului", "Funktion des Geschäftsführers"),
      f("gf.co", "Etichetă „Firma”", "Bezeichnung „Firma“"),
      f("gf.seat", "Etichetă „Sediu”", "Bezeichnung „Sitz“"),
      f("gf.field", "Etichetă „Activitate”", "Bezeichnung „Tätigkeit“"),
      f("gf.fieldv", "Activitatea firmei", "Tätigkeit der Firma"),
      f("gf.phone", "Etichetă „Telefon”", "Bezeichnung „Telefon“"),
    ],
  },
  {
    id: "faq",
    icon: "i-search",
    title: ["Întrebări frecvente", "Häufige Fragen"],
    intro: ["Întrebările și răspunsurile. Prima întrebare apare deschisă.", "Fragen und Antworten. Die erste Frage ist aufgeklappt."],
    anchor: "faq",
    fields: [
      f("faq.title", "Titlu", "Überschrift"),
      f("faq.lead", "Text sub titlu", "Text unter der Überschrift"),
      f("faq.items", "Întrebări și răspunsuri", "Fragen und Antworten", "faq"),
      f("faq.alt", "Descrierea pozei", "Bildbeschreibung"),
    ],
  },
  {
    id: "contact",
    icon: "i-phone",
    title: ["Contact", "Kontakt"],
    intro: ["Textul din stânga formularului și etichetele datelor de contact.", "Text links neben dem Formular und Bezeichnungen der Kontaktdaten."],
    anchor: "kontakt",
    fields: [
      f("ct.eyebrow", "Supratitlu", "Überzeile"),
      f("ct.title", "Titlu", "Überschrift"),
      f("ct.lead", "Text", "Text", "textarea"),
      f("side.phone", "Etichetă telefon", "Bezeichnung Telefon"),
      f("side.mail", "Etichetă e-mail", "Bezeichnung E-Mail"),
      f("side.addr", "Etichetă adresă", "Bezeichnung Adresse"),
      f("side.hours", "Etichetă program", "Bezeichnung Bürozeiten"),
      f("side.hoursv", "Programul de lucru", "Bürozeiten"),
      f("copy", "Buton „Copiază”", "Button „Kopieren“"),
      f("copied", "Mesaj „Copiat”", "Meldung „Kopiert“"),
    ],
  },
  {
    id: "form",
    icon: "i-file",
    title: ["Formular – câmpuri", "Formular – Felder"],
    intro: ["Etichetele și textele de ajutor din cele două formulare.", "Bezeichnungen und Hilfetexte der beiden Formulare."],
    anchor: "kontakt",
    fields: [
      f("tab.cand", "Fila candidați", "Reiter Bewerber"),
      f("tab.comp", "Fila companii", "Reiter Unternehmen"),
      f("f.first", "Prenume", "Vorname"),
      f("f.last", "Nume", "Nachname"),
      f("f.email", "E-mail", "E-Mail"),
      f("f.phone", "Telefon", "Telefon"),
      f("f.position", "Activitatea dorită", "Gewünschte Tätigkeit"),
      f("f.position.ph", "Activitatea dorită – exemplu", "Gewünschte Tätigkeit – Beispiel"),
      f("f.industry", "Domeniu", "Bereich"),
      ...["none", "log", "prod", "tech", "drive", "other"].map((k, i) =>
        f(`ind.${k}`, i === 0 ? "Domeniu – „Alege”" : `Domeniu – opțiunea ${i}`, i === 0 ? "Bereich – „Bitte wählen“" : `Bereich – Option ${i}`),
      ),
      f("f.german", "Nivel de germană", "Deutschkenntnisse"),
      f("f.german0", "Germană – „deloc”", "Deutsch – „keine“"),
      f("f.start", "Disponibil din", "Verfügbar ab"),
      f("f.license", "Permis de conducere", "Führerschein"),
      f("f.license0", "Permis – „nu am”", "Führerschein – „keiner“"),
      f("f.forklift", "Permis stivuitor", "Staplerschein"),
      f("f.msg", "Mesaj", "Nachricht"),
      f("f.msg.ph", "Mesaj – exemplu", "Nachricht – Beispiel", "textarea"),
      f("f.cv", "CV", "Lebenslauf"),
      f("f.extra", "Diplome și certificate", "Zeugnisse und Zertifikate"),
      f("opt", "Eticheta „opțional”", "Bezeichnung „optional“"),
      f("drop.t", "Zonă fișier – text", "Dateifeld – Text", "html", ["Cuvântul între <u> și </u> apare subliniat.", "Das Wort zwischen <u> und </u> wird unterstrichen."]),
      f("drop.t2", "Zonă fișiere multiple – text", "Feld mehrere Dateien – Text", "html", ["Cuvântul între <u> și </u> apare subliniat.", "Das Wort zwischen <u> und </u> wird unterstrichen."]),
      f("drop.h", "Zonă fișier – formate", "Dateifeld – Formate"),
      f("drop.h2", "Zonă fișiere multiple – formate", "Feld mehrere Dateien – Formate"),
      f("f.need", "Companii – serviciul dorit", "Unternehmen – gewünschte Leistung"),
      f("f.need3", "Opțiunea „Consultanță”", "Option „Beratung“"),
      f("f.company", "Companie", "Firma"),
      f("f.contact", "Persoană de contact", "Ansprechpartner"),
      f("f.location", "Locul de muncă", "Einsatzort"),
      f("f.location.ph", "Locul de muncă – exemplu", "Einsatzort – Beispiel"),
      f("f.count", "Număr de angajați", "Anzahl Mitarbeiter"),
      f("f.cstart", "Necesar din", "Benötigt ab"),
      f("f.cmsg", "Necesarul companiei", "Bedarf des Unternehmens"),
      f("f.cmsg.ph", "Necesarul – exemplu", "Bedarf – Beispiel", "textarea"),
      f("f.jd", "Descrierea postului", "Stellenbeschreibung"),
      f("consent", "Acordul GDPR", "DSGVO-Einwilligung", "html", ["Textul între <a href=\"#\"> și </a> devine link spre pagina de confidențialitate.", "Der Text zwischen <a href=\"#\"> und </a> wird zum Link auf die Datenschutzseite."]),
      f("submit.cand", "Buton trimitere – candidați", "Senden-Button – Bewerber"),
      f("submit.comp", "Buton trimitere – companii", "Senden-Button – Unternehmen"),
      f("form.privacy", "Notă sub buton", "Hinweis unter dem Button", "textarea"),
    ],
  },
  {
    id: "messages",
    icon: "i-mail",
    title: ["Formular – mesaje", "Formular – Meldungen"],
    intro: ["Erorile, pașii de trimitere și confirmarea.", "Fehlermeldungen, Sendeschritte und Bestätigung."],
    anchor: "kontakt",
    fields: [
      f("err.req", "Eroare: câmp gol", "Fehler: Feld leer"),
      f("err.email", "Eroare: e-mail greșit", "Fehler: E-Mail ungültig"),
      f("err.cv", "Eroare: lipsește CV-ul", "Fehler: Lebenslauf fehlt"),
      f("err.type", "Eroare: format nesuportat", "Fehler: Format nicht erlaubt"),
      f("err.size", "Eroare: fișier prea mare", "Fehler: Datei zu groß"),
      f("err.total", "Eroare: atașamente prea mari", "Fehler: Anhänge zu groß"),
      f("err.consent", "Eroare: fără acord GDPR", "Fehler: keine Einwilligung"),
      f("err.send", "Eroare: trimiterea a eșuat", "Fehler: Senden fehlgeschlagen", "textarea"),
      f("s.title", "Trimitere – titlu", "Senden – Titel"),
      f("s.check", "Trimitere – pasul 1", "Senden – Schritt 1"),
      f("s.upload", "Trimitere – pasul 2", "Senden – Schritt 2"),
      f("s.mail", "Trimitere – pasul 3", "Senden – Schritt 3"),
      f("done.cand", "Confirmare candidat", "Bestätigung Bewerber", "text", ["{name} se înlocuiește cu prenumele.", "{name} wird durch den Vornamen ersetzt."]),
      f("done.comp", "Confirmare companie", "Bestätigung Unternehmen"),
      f("done.d", "Confirmare – text", "Bestätigung – Text", "textarea"),
      f("done.files", "Eticheta „Atașamente”", "Bezeichnung „Anhänge“"),
      f("done.none", "Fără atașamente", "Keine Anhänge"),
      f("done.again", "Buton „Mesaj nou”", "Button „Neue Nachricht“"),
    ],
  },
  {
    id: "nav",
    icon: "i-menu",
    title: ["Meniu, subsol și SEO", "Menü, Fußzeile und SEO"],
    intro: ["Meniul de sus, subsolul și textele pentru Google.", "Hauptmenü, Fußzeile und Texte für Google."],
    anchor: "footer",
    fields: [
      f("meta.title", "Titlu în Google (max. ~60 caractere)", "Titel in Google (max. ~60 Zeichen)"),
      f("meta.description", "Descriere în Google (max. ~155 caractere)", "Beschreibung in Google (max. ~155 Zeichen)", "textarea"),
      ...(["home", "comp", "cand", "svc", "about", "contact"] as const).map((k, i) =>
        f(`nav.${k}`, `Meniu – link ${i + 1}`, `Menü – Link ${i + 1}`),
      ),
      f("foot.tag", "Subsol – descriere", "Fußzeile – Beschreibung", "textarea"),
      f("foot.quick", "Subsol – titlul linkurilor", "Fußzeile – Titel Links"),
      f("foot.co", "Subsol – titlul „Companie”", "Fußzeile – Titel „Unternehmen“"),
      f("foot.country", "Țara", "Land"),
      f("foot.reg", "Registrul comerțului", "Handelsregister"),
      f("foot.rights", "Drepturi rezervate", "Rechte vorbehalten"),
      f("foot.imp", "Link Impressum", "Link Impressum"),
      f("foot.priv", "Link confidențialitate", "Link Datenschutz"),
    ],
  },
  {
    id: "legal",
    icon: "i-shieldc",
    title: ["Pagini legale", "Rechtliche Seiten"],
    intro: ["Impressum și protecția datelor. În Germania sunt obligatorii; versiunea germană e cea valabilă.", "Impressum und Datenschutz. In Deutschland Pflicht; maßgeblich ist die deutsche Fassung."],
    fields: [
      f("legal.imprint", "Impressum", "Impressum", "md"),
      f("legal.privacy", "Protecția datelor", "Datenschutzerklärung", "md"),
      f("legal.back", "Link „Înapoi”", "Link „Zurück“"),
      f("legal.note", "Notă în alte limbi", "Hinweis in anderen Sprachen"),
    ],
  },
  {
    id: "company",
    icon: "i-bldg",
    title: ["Date firmă", "Firmendaten"],
    intro: ["Telefon, e-mail și adresă. Apar pe tot site-ul, în toate limbile.", "Telefon, E-Mail und Adresse. Erscheinen überall auf der Website, in allen Sprachen."],
    settings: [
      { key: "companyName", label: ["Numele firmei", "Firmenname"] },
      { key: "managingDirector", label: ["Administrator", "Geschäftsführer"] },
      { key: "phoneDisplay", label: ["Telefon (cum se afișează)", "Telefon (Anzeige)"], hint: ["Ex.: +49 176 6240 9411", "z. B. +49 176 6240 9411"] },
      { key: "phoneHref", label: ["Telefon (pentru apel, fără spații)", "Telefon (zum Anrufen, ohne Leerzeichen)"], hint: ["Ex.: +4917662409411", "z. B. +4917662409411"] },
      { key: "email", label: ["E-mail", "E-Mail"] },
      { key: "street", label: ["Stradă și număr", "Straße und Hausnummer"] },
      { key: "city", label: ["Cod poștal și oraș", "PLZ und Ort"] },
    ],
  },
  {
    id: "images",
    icon: "i-up",
    title: ["Imagini", "Bilder"],
    intro: ["Pozele site-ului. JPG, PNG sau WebP, maxim 5 MB.", "Die Bilder der Website. JPG, PNG oder WebP, max. 5 MB."],
    images: [
      { key: "heroImage", label: ["Poza mare de sus", "Großes Bild oben"], hint: ["Orizontală, ideal 1920×1080. Oamenii să fie în dreapta: stânga e acoperită de text.", "Querformat, ideal 1920×1080. Personen rechts im Bild – links liegt der Text."] },
      { key: "faqImage", label: ["Poza de la întrebări frecvente", "Bild bei den häufigen Fragen"], hint: ["Orizontală 3:2, ideal 1200×800.", "Querformat 3:2, ideal 1200×800."] },
    ],
  },
  {
    id: "account",
    icon: "i-user",
    title: ["Cont și administratori", "Konto und Administratoren"],
    intro: ["Schimbă-ți parola și gestionează cine are acces la panou.", "Passwort ändern und festlegen, wer Zugriff hat."],
    account: true,
  },
];
