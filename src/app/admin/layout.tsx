import { requireAdminPage } from "@/lib/auth-guard";
import { getCompanySettings } from "@/lib/settings";
import { DashboardShell, type NavItem } from "@/components/layout/dashboard-shell";

export const dynamic = "force-dynamic";

const ADMIN_NAV: NavItem[] = [
  { label: "รายชื่อพาร์ทเนอร์", href: "/admin", icon: "partners" },
  { label: "ผังเครือข่ายรวม", href: "/admin/network", icon: "network" },
  { label: "การจ่ายเงิน & รายงาน", href: "/admin/payments", icon: "payments" },
  { label: "ตั้งค่าระบบ", href: "/admin/settings", icon: "settings" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, company] = await Promise.all([
    requireAdminPage(),
    getCompanySettings(),
  ]);

  return (
    <DashboardShell
      navItems={ADMIN_NAV}
      company={{
        companyName: company.companyName,
        companyShortName: company.companyShortName,
        logoUrl: company.logoUrl,
      }}
      user={{
        fullName: user.fullName,
        username: user.username,
        role: "ADMIN",
      }}
    >
      {children}
    </DashboardShell>
  );
}
