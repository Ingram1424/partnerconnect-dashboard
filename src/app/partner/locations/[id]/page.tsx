import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePartnerPage } from "@/lib/auth-guard";
import { getAuthorizedPartnerScope } from "@/lib/partner-tree";
import { formatCurrency, toNumber } from "@/lib/format";
import {
  LOCATION_TYPE_LABELS,
  PROJECT_STATUS_COLORS,
  PROJECT_STATUS_LABELS,
} from "@/lib/constants";
import { PartnerShell } from "@/components/partner/partner-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function PartnerLocationDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ previewPartnerId?: string }>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { partner, isPreview } = await requirePartnerPage(sp.previewPartnerId);
  const qs = isPreview ? `?previewPartnerId=${partner.id}` : "";
  const scope = await getAuthorizedPartnerScope(partner.id);

  const location = await prisma.location.findUnique({
    where: { id },
    include: {
      areas: { orderBy: { createdAt: "asc" } },
      projects: {
        include: {
          locationArea: true,
          // Strictly filter commissions to THIS partner only (never leak other partners' financials!)
          commissions: {
            where: { partnerId: partner.id },
            select: { amount: true },
          },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (
    !location ||
    !scope.locationPartnerIds.includes(location.referredByPartnerId)
  ) {
    notFound();
  }

  const groups: Array<{
    key: string;
    areaLabel: string;
    projects: typeof location.projects;
  }> = [];

  for (const area of location.areas) {
    groups.push({
      key: area.id,
      areaLabel: area.label,
      projects: location.projects.filter((p) => p.locationAreaId === area.id),
    });
  }
  const unassigned = location.projects.filter((p) => !p.locationAreaId);
  if (unassigned.length > 0) {
    groups.push({
      key: "unassigned",
      areaLabel: "พื้นที่ทั่วไป",
      projects: unassigned,
    });
  }

  return (
    <PartnerShell previewPartnerId={sp.previewPartnerId}>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Link href={`/partner/locations${qs}`}>
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
              {LOCATION_TYPE_LABELS[location.type]}
            </span>
            <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold text-slate-900">
              <Building2 className="h-6 w-6 text-[#0F294A]" />
              {location.name}
            </h1>
            {location.address ? (
              <p className="text-xs text-slate-500">
                {location.address} {location.province || ""}
              </p>
            ) : null}
          </div>
        </div>

        <div className="space-y-5">
          {groups.map((group) => {
            const areaValue = group.projects
              .filter((p) => p.status !== "CANCELLED")
              .reduce((s, p) => s + toNumber(p.projectValue), 0);
            const areaComm = group.projects.reduce(
              (s, p) =>
                s + p.commissions.reduce((cs, c) => cs + toNumber(c.amount), 0),
              0
            );

            return (
              <Card key={group.key}>
                <CardHeader className="bg-slate-50/80">
                  <CardTitle className="text-base text-[#0F294A]">
                    {location.name} — {group.areaLabel}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-white text-xs font-semibold text-slate-600">
                        <tr>
                          <th className="px-5 py-3">รายการงาน</th>
                          <th className="px-5 py-3">สถานะ</th>
                          <th className="px-5 py-3 text-right">มูลค่างาน</th>
                          <th className="px-5 py-3 text-right">
                            ส่วนแบ่งการตลาดของฉัน
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {group.projects.length === 0 ? (
                          <tr>
                            <td
                              colSpan={4}
                              className="px-5 py-5 text-center text-xs text-slate-400"
                            >
                              ยังไม่มีรายการงานในพื้นที่นี้
                            </td>
                          </tr>
                        ) : (
                          group.projects.map((prj) => {
                            const myComm = prj.commissions.reduce(
                              (s, c) => s + toNumber(c.amount),
                              0
                            );
                            return (
                              <tr key={prj.id}>
                                <td className="px-5 py-3 font-medium text-slate-900">
                                  {prj.title}
                                </td>
                                <td className="px-5 py-3">
                                  <Badge
                                    className={PROJECT_STATUS_COLORS[prj.status]}
                                  >
                                    {PROJECT_STATUS_LABELS[prj.status]}
                                  </Badge>
                                </td>
                                <td className="px-5 py-3 text-right font-medium text-slate-900">
                                  {formatCurrency(prj.projectValue)}
                                </td>
                                <td className="px-5 py-3 text-right font-medium text-blue-700">
                                  {formatCurrency(myComm)}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                      {group.projects.length > 0 ? (
                        <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-bold">
                          <tr>
                            <td colSpan={2} className="px-5 py-3">
                              รวม
                            </td>
                            <td className="px-5 py-3 text-right text-[#0F294A]">
                              {formatCurrency(areaValue)}
                            </td>
                            <td className="px-5 py-3 text-right text-blue-700">
                              {formatCurrency(areaComm)}
                            </td>
                          </tr>
                        </tfoot>
                      ) : null}
                    </table>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </PartnerShell>
  );
}
