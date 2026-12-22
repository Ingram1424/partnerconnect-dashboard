import { History } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDateTH } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminAuditLogsPage() {
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 150,
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          ประวัติการแก้ไขข้อมูล (Audit Logs)
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          บันทึกการเปลี่ยนแปลงข้อมูลสำคัญ การเข้าสู่ระบบ การกำหนดส่วนแบ่ง และการจ่ายเงิน (ล่าสุด 150 รายการ)
        </p>
      </div>

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <History className="h-4 w-4 text-[#0F294A]" />
            รายการบันทึกกิจกรรมทั้งหมด ({logs.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3">วัน–เวลา (เวลาไทย)</th>
                  <th className="whitespace-nowrap px-4 py-3">ผู้ดำเนินการ</th>
                  <th className="whitespace-nowrap px-4 py-3">กิจกรรม</th>
                  <th className="whitespace-nowrap px-4 py-3">รายละเอียด</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                      ยังไม่มีประวัติกิจกรรม
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-500">
                        {formatDateTH(log.createdAt, true)}
                      </td>
                      <td className="px-4 py-2.5 text-xs font-medium text-slate-800">
                        {log.actorName}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="inline-block rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-700">
                        {log.summary}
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
  );
}
