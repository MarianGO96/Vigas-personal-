import type { Metadata } from "next";
import { LegalPage } from "@/components/site/LegalPage";

export const revalidate = 600;
export const metadata: Metadata = { title: "Impressum · VIGAS Personal GmbH", robots: { index: true, follow: true } };

export default function Page({ params }: { params: { locale: string } }) {
  return <LegalPage locale={params.locale} titleKey="foot.imp" bodyKey="legal.imprint" />;
}
