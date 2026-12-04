import { notFound } from "next/navigation";
import { makeT } from "@/lib/content";
import { getContent } from "@/lib/content-server";
import { isLocale } from "@/lib/i18n";
import { Markdown } from "@/lib/markdown";
import { Icon } from "./ui";

export async function LegalPage({ locale, titleKey, bodyKey }: { locale: string; titleKey: string; bodyKey: string }) {
  if (!isLocale(locale)) notFound();
  const t = makeT(await getContent(), locale);
  const note = t("legal.note");
  return (
    <section className="sec wrap legal">
      <a className="legal-back" href={`/${locale}`}>
        <Icon name="i-arrow" />
        <span>{t("legal.back")}</span>
      </a>
      <h1>{t(titleKey)}</h1>
      {locale !== "de" && note && <p className="md-note">{note}</p>}
      <div className="legal-body">
        <Markdown source={t(bodyKey)} />
      </div>
    </section>
  );
}
