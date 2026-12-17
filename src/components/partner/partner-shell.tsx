import { requirePartnerPage } from "@/lib/auth-guard";
import { getCompanySettings } from "@/lib/settings";
import { DashboardShell, type NavItem } from "@/components/layout/dashboard-shell";

export async function PartnerShell({
  previewPartnerId,
  children,
}: {
  previewPartnerId?: string | null;
  children: React.ReactNode;
}) {
  const [{ user, partner, isPreview }, company] = await Promise.all([
    requirePartnerPage(previewPartnerId),
    getCompanySettings(),
  ]);

  const qs = isPreview ? `?previewPartnerId=${partner.id}` : "";

  const navItems: NavItem[] = [
    { label: "ภาพรวม", href: `/partner${qs}`, icon: "dashboard" },
    { label: "สถานที่ของฉัน", href: `/partner/locations${qs}`, icon: "locations" },
    { label: "โครงการของฉัน", href: `/partner/projects${qs}`, icon: "projects" },
    { label: "เครือข่ายของฉัน", href: `/partner/network${qs}`, icon: "network" },
    { label: "ส่วนแบ่งการตลาด", href: `/partner/commissions${qs}`, icon: "commissions" },
    { label: "ประวัติการรับเงิน", href: `/partner/payments${qs}`, icon: "payments" },
  ];

  return (
    <DashboardShell
      navItems={navItems}
      company={{
        companyName: company.portalName || "PartnerConnect",
        companyShortName: "PC",
        logoUrl: company.portalLogoUrl,
      }}
      user={{
        fullName: isPreview ? partner.fullName : user.fullName,
        username: user.username,
        role: isPreview ? "PARTNER" : user.role,
      }}
      previewBanner={
        isPreview
          ? {
              partnerName: partner.fullName,
              partnerCode: partner.partnerCode,
              backHref: `/admin/partners/${partner.id}`,
            }
          : null
      }
    >
      {children}
    </DashboardShell>
  );
}
