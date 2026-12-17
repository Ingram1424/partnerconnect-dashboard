import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatCurrency, toNumber } from "@/lib/format";
import {
  LOCATION_TYPE_LABELS,
  PROJECT_STATUS_COLORS,
  PROJECT_STATUS_LABELS,
} from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LocationAreasManager } from "@/components/admin/location-areas-manager";

export const dynamic = "force-dynamic";

export default async function AdminLocationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const location = await prisma.location.findUnique({
    where: { id },
    include: {
      referredByPartner: {
        select: { id: true, partnerCode: true, fullName: true },
      },
      areas: { orderBy: { createdAt: "asc" } },
      projects: {
        include: {
          locationArea: true,
          commissions: {
            include: {
              partner: { select: { partnerCode: true, fullName: true } },
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!location) notFound();

  // Group projects by area (e.g. "โรงพยาบาล A — ชั้น 1")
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

  const unassignedProjects = location.projects.filter((p) => !p.locationAreaId);
  if (unassignedProjects.length > 0) {
    groups.push({
      key: "unassigned",
      areaLabel: "พื้นที่ทั่วไป (ไม่ระบุชั้น/อาคาร)",
      projects: unassignedProjects,
    });
  }

  const grandTotalValue = location.projects
    .filter((p) => p.status !== "CANCELLED")
    .reduce((s, p) => s + toNumber(p.projectValue), 0);
  const grandTotalCommission = location.projects.reduce(
    (s, p) => s + p.commissions.reduce((cs, c) => cs + toNumber(c.amount), 0),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/admin/locations">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                {LOCATION_TYPE_LABELS[location.type]}
              </span>
              <span className="text-xs text-slate-500">
                แนะนำโดย {location.referredByPartner.partnerCode} —{" "}
                {location.referredByPartner.fullName}
              </span>
            </div>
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
        <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-right">
          <div>
            <p className="text-[11px] text-slate-500">มูลค่างานรวมทั้งหมด</p>
            <p className="text-base font-bold text-[#0F294A]">
              {formatCurrency(grandTotalValue, { withSymbol: true })}
            </p>
          </div>
          <div className="h-8 w-px bg-slate-200" />
          <div>
            <p className="text-[11px] text-slate-500">ส่วนแบ่งการตลาดรวม</p>
            <p className="text-base font-bold text-blue-700">
              {formatCurrency(grandTotalCommission, { withSymbol: true })}
            </p>
          </div>
        </div>
      </div>

      {/* Area Manager */}
      <LocationAreasManager
        locationId={location.id}
        areas={location.areas.map((a) => ({
          id: a.id,
          building: a.building,
          floor: a.floor,
          zone: a.zone,
          label: a.label,
        }))}
      />

      {/* Grouped Area Project Tables (matching exact requirement format) */}
      <div className="space-y-5">
        {groups.map((group) => {
          const areaTotalValue = group.projects
            .filter((p) => p.status !== "CANCELLED")
            .reduce((s, p) => s + toNumber(p.projectValue), 0);
          const areaTotalComm = group.projects.reduce(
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
                        <th className="px-5 py-3 text-right">มูลค่างาน (บาท)</th>
                        <th className="px-5 py-3 text-right">
                          ส่วนแบ่งการตลาด (บาท)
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
                          const prjComm = prj.commissions.reduce(
                            (s, c) => s + toNumber(c.amount),
                            0
                          );
                          return (
                            <tr key={prj.id} className="hover:bg-slate-50/70">
                              <td className="px-5 py-3">
                                <p className="font-medium text-slate-900">
                                  {prj.title}
                                </p>
                                <p className="font-mono text-[11px] text-slate-400">
                                  {prj.projectCode}
                                </p>
                              </td>
                              <td className="px-5 py-3">
                                <Badge className={PROJECT_STATUS_COLORS[prj.status]}>
                                  {PROJECT_STATUS_LABELS[prj.status]}
                                </Badge>
                              </td>
                              <td className="px-5 py-3 text-right font-medium text-slate-900">
                                {formatCurrency(prj.projectValue)}
                              </td>
                              <td className="px-5 py-3 text-right font-medium text-blue-700">
                                {formatCurrency(prjComm)}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                    {group.projects.length > 0 ? (
                      <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-bold text-slate-900">
                        <tr>
                          <td colSpan={2} className="px-5 py-3">
                            รวม ({group.areaLabel})
                          </td>
                          <td className="px-5 py-3 text-right text-[#0F294A]">
                            {formatCurrency(areaTotalValue)}
                          </td>
                          <td className="px-5 py-3 text-right text-blue-700">
                            {formatCurrency(areaTotalComm)}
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
  );
}
