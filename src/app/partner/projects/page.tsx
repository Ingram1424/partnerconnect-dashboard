import { Paperclip } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePartnerPage } from "@/lib/auth-guard";
import { getAuthorizedPartnerScope } from "@/lib/partner-tree";
import { formatCurrency, formatDateTH, toNumber } from "@/lib/format";
import { PROJECT_STATUS_COLORS, PROJECT_STATUS_LABELS } from "@/lib/constants";
import { PartnerShell } from "@/components/partner/partner-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function PartnerProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ previewPartnerId?: string }>;
}) {
  const sp = await searchParams;
  const { partner } = await requirePartnerPage(sp.previewPartnerId);
  const scope = await getAuthorizedPartnerScope(partner.id);

  const projects = await prisma.project.findMany({
    where: { referredByPartnerId: { in: scope.projectPartnerIds } },
    include: {
      location: { select: { name: true } },
      locationArea: { select: { label: true } },
      referredByPartner: { select: { id: true, fullName: true } },
      commissions: {
        where: { partnerId: partner.id },
        select: { amount: true },
      },
      attachments: { select: { id: true, fileName: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <PartnerShell previewPartnerId={sp.previewPartnerId}>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">โครงการของฉัน</h1>
          <p className="mt-1 text-sm text-slate-500">
            รายการโครงการทั้งหมดที่เกี่ยวข้องกับบัญชีของคุณและเครือข่ายที่ได้รับอนุญาต (ดูข้อมูลได้อย่างเดียว)
          </p>
        </div>

        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">รหัส / โครงการ</th>
                    <th className="px-4 py-3">สถานที่ / พื้นที่</th>
                    <th className="px-4 py-3">วันที่เริ่ม – เสร็จ</th>
                    <th className="px-4 py-3 text-right">มูลค่างาน</th>
                    <th className="px-4 py-3 text-right">ส่วนแบ่งของฉัน</th>
                    <th className="px-4 py-3 text-center">สถานะ</th>
                    <th className="px-4 py-3">เอกสาร</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {projects.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-slate-400"
                      >
                        ยังไม่มีโครงการในระบบ
                      </td>
                    </tr>
                  ) : (
                    projects.map((p) => {
                      const myComm = p.commissions.reduce(
                        (s, c) => s + toNumber(c.amount),
                        0
                      );
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">
                              {p.title}
                            </p>
                            <p className="font-mono text-xs text-slate-400">
                              {p.projectCode}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700">
                            <p className="font-medium">{p.location.name}</p>
                            {p.locationArea ? (
                              <p className="text-slate-500">
                                {p.locationArea.label}
                              </p>
                            ) : null}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {formatDateTH(p.startDate)} – {formatDateTH(p.endDate)}
                          </td>
                          <td className="px-4 py-3 text-right font-medium text-slate-900">
                            {formatCurrency(p.projectValue, { withSymbol: true })}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-blue-700">
                            {formatCurrency(myComm, { withSymbol: true })}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <Badge className={PROJECT_STATUS_COLORS[p.status]}>
                              {PROJECT_STATUS_LABELS[p.status]}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {p.attachments.length === 0 ? (
                              <span className="text-slate-400">—</span>
                            ) : (
                              <div className="space-y-1">
                                {p.attachments.map((att) => (
                                  <a
                                    key={att.id}
                                    href={`/api/attachments/${att.id}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="flex items-center gap-1 text-blue-700 hover:underline"
                                  >
                                    <Paperclip className="h-3 w-3" />
                                    {att.fileName}
                                  </a>
                                ))}
                              </div>
                            )}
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
