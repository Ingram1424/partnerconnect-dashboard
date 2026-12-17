import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/format";
import { CommissionsClient } from "@/components/admin/commissions-client";

export const dynamic = "force-dynamic";

export default async function AdminCommissionsPage() {
  const [commissions, projects, partners] = await Promise.all([
    prisma.projectCommission.findMany({
      include: {
        partner: { select: { id: true, partnerCode: true, fullName: true } },
        project: {
          select: {
            id: true,
            projectCode: true,
            title: true,
            projectValue: true,
            location: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.project.findMany({
      select: {
        id: true,
        projectCode: true,
        title: true,
        projectValue: true,
        location: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.partner.findMany({
      select: { id: true, partnerCode: true, fullName: true },
      orderBy: { partnerCode: "asc" },
    }),
  ]);

  return (
    <CommissionsClient
      initialCommissions={commissions.map((c) => {
        const amount = toNumber(c.amount);
        const paidAmount = toNumber(c.paidAmount);
        return {
          id: c.id,
          projectId: c.projectId,
          projectCode: c.project.projectCode,
          projectTitle: c.project.title,
          projectValue: toNumber(c.project.projectValue),
          locationName: c.project.location.name,
          partnerId: c.partnerId,
          partnerCode: c.partner.partnerCode,
          partnerName: c.partner.fullName,
          commissionType: c.commissionType,
          calcMethod: c.calcMethod,
          ratePercent: c.ratePercent ? toNumber(c.ratePercent) : null,
          amount,
          paidAmount,
          remainingAmount: Math.max(0, Number((amount - paidAmount).toFixed(2))),
          status: c.status,
          notes: c.notes,
        };
      })}
      projects={projects.map((p) => ({
        id: p.id,
        projectCode: p.projectCode,
        title: p.title,
        projectValue: toNumber(p.projectValue),
        locationName: p.location.name,
      }))}
      partners={partners}
    />
  );
}
