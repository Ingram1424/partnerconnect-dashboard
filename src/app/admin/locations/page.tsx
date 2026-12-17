import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/format";
import { LocationsClient } from "@/components/admin/locations-client";

export const dynamic = "force-dynamic";

export default async function AdminLocationsPage() {
  const [locations, partners] = await Promise.all([
    prisma.location.findMany({
      include: {
        referredByPartner: {
          select: { id: true, partnerCode: true, fullName: true },
        },
        areas: { select: { id: true, label: true } },
        projects: {
          where: { status: { not: "CANCELLED" } },
          select: { id: true, projectValue: true },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.partner.findMany({
      select: { id: true, partnerCode: true, fullName: true },
      orderBy: { partnerCode: "asc" },
    }),
  ]);

  const rows = locations.map((l) => ({
    id: l.id,
    name: l.name,
    type: l.type,
    address: l.address,
    province: l.province,
    contactName: l.contactName,
    contactPhone: l.contactPhone,
    notes: l.notes,
    referredByPartnerId: l.referredByPartnerId,
    referredByPartner: l.referredByPartner,
    areasCount: l.areas.length,
    projectsCount: l.projects.length,
    totalProjectValue: l.projects.reduce(
      (s, p) => s + toNumber(p.projectValue),
      0
    ),
  }));

  return <LocationsClient initialLocations={rows} partners={partners} />;
}
