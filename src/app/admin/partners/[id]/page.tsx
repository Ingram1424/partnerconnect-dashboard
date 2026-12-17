import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye, MapPin, Percent, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatCurrency, formatDateTH, toNumber } from "@/lib/format";
import {
  ACCOUNT_STATUS_COLORS,
  ACCOUNT_STATUS_LABELS,
  COMMISSION_STATUS_COLORS,
  COMMISSION_STATUS_LABELS,
  COMMISSION_TYPE_LABELS,
  LOCATION_TYPE_LABELS,
  PROJECT_STATUS_COLORS,
  PROJECT_STATUS_LABELS,
} from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PartnerPermissionsEditor } from "@/components/admin/partner-permissions-editor";

export const dynamic = "force-dynamic";

export default async function AdminPartnerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [partner, allPartners] = await Promise.all([
    prisma.partner.findUnique({
      where: { id },
      include: {
        user: { select: { username: true, lastLoginAt: true } },
        parentPartner: { select: { id: true, partnerCode: true, fullName: true } },
        subPartners: {
          select: {
            id: true,
            partnerCode: true,
            fullName: true,
            company: true,
            level: true,
            status: true,
          },
        },
        referredLocations: {
          include: { _count: { select: { areas: true, projects: true } } },
          orderBy: { createdAt: "desc" },
        },
        referredProjects: {
          include: {
            location: { select: { id: true, name: true } },
            locationArea: { select: { label: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        commissions: {
          include: {
            project: {
              select: {
                projectCode: true,
                title: true,
                location: { select: { name: true } },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
        viewerPermissions: {
          include: {
            targetPartner: {
              select: { id: true, partnerCode: true, fullName: true },
            },
          },
        },
      },
    }),
    prisma.partner.findMany({
      select: { id: true, partnerCode: true, fullName: true, level: true },
      orderBy: { partnerCode: "asc" },
    }),
  ]);

  if (!partner) notFound();

  const totalProjectValue = partner.referredProjects
    .filter((p) => p.status !== "CANCELLED")
    .reduce((s, p) => s + toNumber(p.projectValue), 0);
  const totalComm = partner.commissions.reduce(
    (s, c) => s + toNumber(c.amount),
    0
  );
  const paidComm = partner.commissions.reduce(
    (s, c) => s + toNumber(c.paidAmount),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/admin/partners">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-slate-200 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                {partner.partnerCode}
              </span>
              <Badge className={ACCOUNT_STATUS_COLORS[partner.status]}>
                {ACCOUNT_STATUS_LABELS[partner.status]}
              </Badge>
            </div>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              {partner.fullName}
            </h1>
            <p className="text-xs text-slate-500">
              {partner.position || partner.partnerTier}{" "}
              {partner.company ? `• ${partner.company}` : ""} • @{partner.user.username}
            </p>
          </div>
        </div>
        <Link href={`/partner?previewPartnerId=${partner.id}`}>
          <Button variant="default">
            <Eye className="h-4 w-4" />
            Preview หน้าจอพาร์ทเนอร์
          </Button>
        </Link>
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-slate-500">สถานที่ที่แนะนำ</p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {partner.referredLocations.length} แห่ง
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">มูลค่าโครงการรวม</p>
          <p className="mt-1 text-xl font-bold text-[#0F294A]">
            {formatCurrency(totalProjectValue, { withSymbol: true })}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">ส่วนแบ่งรวม / จ่ายแล้ว</p>
          <p className="mt-1 text-xl font-bold text-blue-700">
            {formatCurrency(totalComm, { withSymbol: true })}
          </p>
          <p className="text-xs text-emerald-700">
            จ่ายแล้ว {formatCurrency(paidComm, { withSymbol: true })}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">ยอดรอจ่ายคงเหลือ</p>
          <p className="mt-1 text-xl font-bold text-amber-700">
            {formatCurrency(Math.max(0, totalComm - paidComm), {
              withSymbol: true,
            })}
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Profile & Network */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#0F294A]" />
              ข้อมูลส่วนตัวและเครือข่าย
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">ระดับในเครือข่าย</span>
              <span className="font-medium">
                Level {partner.level} ({partner.partnerTier})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">พาร์ทเนอร์ต้นสาย</span>
              <span>
                {partner.parentPartner ? (
                  <Link
                    href={`/admin/partners/${partner.parentPartner.id}`}
                    className="font-medium text-blue-700 hover:underline"
                  >
                    {partner.parentPartner.partnerCode} —{" "}
                    {partner.parentPartner.fullName}
                  </Link>
                ) : (
                  "—"
                )}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">โทรศัพท์ / อีเมล</span>
              <span>
                {partner.phone || "—"} / {partner.email || "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">วันที่เข้าร่วม</span>
              <span>{formatDateTH(partner.joinedAt)}</span>
            </div>
            <div className="border-t border-slate-100 pt-3">
              <p className="mb-2 text-xs font-semibold text-slate-600">
                พาร์ทเนอร์ย่อยโดยตรง ({partner.subPartners.length} คน)
              </p>
              {partner.subPartners.length === 0 ? (
                <p className="text-xs text-slate-400">ยังไม่มีพาร์ทเนอร์ย่อย</p>
              ) : (
                <div className="space-y-1.5">
                  {partner.subPartners.map((s) => (
                    <Link
                      key={s.id}
                      href={`/admin/partners/${s.id}`}
                      className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs hover:bg-slate-100"
                    >
                      <span className="font-medium text-slate-800">
                        {s.partnerCode} — {s.fullName}
                      </span>
                      <span className="text-slate-500">Level {s.level}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Access Permissions */}
        <PartnerPermissionsEditor
          viewerPartnerId={partner.id}
          existingPermissions={partner.viewerPermissions}
          allPartners={allPartners.filter((p) => p.id !== partner.id)}
        />
      </div>

      {/* Locations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#0F294A]" />
            สถานที่ที่แนะนำ ({partner.referredLocations.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">ชื่อสถานที่</th>
                  <th className="px-4 py-2.5">ประเภท</th>
                  <th className="px-4 py-2.5">จังหวัด</th>
                  <th className="px-4 py-2.5 text-center">พื้นที่ย่อย</th>
                  <th className="px-4 py-2.5 text-center">โครงการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {partner.referredLocations.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                      ยังไม่มีสถานที่ที่แนะนำ
                    </td>
                  </tr>
                ) : (
                  partner.referredLocations.map((loc) => (
                    <tr key={loc.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-medium">
                        <Link
                          href={`/admin/locations/${loc.id}`}
                          className="text-[#0F294A] hover:underline"
                        >
                          {loc.name}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-xs">
                        {LOCATION_TYPE_LABELS[loc.type]}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-600">
                        {loc.province || "—"}
                      </td>
                      <td className="px-4 py-2.5 text-center text-xs">
                        {loc._count.areas}
                      </td>
                      <td className="px-4 py-2.5 text-center text-xs">
                        {loc._count.projects}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Projects & Commissions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Percent className="h-4 w-4 text-[#0F294A]" />
            รายการส่วนแบ่งการตลาดของพาร์ทเนอร์ ({partner.commissions.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">โครงการ / สถานที่</th>
                  <th className="px-4 py-2.5">ประเภท</th>
                  <th className="px-4 py-2.5 text-right">ส่วนแบ่ง</th>
                  <th className="px-4 py-2.5 text-right">จ่ายแล้ว</th>
                  <th className="px-4 py-2.5 text-center">สถานะ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {partner.commissions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                      ยังไม่มีรายการส่วนแบ่งการตลาด
                    </td>
                  </tr>
                ) : (
                  partner.commissions.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-2.5">
                        <p className="font-medium text-slate-900">
                          {c.project.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {c.project.projectCode} • {c.project.location.name}
                        </p>
                      </td>
                      <td className="px-4 py-2.5 text-xs">
                        {COMMISSION_TYPE_LABELS[c.commissionType]}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold">
                        {formatCurrency(c.amount, { withSymbol: true })}
                      </td>
                      <td className="px-4 py-2.5 text-right text-emerald-700">
                        {formatCurrency(c.paidAmount, { withSymbol: true })}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <Badge className={COMMISSION_STATUS_COLORS[c.status]}>
                          {COMMISSION_STATUS_LABELS[c.status]}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Projects Referred */}
      <Card>
        <CardHeader>
          <CardTitle>
            โครงการที่แนะนำโดยตรง ({partner.referredProjects.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">รหัส / โครงการ</th>
                  <th className="px-4 py-2.5">สถานที่ / พื้นที่</th>
                  <th className="px-4 py-2.5 text-right">มูลค่างาน</th>
                  <th className="px-4 py-2.5 text-center">สถานะ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {partner.referredProjects.map((prj) => (
                  <tr key={prj.id}>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-slate-900">{prj.title}</p>
                      <p className="font-mono text-xs text-slate-400">
                        {prj.projectCode}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">
                      {prj.location.name}
                      {prj.locationArea ? ` — ${prj.locationArea.label}` : ""}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold">
                      {formatCurrency(prj.projectValue, { withSymbol: true })}
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <Badge className={PROJECT_STATUS_COLORS[prj.status]}>
                        {PROJECT_STATUS_LABELS[prj.status]}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
