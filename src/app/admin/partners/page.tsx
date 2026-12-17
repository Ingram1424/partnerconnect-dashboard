import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/format";
import { PartnersClient } from "@/components/admin/partners-client";

export const dynamic = "force-dynamic";

export default async function AdminPartnersPage() {
  const partners = await prisma.partner.findMany({
    include: {
      user: { select: { id: true, username: true, status: true, lastLoginAt: true } },
      parentPartner: { select: { id: true, partnerCode: true, fullName: true } },
      _count: {
        select: {
          subPartners: true,
          referredLocations: true,
          referredProjects: true,
        },
      },
      referredProjects: {
        where: { status: { not: "CANCELLED" } },
        select: { projectValue: true },
      },
      commissions: { select: { amount: true, paidAmount: true } },
    },
    orderBy: [{ level: "asc" }, { partnerCode: "asc" }],
  });

  const rows = partners.map((p) => {
    const totalProjectValue = p.referredProjects.reduce(
      (s, prj) => s + toNumber(prj.projectValue),
      0
    );
    const totalCommission = p.commissions.reduce(
      (s, c) => s + toNumber(c.amount),
      0
    );
    const paidCommission = p.commissions.reduce(
      (s, c) => s + toNumber(c.paidAmount),
      0
    );
    return {
      id: p.id,
      userId: p.userId,
      username: p.user.username,
      partnerCode: p.partnerCode,
      fullName: p.fullName,
      avatarUrl: p.avatarUrl,
      company: p.company,
      position: p.position,
      partnerTier: p.partnerTier,
      level: p.level,
      phone: p.phone,
      email: p.email,
      joinedAt: p.joinedAt.toISOString(),
      parentPartnerId: p.parentPartnerId,
      parentPartner: p.parentPartner,
      notes: p.notes,
      status: p.status,
      subPartnersCount: p._count.subPartners,
      locationsCount: p._count.referredLocations,
      projectsCount: p._count.referredProjects,
      totalProjectValue,
      totalCommission,
      paidCommission,
    };
  });

  const nextCodeNum = partners.length + 1;
  const suggestedCode = `CPE-P${String(nextCodeNum).padStart(3, "0")}`;

  return <PartnersClient initialPartners={rows} suggestedCode={suggestedCode} />;
}
