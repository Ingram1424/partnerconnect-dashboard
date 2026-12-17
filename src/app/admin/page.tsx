import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/format";
import { getNextCpeUsername } from "@/lib/credentials";
import { decryptSecret } from "@/lib/crypto-field";
import { PartnerCardsHome } from "@/components/admin/partner-cards-home";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const partners = await prisma.partner.findMany({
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
      commissions: { select: { amount: true, paidAmount: true } },
    },
    orderBy: [{ level: "asc" }, { partnerCode: "asc" }],
  });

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
      status: p.status,
      locationsCount: p._count.referredLocations,
      projectsCount: p._count.referredProjects,
      subPartnersCount: p._count.subPartners,
      totalProjectValue,
      totalCommission,
    };
  });

  const suggestedCode = `PTN-${String(partners.length + 1).padStart(3, "0")}`;
  const suggestedUsername = await getNextCpeUsername();

  return (
    <PartnerCardsHome
      partners={cards}
      suggestedCode={suggestedCode}
      suggestedUsername={suggestedUsername}
    />
  );
}
