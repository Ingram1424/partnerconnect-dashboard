"use client";

import * as React from "react";
import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";

export function ReportsClient({
  summary,
  partnerRows,
}: {
  summary: {
    partnersCount: number;
    projectsCount: number;
    paymentsCount: number;
    totalProjectValue: number;
    totalCommission: number;
    totalPaid: number;
    totalPending: number;
    directComm: number;
    networkComm: number;
  };
  partnerRows: Array<{
    id: string;
    partnerCode: string;
    fullName: string;
    company: string | null;
    level: number;
    locations: number;
    subPartners: number;
    projectValue: number;
    commission: number;
    paid: number;
    pending: number;
  }>;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            รายงานและ Export Excel / PDF
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            สรุปรายงานผลการดำเนินงานเครือข่ายพาร์ทเนอร์ Chang Pround Engineering
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/api/reports/export">
            <Button variant="default">
              <Download className="h-4 w-4" />
              Export Excel (.xlsx)
            </Button>
          </a>
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            พิมพ์ / บันทึก PDF
          </Button>
        </div>
      </div>

      {/* Print Header */}
      <div className="hidden print:block border-b-2 border-[#0F294A] pb-3 mb-4">
        <h1 className="text-xl font-bold text-[#0F294A]">
          Chang Pround Engineering — รายงานสรุปเครือข่ายพาร์ทเนอร์และส่วนแบ่งการตลาด
        </h1>
        <p className="text-xs text-slate-600" suppressHydrationWarning>
          พิมพ์เมื่อ:{" "}
          {new Intl.DateTimeFormat("th-TH", {
            timeZone: "Asia/Bangkok",
            dateStyle: "long",
            timeStyle: "short",
          }).format(new Date())}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-slate-500">มูลค่าโครงการรวม</p>
          <p className="mt-1 text-xl font-bold text-[#0F294A]">
            {formatCurrency(summary.totalProjectValue, { withSymbol: true })}
          </p>
          <p className="text-xs text-slate-400">{summary.projectsCount} โครงการ</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">ส่วนแบ่งการตลาดรวม</p>
          <p className="mt-1 text-xl font-bold text-blue-700">
            {formatCurrency(summary.totalCommission, { withSymbol: true })}
          </p>
          <p className="text-xs text-slate-400">
            โดยตรง {formatCurrency(summary.directComm)} / เครือข่าย{" "}
            {formatCurrency(summary.networkComm)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">ยอดจ่ายแล้ว</p>
          <p className="mt-1 text-xl font-bold text-emerald-700">
            {formatCurrency(summary.totalPaid, { withSymbol: true })}
          </p>
          <p className="text-xs text-slate-400">
            {summary.paymentsCount} รายการโอน
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">ยอดรอจ่ายคงเหลือ</p>
          <p className="mt-1 text-xl font-bold text-amber-700">
            {formatCurrency(summary.totalPending, { withSymbol: true })}
          </p>
          <p className="text-xs text-slate-400">
            {summary.partnersCount} พาร์ทเนอร์
          </p>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>ตารางสรุปยอดรายพาร์ทเนอร์</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3">รหัส</th>
                  <th className="whitespace-nowrap px-4 py-3">ชื่อพาร์ทเนอร์</th>
                  <th className="whitespace-nowrap px-4 py-3 text-center">ระดับ</th>
                  <th className="whitespace-nowrap px-4 py-3 text-center">สถานที่</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">มูลค่างานรวม</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">ส่วนแบ่งรวม</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">จ่ายแล้ว</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">คงเหลือ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {partnerRows.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2.5 font-mono text-xs">{r.partnerCode}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">
                      {r.fullName}
                    </td>
                    <td className="px-4 py-2.5 text-center text-xs">
                      Lv.{r.level}
                    </td>
                    <td className="px-4 py-2.5 text-center text-xs">
                      {r.locations}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {formatCurrency(r.projectValue)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-medium text-blue-700">
                      {formatCurrency(r.commission)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-emerald-700">
                      {formatCurrency(r.paid)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-amber-700">
                      {formatCurrency(r.pending)}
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
