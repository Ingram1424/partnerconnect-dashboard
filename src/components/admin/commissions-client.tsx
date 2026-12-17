"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Edit2, Plus, Search, Trash2 } from "lucide-react";
import type {
  CommissionCalcMethod,
  CommissionStatus,
  CommissionType,
} from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import {
  COMMISSION_CALC_LABELS,
  COMMISSION_STATUS_COLORS,
  COMMISSION_STATUS_LABELS,
  COMMISSION_TYPE_LABELS,
} from "@/lib/constants";
import { formatCurrency } from "@/lib/format";

interface CommissionRow {
  id: string;
  projectId: string;
  projectCode: string;
  projectTitle: string;
  projectValue: number;
  locationName: string;
  partnerId: string;
  partnerCode: string;
  partnerName: string;
  commissionType: CommissionType;
  calcMethod: CommissionCalcMethod;
  ratePercent: number | null;
  amount: number;
  paidAmount: number;
  remainingAmount: number;
  status: CommissionStatus;
  notes: string | null;
}

export function CommissionsClient({
  initialCommissions,
  projects,
  partners,
}: {
  initialCommissions: CommissionRow[];
  projects: Array<{
    id: string;
    projectCode: string;
    title: string;
    projectValue: number;
    locationName: string;
  }>;
  partners: Array<{ id: string; partnerCode: string; fullName: string }>;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [typeFilter, setTypeFilter] = React.useState("ALL");

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<CommissionRow | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [projectId, setProjectId] = React.useState(projects[0]?.id || "");
  const [partnerId, setPartnerId] = React.useState(partners[0]?.id || "");
  const [commissionType, setCommissionType] =
    React.useState<CommissionType>("DIRECT");
  const [calcMethod, setCalcMethod] =
    React.useState<CommissionCalcMethod>("FIXED");
  const [ratePercent, setRatePercent] = React.useState("3");
  const [amount, setAmount] = React.useState("0");
  const [status, setStatus] = React.useState<CommissionStatus>("UNPAID");
  const [notes, setNotes] = React.useState("");

  const selectedProject = projects.find((p) => p.id === projectId);
  const previewAmount =
    calcMethod === "PERCENTAGE" && selectedProject
      ? Number(
          ((selectedProject.projectValue * (Number(ratePercent) || 0)) / 100).toFixed(
            2
          )
        )
      : Number(amount) || 0;

  const openCreate = () => {
    setEditing(null);
    setError(null);
    setProjectId(projects[0]?.id || "");
    setPartnerId(partners[0]?.id || "");
    setCommissionType("DIRECT");
    setCalcMethod("FIXED");
    setRatePercent("3");
    setAmount("0");
    setStatus("UNPAID");
    setNotes("");
    setModalOpen(true);
  };

  const openEdit = (c: CommissionRow) => {
    setEditing(c);
    setError(null);
    setProjectId(c.projectId);
    setPartnerId(c.partnerId);
    setCommissionType(c.commissionType);
    setCalcMethod(c.calcMethod);
    setRatePercent(c.ratePercent != null ? String(c.ratePercent) : "0");
    setAmount(String(c.amount));
    setStatus(c.status);
    setNotes(c.notes || "");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = editing
        ? {
            commissionType,
            calcMethod,
            ratePercent:
              calcMethod === "PERCENTAGE" ? Number(ratePercent) || 0 : null,
            amount: calcMethod === "FIXED" ? Number(amount) || 0 : undefined,
            status,
            notes: notes || null,
          }
        : {
            projectId,
            partnerId,
            commissionType,
            calcMethod,
            ratePercent:
              calcMethod === "PERCENTAGE" ? Number(ratePercent) || 0 : null,
            amount: calcMethod === "FIXED" ? Number(amount) || 0 : previewAmount,
            status,
            notes: notes || null,
          };

      const res = await fetch(
        editing ? `/api/commissions/${editing.id}` : "/api/commissions",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "บันทึกไม่สำเร็จ");
        setSaving(false);
        return;
      }
      setModalOpen(false);
      router.refresh();
    } catch {
      setError("เกิดข้อผิดพลาดในการเชื่อมต่อ");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c: CommissionRow) => {
    if (!window.confirm("ยืนยันการลบรายการส่วนแบ่งนี้?")) return;
    const res = await fetch(`/api/commissions/${c.id}`, { method: "DELETE" });
    if (!res.ok) {
      const d = await res.json();
      window.alert(d.error || "ไม่สามารถลบได้");
      return;
    }
    router.refresh();
  };

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialCommissions.filter((c) => {
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (typeFilter !== "ALL" && c.commissionType !== typeFilter) return false;
      if (!q) return true;
      return (
        c.projectTitle.toLowerCase().includes(q) ||
        c.projectCode.toLowerCase().includes(q) ||
        c.partnerName.toLowerCase().includes(q) ||
        c.partnerCode.toLowerCase().includes(q)
      );
    });
  }, [initialCommissions, query, statusFilter, typeFilter]);

  const totalAmount = filtered.reduce((s, c) => s + c.amount, 0);
  const totalPaid = filtered.reduce((s, c) => s + c.paidAmount, 0);
  const totalRemaining = filtered.reduce((s, c) => s + c.remainingAmount, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">ส่วนแบ่งการตลาด</h1>
          <p className="mt-1 text-sm text-slate-500">
            กำหนดผู้รับส่วนแบ่งได้หลายคนต่อหนึ่งโครงการ ทั้งแบบจำนวนเงินคงที่และเปอร์เซ็นต์ (แนะนำโดยตรง / เครือข่าย)
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          เพิ่มรายการส่วนแบ่ง
        </Button>
      </div>

      {/* Totals Banner */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs text-slate-500">ส่วนแบ่งรวม (ตามตัวกรอง)</p>
          <p className="mt-1 text-xl font-bold text-[#0F294A]">
            {formatCurrency(totalAmount, { withSymbol: true })}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">จ่ายแล้ว</p>
          <p className="mt-1 text-xl font-bold text-emerald-700">
            {formatCurrency(totalPaid, { withSymbol: true })}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">ยอดคงเหลือรอจ่าย</p>
          <p className="mt-1 text-xl font-bold text-amber-700">
            {formatCurrency(totalRemaining, { withSymbol: true })}
          </p>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="ค้นหาโครงการ, พาร์ทเนอร์..."
              className="pl-8"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Select
              className="w-36"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="ALL">ทุกประเภท</option>
              <option value="DIRECT">แนะนำโดยตรง</option>
              <option value="NETWORK">จากเครือข่าย</option>
            </Select>
            <Select
              className="w-36"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">ทุกสถานะ</option>
              {Object.entries(COMMISSION_STATUS_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">โครงการ / สถานที่</th>
                  <th className="px-4 py-3">ผู้รับส่วนแบ่ง</th>
                  <th className="px-4 py-3">ประเภท / วิธีคำนวณ</th>
                  <th className="px-4 py-3 text-right">ส่วนแบ่ง</th>
                  <th className="px-4 py-3 text-right">จ่ายแล้ว / คงเหลือ</th>
                  <th className="px-4 py-3 text-center">สถานะ</th>
                  <th className="px-4 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">
                        {c.projectTitle}
                      </p>
                      <p className="text-xs text-slate-500">
                        {c.projectCode} • {c.locationName} (มูลค่า{" "}
                        {formatCurrency(c.projectValue, { withSymbol: true })})
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold text-slate-800">
                        {c.partnerName}
                      </p>
                      <p className="font-mono text-slate-400">{c.partnerCode}</p>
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
                      <p className="mt-0.5 text-slate-500">
                        {c.calcMethod === "PERCENTAGE"
                          ? `${c.ratePercent}% ของมูลค่างาน`
                          : "จำนวนเงินคงที่"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {formatCurrency(c.amount, { withSymbol: true })}
                    </td>
                    <td className="px-4 py-3 text-right text-xs">
                      <p className="text-emerald-700">
                        จ่าย {formatCurrency(c.paidAmount, { withSymbol: true })}
                      </p>
                      <p className="font-semibold text-amber-700">
                        ค้าง {formatCurrency(c.remainingAmount, { withSymbol: true })}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Badge className={COMMISSION_STATUS_COLORS[c.status]}>
                        {COMMISSION_STATUS_LABELS[c.status]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEdit(c)}
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDelete(c)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "แก้ไขรายการส่วนแบ่งการตลาด" : "เพิ่มรายการส่วนแบ่งการตลาด"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          ) : null}

          {!editing ? (
            <>
              <div>
                <Label>โครงการ *</Label>
                <Select
                  required
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.projectCode} — {p.title} ({p.locationName} •{" "}
                      {formatCurrency(p.projectValue, { withSymbol: true })})
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>พาร์ทเนอร์ผู้รับส่วนแบ่ง *</Label>
                <Select
                  required
                  value={partnerId}
                  onChange={(e) => setPartnerId(e.target.value)}
                >
                  {partners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.partnerCode} — {p.fullName}
                    </option>
                  ))}
                </Select>
              </div>
            </>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label>ประเภทส่วนแบ่ง</Label>
              <Select
                value={commissionType}
                onChange={(e) =>
                  setCommissionType(e.target.value as CommissionType)
                }
              >
                <option value="DIRECT">แนะนำโดยตรง</option>
                <option value="NETWORK">จากเครือข่าย</option>
              </Select>
            </div>
            <div>
              <Label>วิธีคำนวณ</Label>
              <Select
                value={calcMethod}
                onChange={(e) =>
                  setCalcMethod(e.target.value as CommissionCalcMethod)
                }
              >
                {Object.entries(COMMISSION_CALC_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>

            {calcMethod === "PERCENTAGE" ? (
              <div>
                <Label>เปอร์เซ็นต์ (%)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={ratePercent}
                  onChange={(e) => setRatePercent(e.target.value)}
                />
              </div>
            ) : (
              <div>
                <Label>จำนวนเงินส่วนแบ่ง (บาท)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
            )}

            <div>
              <Label>สถานะส่วนแบ่ง</Label>
              <Select
                value={status}
                onChange={(e) => setStatus(e.target.value as CommissionStatus)}
              >
                {Object.entries(COMMISSION_STATUS_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs">
            <span className="text-slate-500">ยอดส่วนแบ่งที่คำนวณได้: </span>
            <strong className="text-sm text-[#0F294A]">
              {formatCurrency(previewAmount, { withSymbol: true })}
            </strong>
          </div>

          <div>
            <Label>หมายเหตุ</Label>
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
            >
              ยกเลิก
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "กำลังบันทึก..." : "บันทึก"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
