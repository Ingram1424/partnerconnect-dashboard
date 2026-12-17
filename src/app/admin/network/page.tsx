import Link from "next/link";
import { UserPlus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCompanySettings } from "@/lib/settings";
import { toNumber } from "@/lib/format";
import { Button } from "@/components/ui/button";
import {
  PartnerNetworkTree,
  type NetworkPartnerNodeData,
} from "@/components/network/partner-network-tree";

export const dynamic = "force-dynamic";

export default async function AdminNetworkPage() {
  const [company, partners] = await Promise.all([
    getCompanySettings(),
    prisma.partner.findMany({
      include: {
        _count: {
          select: {
            referredLocations: true,
            referredProjects: true,
            subPartners: true,
          },
        },
        referredProjects: {
          where: { status: { not: "CANCELLED" } },
          select: { projectValue: true },
        },
        commissions: { select: { amount: true } },
      },
      orderBy: [{ level: "asc" }, { partnerCode: "asc" }],
    }),
  ]);

  const nodes: NetworkPartnerNodeData[] = partners.map((p) => ({
    id: p.id,
    partnerCode: p.partnerCode,
    fullName: p.fullName,
    company: p.company,
    position: p.position,
    partnerTier: p.partnerTier,
    level: p.level,
    parentPartnerId: p.parentPartnerId,
    status: p.status,
    locationCount: p._count.referredLocations,
    projectCount: p._count.referredProjects,
    subPartnerCount: p._count.subPartners,
    totalProjectValue: p.referredProjects.reduce(
      (s, prj) => s + toNumber(prj.projectValue),
      0
    ),
    totalCommission: p.commissions.reduce((s, c) => s + toNumber(c.amount), 0),
  }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            เครือข่ายพาร์ทเนอร์ (Interactive Network Tree)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            โครงสร้างความสัมพันธ์พาร์ทเนอร์หลายระดับ คลิกที่การ์ดพาร์ทเนอร์เพื่อดูรายละเอียดหรือ Preview
          </p>
        </div>
        <Link href="/admin/partners">
          <Button>
            <UserPlus className="h-4 w-4" />
            จัดการ/เพิ่มพาร์ทเนอร์ย่อย
          </Button>
        </Link>
      </div>

      <PartnerNetworkTree
        partners={nodes}
        companyName={company.companyName}
        showRootCompany={true}
        isAdmin={true}
        showFinancials={true}
      />
    </div>
  );
}
