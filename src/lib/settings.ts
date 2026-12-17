import { prisma } from "./prisma";

export async function getCompanySettings() {
  try {
    const existing = await prisma.companySetting.findUnique({
      where: { id: 1 },
    });
    if (existing) return existing;
  } catch {
    // Fallback when DB is not yet migrated during build
  }

  return {
    id: 1,
    companyName: "Chang Pround Engineering",
    companyShortName: "CPE",
    logoUrl: "/cpe-logo.png" as string | null,
    portalName: "PartnerConnect",
    portalLogoUrl: null as string | null,
    primaryColor: "#0F294A",
    accentColor: "#2563EB",
    contactPhone: "02-000-0000",
    contactEmail: "contact@changpround.com",
    address: "กรุงเทพมหานคร ประเทศไทย",
    updatedAt: new Date(),
  };
}
