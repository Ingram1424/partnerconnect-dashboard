import type { Metadata } from "next";
import { getCompanySettings } from "@/lib/settings";
import "./globals.css";

export const metadata: Metadata = {
  title: "PartnerConnect — Business Partner Dashboard",
  description:
    "แพลตฟอร์มบริหารเครือข่ายพาร์ทเนอร์ทางธุรกิจ ติดตามสถานที่ โครงการ มูลค่างาน และส่วนแบ่งการตลาด",
  icons: {
    icon: "/partnerconnect-icon.svg",
    apple: "/partnerconnect-icon.svg",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getCompanySettings();

  return (
    <html lang="th">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        style={
          {
            "--brand-primary": settings.primaryColor || "#0F294A",
            "--brand-accent": settings.accentColor || "#2563EB",
          } as React.CSSProperties
        }
        className="min-h-screen antialiased"
      >
        {children}
      </body>
    </html>
  );
}
