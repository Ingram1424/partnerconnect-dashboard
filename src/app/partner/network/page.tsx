import { prisma } from "@/lib/prisma";
import { requirePartnerPage } from "@/lib/auth-guard";
import { getDescendantPartnerIds } from "@/lib/partner-tree";
import { PartnerShell } from "@/components/partner/partner-shell";
import {
  PartnerNetworkTree,
  type NetworkPartnerNodeData,
} from "@/components/network/partner-network-tree";

export const dynamic = "force-dynamic";

export default async function PartnerNetworkPage({
  searchParams,
}: {
  searchParams: Promise<{ previewPartnerId?: string }>;
}) {
  const sp = await searchParams;
  const { partner } = await requirePartnerPage(sp.previewPartnerId);
  const descendantIds = await getDescendantPartnerIds(partner.id);
  const visibleIds = [partner.id, ...descendantIds];

  const networkPartners = await prisma.partner.findMany({
    where: { id: { in: visibleIds } },
    include: {
      _count: {
        select: {
          referredLocations: true,
          referredProjects: true,
          subPartners: true,
        },
      },
    },
    orderBy: [{ level: "asc" }, { partnerCode: "asc" }],
  });

  const nodes: NetworkPartnerNodeData[] = networkPartners.map((p) => ({
    id: p.id,
    partnerCode: p.partnerCode,
    fullName: p.fullName,
    company: p.company,
    position: p.position,
    partnerTier: p.partnerTier,
    level: p.level,
    parentPartnerId: p.id === partner.id ? null : p.parentPartnerId,
    status: p.status,
    locationCount: p._count.referredLocations,
    projectCount: p._count.referredProjects,
    subPartnerCount: p._count.subPartners,
  }));

  return (
    <PartnerShell previewPartnerId={sp.previewPartnerId}>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">เครือข่ายของฉัน</h1>
          <p className="mt-1 text-sm text-slate-500">
            โครงสร้างพาร์ทเนอร์ย่อยภายใต้การดูแลของคุณ ({descendantIds.length} คน) — ข้อมูลทางการเงินของบุคคลอื่นถูกซ่อนเพื่อความปลอดภัย
          </p>
        </div>

        <PartnerNetworkTree
          partners={nodes}
          showRootCompany={false}
          isAdmin={false}
          showFinancials={false}
        />
      </div>
    </PartnerShell>
  );
}
