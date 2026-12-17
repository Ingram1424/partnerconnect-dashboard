"use client";

import * as React from "react";
import Link from "next/link";
import { Eye, Search } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ACCOUNT_STATUS_COLORS, ACCOUNT_STATUS_LABELS } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";

export interface DashboardPartnerRow {
  id: string;
  partnerCode: string;
  fullName: string;
  company: string | null;
  level: number;
  status: "ACTIVE" | "SUSPENDED";
  parentName: string | null;
  locationsCount: number;
  projectsCount: number;
  subPartnersCount: number;
  totalProjectValue: number;
  totalCommission: number;
  paidCommission: number;
  pendingCommission: number;
}

export function AdminDashboardPartnerTable({
  partners,
}: {
  partners: DashboardPartnerRow[];
}) {
  const [query, setQuery] = React.useState("");
  const [levelFilter, setLevelFilter] = React.useState("ALL");
  const [statusFilter, setStatusFilter] = React.useState("ALL");

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return partners.filter((p) => {
      if (levelFilter === "1" && p.level !== 1) return false;
      if (levelFilter === "SUB" && p.level <= 1) return false;
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.partnerCode.toLowerCase().includes(q) ||
        (p.company || "").toLowerCase().includes(q)
      );
    });
  }, [partners, query, levelFilter, statusFilter]);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>รายชื่อพาร์ทเนอร์ทั้งหมด</CardTitle>
          <CardDescription>
            คลิกชื่อพาร์ทเนอร์เพื่อเข้าสู่หน้ารายละเอียด หรือกด Preview เพื่อดูมุมมองพาร์ทเนอร์
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="ค้นหาชื่อ, รหัส, บริษัท..."
              className="pl-8"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Select
            className="w-36"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
          >
            <option value="ALL">ทุกระดับ</option>
            <option value="1">พาร์ทเนอร์หลัก (Lv.1)</option>
            <option value="SUB">พาร์ทเนอร์ย่อย (Lv.2+)</option>
          </Select>
          <Select
            className="w-32"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">ทุกสถานะ</option>
            <option value="ACTIVE">ใช้งานอยู่</option>
            <option value="SUSPENDED">ระงับบัญชี</option>
          </Select>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">รหัส / พาร์ทเนอร์</th>
                <th className="px-4 py-3">ระดับ / ต้นสาย</th>
                <th className="px-4 py-3 text-center">สถานที่ / โครงการ</th>
                <th className="px-4 py-3 text-right">มูลค่าโครงการรวม</th>
                <th className="px-4 py-3 text-right">ส่วนแบ่งรวม</th>
                <th className="px-4 py-3 text-right">รอจ่าย</th>
                <th className="px-4 py-3 text-center">สถานะ</th>
                <th className="px-4 py-3 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-8 text-center text-sm text-slate-400"
                  >
                    ไม่พบข้อมูลพาร์ทเนอร์ตามเงื่อนไขที่ค้นหา
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/partners/${p.id}`}
                        className="font-semibold text-[#0F294A] hover:underline"
                      >
                        {p.fullName}
                      </Link>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                        <span className="font-mono">{p.partnerCode}</span>
                        {p.company ? <span>• {p.company}</span> : null}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="inline-block rounded bg-blue-50 px-2 py-0.5 font-semibold text-blue-700">
                        Level {p.level}
                      </span>
                      {p.parentName ? (
                        <p className="mt-0.5 text-slate-500">
                          ต้นสาย: {p.parentName}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-center text-xs text-slate-700">
                      {p.locationsCount} สถานที่ / {p.projectsCount} โครงการ
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-900">
                      {formatCurrency(p.totalProjectValue, { withSymbol: true })}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-blue-700">
                      {formatCurrency(p.totalCommission, { withSymbol: true })}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-amber-700">
                      {formatCurrency(p.pendingCommission, { withSymbol: true })}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Badge className={ACCOUNT_STATUS_COLORS[p.status]}>
                        {ACCOUNT_STATUS_LABELS[p.status]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/partner?previewPartnerId=${p.id}`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Preview
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
