import { getCompanySettings } from "@/lib/settings";
import { SettingsClient } from "@/components/admin/settings-client";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const settings = await getCompanySettings();
  return (
    <SettingsClient
      initialSettings={{
        companyName: settings.companyName,
        companyShortName: settings.companyShortName,
        logoUrl: settings.logoUrl || "",
        portalName: settings.portalName || "PartnerConnect",
        portalLogoUrl: settings.portalLogoUrl || "",
        primaryColor: settings.primaryColor,
        accentColor: settings.accentColor,
        contactPhone: settings.contactPhone || "",
        contactEmail: settings.contactEmail || "",
        address: settings.address || "",
      }}
    />
  );
}
