import type { Metadata } from "next";
import { LegalPage } from "@/components/site/LegalPage";

export const revalidate = 600;
export const metadata: Metadata = { title: "Datenschutz · VIGAS Personal GmbH" };

export default function Page({ params }: { params: { locale: string } }) {
  return <LegalPage locale={params.locale} titleKey="foot.priv" bodyKey="legal.privacy" />;
}
