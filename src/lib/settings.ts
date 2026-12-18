import { prisma } from "./prisma";

const DEFAULT_SETTINGS = {
  id: 1,
  companyName: "Chang Pround Engineering",
  companyShortName: "CPE",
  logoUrl: "/cpe-logo.png" as string | null,
  portalName: "PartnerConnect",
  portalLogoUrl: null as string | null,
  primaryColor: "#0F294A",
  accentColor: "#2563EB",
  contactPhone: "02-000-0000" as string | null,
  contactEmail: "contact@changpround.com" as string | null,
  address: "กรุงเทพมหานคร ประเทศไทย" as string | null,
  updatedAt: new Date(),
};

let cachedSettings: typeof DEFAULT_SETTINGS | null = null;
let cacheExpiresAt = 0;

export function invalidateCompanySettingsCache() {
  cachedSettings = null;
  cacheExpiresAt = 0;
}

export async function getCompanySettings() {
  const now = Date.now();
  if (cachedSettings && now < cacheExpiresAt) {
    return cachedSettings;
  }

  try {
    const existing = await prisma.companySetting.findUnique({
      where: { id: 1 },
    });
    if (existing) {
      cachedSettings = existing;
      cacheExpiresAt = now + 60_000; // Cache for 60s in memory
      return existing;
    }
  } catch {
    // Fallback when DB is not yet migrated during build
  }

  return DEFAULT_SETTINGS;
}
