import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../../globals.css";
import { sans, serif } from "@/lib/fonts";
import { makeT } from "@/lib/content";
import { getContent } from "@/lib/content-server";
import { isLocale, locales } from "@/lib/i18n";
import { Sprite } from "@/components/site/ui";
import { Footer, TopBar } from "@/components/site/Sections";
import { Nav } from "@/components/site/Nav";

export const revalidate = 600;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0B1F3A" };

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  if (!isLocale(params.locale)) return {};
  const t = makeT(await getContent(), params.locale);
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return {
    metadataBase: new URL(site),
    title: t("meta.title"),
    description: t("meta.description"),
    alternates: {
      canonical: `/${params.locale}`,
      languages: Object.fromEntries(locales.map((l) => [l, `/${l}`])),
    },
    openGraph: { title: t("meta.title"), description: t("meta.description"), type: "website", locale: params.locale },
  };
}

export default async function SiteLayout({ children, params }: { children: React.ReactNode; params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale;
  const content = await getContent();
  const t = makeT(content, locale);
  const s = content.settings;
  const links = [
    { id: "top", label: t("nav.home") },
    { id: "unternehmen", label: t("nav.comp") },
    { id: "bewerber", label: t("nav.cand") },
    { id: "leistungen", label: t("nav.svc") },
    { id: "ueber-uns", label: t("nav.about") },
    { id: "kontakt", label: t("nav.contact") },
  ];
  return (
    <html lang={locale} className={`${serif.variable} ${sans.variable}`}>
      <body>
        <Sprite />
        <TopBar s={s} locale={locale} />
        <Nav locale={locale} links={links} onHome={true} />
        <main>{children}</main>
        <Footer t={t} s={s} locale={locale} />
      </body>
    </html>
  );
}
