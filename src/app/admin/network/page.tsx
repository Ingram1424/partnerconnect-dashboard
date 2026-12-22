import { prisma } from "@/lib/prisma";
import { getCompanySettings } from "@/lib/settings";
import { getNextCpeUsername } from "@/lib/credentials";
import { toNumber } from "@/lib/format";
import {
  PartnerNetworkTree,
  type NetworkPartnerNodeData,
} from "@/components/network/partner-network-tree";

export const dynamic = "force-dynamic";

export default async function AdminNetworkPage() {
  const [company, partners, suggestedUsername] = await Promise.all([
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
        commissions: {
          where: {
            status: { not: "CANCELLED" },
            project: { status: { not: "CANCELLED" } },
          },
          select: { amount: true },
        },
      },
      orderBy: [{ level: "asc" }, { partnerCode: "asc" }],
    }),
    getNextCpeUsername(),
  ]);

  let maxCodeNum = 0;
  for (const p of partners) {
    const m = /(\d+)$/.exec(p.partnerCode);
    if (m) {
      const n = Number(m[1]);
      if (Number.isFinite(n) && n > maxCodeNum) maxCodeNum = n;
    }
  }
  const suggestedCode = `PTN-${String(maxCodeNum + 1).padStart(3, "0")}`;

  const nodes: NetworkPartnerNodeData[] = partners.map((p) => ({
    id: p.id,
    partnerCode: p.partnerCode,
    fullName: p.fullName,
    avatarUrl: p.avatarUrl,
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
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          ผังเครือข่ายรวม (Partner Network)
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          คลิกที่พาร์ทเนอร์หลักเพื่อดูลูกทีมติดตัว หรือกดเพิ่มพาร์ทเนอร์ย่อยใต้คนนั้นได้ทันที
        </p>
      </div>

      <PartnerNetworkTree
        partners={nodes}
        companyName={company.companyName}
        showRootCompany={true}
        isAdmin={true}
        showFinancials={true}
        suggestedCode={suggestedCode}
        suggestedUsername={suggestedUsername}
      />
    </div>
  );
}
