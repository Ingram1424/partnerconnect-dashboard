import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/format";
import { ReportsClient } from "@/components/admin/reports-client";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const [partners, projects, commissions, payments] = await Promise.all([
    prisma.partner.findMany({
      include: {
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
        _count: { select: { referredLocations: true, subPartners: true } },
      },
      orderBy: [{ level: "asc" }, { partnerCode: "asc" }],
    }),
    prisma.project.findMany({
      where: { status: { not: "CANCELLED" } },
      select: { projectValue: true },
    }),
    prisma.projectCommission.findMany({
      where: {
        status: { not: "CANCELLED" },
        project: { status: { not: "CANCELLED" } },
      },
      select: { amount: true, paidAmount: true, commissionType: true },
    }),
    prisma.payment.count(),
  ]);

  const totalProjectValue = projects.reduce(
    (s, p) => s + toNumber(p.projectValue),
    0
  );
  const totalCommission = commissions.reduce(
    (s, c) => s + toNumber(c.amount),
    0
  );
  const totalPaid = commissions.reduce((s, c) => s + toNumber(c.paidAmount), 0);
  const directComm = commissions
    .filter((c) => c.commissionType === "DIRECT")
    .reduce((s, c) => s + toNumber(c.amount), 0);
  const networkComm = commissions
    .filter((c) => c.commissionType === "NETWORK")
    .reduce((s, c) => s + toNumber(c.amount), 0);

  return (
    <ReportsClient
      summary={{
        partnersCount: partners.length,
        projectsCount: projects.length,
        paymentsCount: payments,
        totalProjectValue,
        totalCommission,
        totalPaid,
        totalPending: Math.max(0, totalCommission - totalPaid),
        directComm,
        networkComm,
      }}
      partnerRows={partners.map((p) => {
        const val = p.referredProjects.reduce(
          (s, x) => s + toNumber(x.projectValue),
          0
        );
        const comm = p.commissions.reduce((s, x) => s + toNumber(x.amount), 0);
        const paid = p.commissions.reduce(
          (s, x) => s + toNumber(x.paidAmount),
          0
        );
        return {
          id: p.id,
          partnerCode: p.partnerCode,
          fullName: p.fullName,
          company: p.company,
          level: p.level,
          locations: p._count.referredLocations,
          subPartners: p._count.subPartners,
          projectValue: val,
          commission: comm,
          paid,
          pending: Math.max(0, comm - paid),
        };
      })}
    />
  );
}
