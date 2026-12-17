import { prisma } from "@/lib/prisma";
import { requirePartnerPage } from "@/lib/auth-guard";
import { formatCurrency, toNumber } from "@/lib/format";
import {
  COMMISSION_STATUS_COLORS,
  COMMISSION_STATUS_LABELS,
  COMMISSION_TYPE_LABELS,
} from "@/lib/constants";
import { PartnerShell } from "@/components/partner/partner-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function PartnerCommissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ previewPartnerId?: string }>;
}) {
  const sp = await searchParams;
  const { partner } = await requirePartnerPage(sp.previewPartnerId);

  const commissions = await prisma.projectCommission.findMany({
    where: { partnerId: partner.id },
    include: {
      project: {
        select: {
          projectCode: true,
          title: true,
          projectValue: true,
          location: { select: { name: true } },
          locationArea: { select: { label: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const directTotal = commissions
    .filter((c) => c.commissionType === "DIRECT")
    .reduce((s, c) => s + toNumber(c.amount), 0);
  const networkTotal = commissions
    .filter((c) => c.commissionType === "NETWORK")
    .reduce((s, c) => s + toNumber(c.amount), 0);
  const paidTotal = commissions.reduce((s, c) => s + toNumber(c.paidAmount), 0);
  const remainingTotal = Math.max(0, directTotal + networkTotal - paidTotal);

  return (
    <PartnerShell previewPartnerId={sp.previewPartnerId}>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">ส่วนแบ่งการตลาด</h1>
          <p className="mt-1 text-sm text-slate-500">
            สรุปส่วนแบ่งการตลาดของคุณ แยกตามงานที่แนะนำโดยตรงและส่วนแบ่งจากเครือข่าย
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card className="p-4">
            <p className="text-xs text-slate-500">จากงานที่แนะนำโดยตรง</p>
            <p className="mt-1 text-xl font-bold text-[#0F294A]">
              {formatCurrency(directTotal, { withSymbol: true })}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">จากเครือข่ายพาร์ทเนอร์</p>
            <p className="mt-1 text-xl font-bold text-indigo-700">
              {formatCurrency(networkTotal, { withSymbol: true })}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">ได้รับแล้ว</p>
            <p className="mt-1 text-xl font-bold text-emerald-700">
              {formatCurrency(paidTotal, { withSymbol: true })}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">ยอดรอจ่ายคงเหลือ</p>
            <p className="mt-1 text-xl font-bold text-amber-700">
              {formatCurrency(remainingTotal, { withSymbol: true })}
            </p>
          </Card>
        </div>

        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">โครงการ / สถานที่</th>
                    <th className="px-4 py-3">ประเภท</th>
                    <th className="px-4 py-3 text-right">ส่วนแบ่ง (บาท)</th>
                    <th className="px-4 py-3 text-right">ได้รับแล้ว</th>
                    <th className="px-4 py-3 text-right">คงเหลือ</th>
                    <th className="px-4 py-3 text-center">สถานะ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {commissions.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-slate-400"
                      >
                        ยังไม่มีรายการส่วนแบ่งการตลาด
                      </td>
                    </tr>
                  ) : (
                    commissions.map((c) => {
                      const amt = toNumber(c.amount);
                      const paid = toNumber(c.paidAmount);
                      const rem = Math.max(0, amt - paid);
                      return (
                        <tr key={c.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">
                              {c.project.title}
                            </p>
                            <p className="text-xs text-slate-500">
                              {c.project.location.name}
                              {c.project.locationArea
                                ? ` — ${c.project.locationArea.label}`
                                : ""}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <span
                              className={`inline-block rounded px-2 py-0.5 font-medium ${
                                c.commissionType === "DIRECT"
                                  ? "bg-blue-50 text-blue-700"
                                  : "bg-indigo-50 text-indigo-700"
                              }`}
                            >
                              {COMMISSION_TYPE_LABELS[c.commissionType]}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-slate-900">
                            {formatCurrency(amt, { withSymbol: true })}
                          </td>
                          <td className="px-4 py-3 text-right text-emerald-700">
                            {formatCurrency(paid, { withSymbol: true })}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-amber-700">
                            {formatCurrency(rem, { withSymbol: true })}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <Badge className={COMMISSION_STATUS_COLORS[c.status]}>
                              {COMMISSION_STATUS_LABELS[c.status]}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </PartnerShell>
  );
}
