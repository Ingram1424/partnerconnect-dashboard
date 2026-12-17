import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/format";
import { ProjectsClient } from "@/components/admin/projects-client";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  const [projects, locations, partners] = await Promise.all([
    prisma.project.findMany({
      include: {
        location: { select: { id: true, name: true } },
        locationArea: { select: { id: true, label: true } },
        referredByPartner: {
          select: { id: true, partnerCode: true, fullName: true },
        },
        commissions: {
          include: {
            partner: { select: { id: true, partnerCode: true, fullName: true } },
          },
        },
        attachments: {
          select: { id: true, fileName: true, fileSize: true },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.location.findMany({
      include: { areas: { select: { id: true, label: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.partner.findMany({
      select: { id: true, partnerCode: true, fullName: true },
      orderBy: { partnerCode: "asc" },
    }),
  ]);

  const rows = projects.map((p) => ({
    id: p.id,
    projectCode: p.projectCode,
    title: p.title,
    description: p.description,
    locationId: p.locationId,
    locationName: p.location.name,
    locationAreaId: p.locationAreaId,
    locationAreaLabel: p.locationArea?.label ?? null,
    referredByPartnerId: p.referredByPartnerId,
    referredByPartner: p.referredByPartner,
    projectValue: toNumber(p.projectValue),
    startDate: p.startDate ? p.startDate.toISOString() : null,
    endDate: p.endDate ? p.endDate.toISOString() : null,
    status: p.status,
    notes: p.notes,
    commissions: p.commissions.map((c) => ({
      id: c.id,
      partnerName: `${c.partner.partnerCode} ${c.partner.fullName}`,
      amount: toNumber(c.amount),
      paidAmount: toNumber(c.paidAmount),
      status: c.status,
    })),
    attachments: p.attachments,
  }));

  return (
    <ProjectsClient
      initialProjects={rows}
      locations={locations.map((l) => ({
        id: l.id,
        name: l.name,
        referredByPartnerId: l.referredByPartnerId,
        areas: l.areas,
      }))}
      partners={partners}
    />
  );
}
