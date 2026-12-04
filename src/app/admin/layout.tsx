import type { Metadata, Viewport } from "next";
import "./admin.css";
import { sans, serif } from "@/lib/fonts";
import { Sprite } from "@/components/site/ui";

export const metadata: Metadata = {
  title: "VIGAS · Panou de editare",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0B1F3A" };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro" className={`${serif.variable} ${sans.variable}`}>
      <body>
        <Sprite />
        {children}
      </body>
    </html>
  );
}
