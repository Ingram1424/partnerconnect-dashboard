import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/format";
import { getNextCpeUsername } from "@/lib/credentials";
import { decryptSecret } from "@/lib/crypto-field";
import { PartnerCardsHome } from "@/components/admin/partner-cards-home";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [partners, suggestedUsername] = await Promise.all([
    prisma.partner.findMany({
      include: {
        user: {
          select: {
            id: true,
            username: true,
            status: true,
            initialPasswordEnc: true,
          },
        },
        parentPartner: { select: { id: true, partnerCode: true, fullName: true } },
        subPartners: {
          select: { id: true, partnerCode: true, fullName: true, level: true },
          orderBy: { partnerCode: "asc" },
        },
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
          select: { amount: true, paidAmount: true },
        },
      },
      orderBy: [{ level: "asc" }, { partnerCode: "asc" }],
    }),
    getNextCpeUsername(),
  ]);

  const cards = partners.map((p) => {
    const totalProjectValue = p.referredProjects.reduce(
      (s, prj) => s + toNumber(prj.projectValue),
      0
    );
    const totalCommission = p.commissions.reduce(
      (s, c) => s + toNumber(c.amount),
      0
    );
    return {
      id: p.id,
      userId: p.userId,
      username: p.user.username,
      initialPassword: decryptSecret(p.user.initialPasswordEnc),
      partnerCode: p.partnerCode,
      fullName: p.fullName,
      avatarUrl: p.avatarUrl,
      company: p.company,
      position: p.position,
      partnerTier: p.partnerTier,
      level: p.level,
      phone: p.phone,
      email: p.email,
      parentPartnerId: p.parentPartnerId,
      parentPartner: p.parentPartner,
      subPartners: p.subPartners,
      status: p.status,
      locationsCount: p._count.referredLocations,
      projectsCount: p._count.referredProjects,
      subPartnersCount: p._count.subPartners,
      totalProjectValue,
      totalCommission,
    };
  });

  // Compute next unique PTN-XXX code
  let maxCodeNum = 0;
  for (const p of partners) {
    const m = /(\d+)$/.exec(p.partnerCode);
    if (m) {
      const n = Number(m[1]);
      if (Number.isFinite(n) && n > maxCodeNum) maxCodeNum = n;
    }
  }
  const suggestedCode = `PTN-${String(maxCodeNum + 1).padStart(3, "0")}`;

  return (
    <PartnerCardsHome
      partners={cards}
      suggestedCode={suggestedCode}
      suggestedUsername={suggestedUsername}
    />
  );
}
