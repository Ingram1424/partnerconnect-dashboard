import { prisma } from "@/lib/prisma";
import { requirePartnerPage } from "@/lib/auth-guard";
import { getCompanySettings } from "@/lib/settings";
import {
  getAuthorizedPartnerScope,
  getDescendantPartnerIds,
} from "@/lib/partner-tree";
import { toNumber } from "@/lib/format";
import { getNextCpeUsername } from "@/lib/credentials";
import { PartnerSimpleShell } from "@/components/partner/partner-simple-shell";
import {
  PartnerTreePortal,
  type PortalLocationItem,
} from "@/components/partner/partner-tree-portal";
import type { NetworkPartnerNodeData } from "@/components/network/partner-network-tree";

export const dynamic = "force-dynamic";

export default async function PartnerOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ previewPartnerId?: string }>;
}) {
  const sp = await searchParams;
  const [{ user, partner, isPreview }, company] = await Promise.all([
    requirePartnerPage(sp.previewPartnerId),
    getCompanySettings(),
  ]);

  const [scope, descendantIds, allPartnersCount, partnerUser] =
    await Promise.all([
      getAuthorizedPartnerScope(partner.id),
      getDescendantPartnerIds(partner.id),
      prisma.partner.count(),
      prisma.user.findUnique({
        where: { id: partner.userId },
        select: { id: true, username: true },
      }),
    ]);

  const [locations, ownCommissions, networkPartners] = await Promise.all([
    prisma.location.findMany({
      where: { referredByPartnerId: { in: scope.locationPartnerIds } },
      include: {
        areas: { orderBy: { createdAt: "asc" } },
        projects: {
          include: {
            locationArea: { select: { id: true, label: true } },
            commissions: {
              where: { partnerId: partner.id },
              select: {
                id: true,
                amount: true,
                calcMethod: true,
                ratePercent: true,
              },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.projectCommission.findMany({
      where: { partnerId: partner.id },
      select: { amount: true, paidAmount: true },
    }),
    prisma.partner.findMany({
      where: { id: { in: [partner.id, ...descendantIds] } },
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

  const portalLocations: PortalLocationItem[] = locations.map((loc) => {
    const projects = loc.projects.map((p) => {
      const primaryComm = p.commissions[0] ?? null;
      return {
        id: p.id,
        projectCode: p.projectCode,
        title: p.title,
        areaId: p.locationArea?.id ?? null,
        areaLabel: p.locationArea?.label ?? null,
        projectValue: toNumber(p.projectValue),
        myCommission: p.commissions.reduce((s, c) => s + toNumber(c.amount), 0),
        myCommissionId: primaryComm?.id ?? null,
        myCommissionMethod: primaryComm?.calcMethod ?? "FIXED",
        myCommissionRate: primaryComm?.ratePercent
          ? toNumber(primaryComm.ratePercent)
          : null,
        status: p.status,
      };
    });

    const totalValue = projects
      .filter((p) => p.status !== "CANCELLED")
      .reduce((s, p) => s + p.projectValue, 0);
    const totalCommission = projects.reduce((s, p) => s + p.myCommission, 0);

    return {
      id: loc.id,
      name: loc.name,
      type: loc.type,
      province: loc.province,
      areas: loc.areas.map((a) => ({ id: a.id, label: a.label })),
      projects,
      totalValue,
      totalCommission,
    };
  });

  const totalProjectValue = portalLocations.reduce(
    (s, l) => s + l.totalValue,
    0
  );
  const totalCommission = ownCommissions.reduce(
    (s, c) => s + toNumber(c.amount),
    0
  );
  const paidCommission = ownCommissions.reduce(
    (s, c) => s + toNumber(c.paidAmount),
    0
  );
  const pendingCommission = Math.max(0, totalCommission - paidCommission);

  const networkNodes: NetworkPartnerNodeData[] = networkPartners.map((p) => ({
    id: p.id,
    partnerCode: p.partnerCode,
    fullName: p.fullName,
    avatarUrl: p.avatarUrl,
    company: p.company,
    position: p.position,
    partnerTier: p.partnerTier,
    level: p.level,
    parentPartnerId: p.id === partner.id ? null : p.parentPartnerId,
    status: p.status,
    locationCount: p._count.referredLocations,
    projectCount: p._count.referredProjects,
    subPartnerCount: p._count.subPartners,
    ...(isPreview
      ? {
          totalProjectValue: p.referredProjects.reduce(
            (s, prj) => s + toNumber(prj.projectValue),
            0
          ),
          totalCommission: p.commissions.reduce(
            (s, c) => s + toNumber(c.amount),
            0
          ),
        }
      : {}),
  }));

  const suggestedSubCode = `PTN-${String(allPartnersCount + 1).padStart(3, "0")}`;
  const suggestedSubUsername = await getNextCpeUsername();

  return (
    <PartnerSimpleShell
      company={{
        companyName: company.portalName || "PartnerConnect",
        companyShortName: "PC",
        logoUrl: company.portalLogoUrl,
      }}
      user={{
        fullName: isPreview ? partner.fullName : user.fullName,
        username: user.username,
        role: isPreview ? "PARTNER" : user.role,
      }}
      partnerMeta={{
        id: partner.id,
        partnerCode: partner.partnerCode,
        fullName: partner.fullName,
      }}
      isPreview={isPreview}
    >
      <PartnerTreePortal
        partner={{
          id: partner.id,
          userId: partnerUser?.id ?? partner.userId,
          username: partnerUser?.username ?? "",
          partnerCode: partner.partnerCode,
          fullName: partner.fullName,
          avatarUrl: partner.avatarUrl,
          position: partner.position,
          company: partner.company,
          partnerTier: partner.partnerTier,
          level: partner.level,
          phone: partner.phone,
          email: partner.email,
        }}
        locations={portalLocations}
        networkNodes={networkNodes}
        totals={{
          totalProjectValue,
          totalCommission,
          paidCommission,
          pendingCommission,
          subPartnersCount: descendantIds.length,
        }}
        canEdit={isPreview}
        suggestedSubCode={suggestedSubCode}
        suggestedSubUsername={suggestedSubUsername}
      />
    </PartnerSimpleShell>
  );
}
