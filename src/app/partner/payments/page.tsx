import { Paperclip } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePartnerPage } from "@/lib/auth-guard";
import { formatCurrency, formatDateTH, toNumber } from "@/lib/format";
import { PAYMENT_METHOD_LABELS } from "@/lib/constants";
import { PartnerShell } from "@/components/partner/partner-shell";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function PartnerPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ previewPartnerId?: string }>;
}) {
  const sp = await searchParams;
  const { partner } = await requirePartnerPage(sp.previewPartnerId);

  const payments = await prisma.payment.findMany({
    where: { partnerId: partner.id },
    include: {
      allocations: {
        include: {
          commission: {
            include: {
              project: { select: { projectCode: true, title: true } },
            },
          },
        },
      },
      attachments: { select: { id: true, fileName: true } },
    },
    orderBy: { paidAt: "desc" },
  });

  const totalReceived = payments.reduce(
    (s, p) => s + toNumber(p.totalAmount),
    0
  );

  return (
    <PartnerShell previewPartnerId={sp.previewPartnerId}>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">ประวัติการรับเงิน</h1>
          <p className="mt-1 text-sm text-slate-500">
            ประวัติการโอนส่วนแบ่งการตลาดทั้งหมดที่คุณได้รับ พร้อมหลักฐานการโอน
          </p>
        </div>

        <Card className="p-4">
          <p className="text-xs text-slate-500">ยอดรับเงินสะสมทั้งหมด</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">
            {formatCurrency(totalReceived, { withSymbol: true })}
          </p>
        </Card>

        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">เลขที่เอกสาร / วันที่รับ</th>
                    <th className="px-4 py-3">รายการโครงการ</th>
                    <th className="px-4 py-3">ช่องทาง / อ้างอิง</th>
                    <th className="px-4 py-3 text-right">จำนวนเงิน (บาท)</th>
                    <th className="px-4 py-3 text-right">หลักฐาน</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-slate-400"
                      >
                        ยังไม่มีประวัติการรับเงิน
                      </td>
                    </tr>
                  ) : (
                    payments.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-mono text-xs font-semibold text-[#0F294A]">
                            {p.paymentCode}
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatDateTH(p.paidAt)}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {p.allocations.map((a) => (
                            <p key={a.id}>
                              • {a.commission.project.title} (
                              {formatCurrency(a.amount, { withSymbol: true })})
                            </p>
                          ))}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          <p>{PAYMENT_METHOD_LABELS[p.method]}</p>
                          {p.referenceNo ? (
                            <p className="font-mono text-slate-400">
                              {p.referenceNo}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-emerald-700">
                          {formatCurrency(p.totalAmount, { withSymbol: true })}
                        </td>
                        <td className="px-4 py-3 text-right text-xs">
                          {p.attachments.length === 0 ? (
                            <span className="text-slate-400">—</span>
                          ) : (
                            p.attachments.map((att) => (
                              <a
                                key={att.id}
                                href={`/api/attachments/${att.id}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-blue-700 hover:underline"
                              >
                                <Paperclip className="h-3 w-3" />
                                {att.fileName}
                              </a>
                            ))
                          )}
                        </td>
                      </tr>
                    ))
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
