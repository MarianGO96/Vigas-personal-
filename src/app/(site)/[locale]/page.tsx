import { notFound } from "next/navigation";
import { makeT } from "@/lib/content";
import { getContent } from "@/lib/content-server";
import { isLocale } from "@/lib/i18n";
import { sanitizeInline } from "@/lib/sanitize";
import { About, Advantages, Audience, ContactSide, Faq, Features, Hero, Process, Services } from "@/components/site/Sections";
import { ContactForm } from "@/components/site/ContactForm";

export const revalidate = 600;

const FORM_KEYS = `tab.cand tab.comp f.first f.last f.email f.phone f.position f.position.ph f.industry f.german f.german0 f.start
f.license f.license0 f.forklift f.msg f.msg.ph f.cv f.extra opt drop.h drop.h2 f.need s1.t s2.t f.need3 f.company f.contact
f.location f.location.ph f.count f.cstart f.cmsg f.cmsg.ph f.jd ind.none ind.log ind.prod ind.tech ind.drive ind.other
submit.cand submit.comp form.privacy err.req err.email err.cv err.type err.size err.total err.consent err.send
s.title s.check s.upload s.mail done.cand done.comp done.d done.files done.none done.again`.split(/\s+/);

export default async function Home({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale;
  const content = await getContent();
  const t = makeT(content, locale);
  const s = content.settings;
  const p = { t, s, locale };

  const tx: Record<string, string> = Object.fromEntries(FORM_KEYS.map((k) => [k, t(k)]));
  tx["drop.t"] = sanitizeInline(t("drop.t"));
  tx["drop.t2"] = sanitizeInline(t("drop.t2"));
  tx["consent"] = sanitizeInline(t("consent"), { linkHref: `/${locale}/datenschutz`, newTab: true });

  return (
    <>
      <Hero {...p} />
      <Features {...p} />
      <Audience {...p} />
      <Advantages {...p} />
      <Services {...p} />
      <Process {...p} />
      <About {...p} />
      <Faq {...p} />
      <section className="sec wrap" id="kontakt" style={{ paddingTop: 0 }}>
        <div className="contact">
          <ContactSide {...p} />
          <ContactForm tx={tx} locale={locale} />
        </div>
      </section>
    </>
  );
}
