"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Paperclip, Plus, RotateCcw, Upload } from "lucide-react";
import type { CommissionType, PaymentMethod } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PAYMENT_METHOD_LABELS } from "@/lib/constants";
import { formatCurrency, formatDateISO, formatDateTH } from "@/lib/format";

interface PaymentRow {
  id: string;
  paymentCode: string;
  partnerCode: string;
  partnerName: string;
  totalAmount: number;
  paidAt: string;
  method: PaymentMethod;
  referenceNo: string | null;
  notes: string | null;
  recordedBy: string;
  allocations: Array<{
    id: string;
    projectCode: string;
    projectTitle: string;
    amount: number;
  }>;
  attachments: Array<{ id: string; fileName: string }>;
}

interface UnpaidComm {
  id: string;
  partnerId: string;
  projectCode: string;
  projectTitle: string;
  amount: number;
  paidAmount: number;
  remainingAmount: number;
}

interface PendingApprovalComm {
  id: string;
  partnerCode: string;
  partnerName: string;
  projectCode: string;
  projectTitle: string;
  commissionType: CommissionType;
  amount: number;
}

export function PaymentsClient({
  initialPayments,
  partners,
  unpaidCommissions,
  pendingApprovalCommissions = [],
}: {
  initialPayments: PaymentRow[];
  partners: Array<{ id: string; partnerCode: string; fullName: string }>;
  unpaidCommissions: UnpaidComm[];
  pendingApprovalCommissions?: PendingApprovalComm[];
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = React.useState(false);
  const [partnerId, setPartnerId] = React.useState(partners[0]?.id || "");
  const [paidAt, setPaidAt] = React.useState(formatDateISO(new Date()));
  const [method, setMethod] = React.useState<PaymentMethod>("BANK_TRANSFER");
  const [referenceNo, setReferenceNo] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [allocMap, setAllocMap] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [uploadPaymentId, setUploadPaymentId] = React.useState<string | null>(
    null
  );
  const [uploading, setUploading] = React.useState(false);

  // Void Payment confirmation modal (BUG-03)
  const [voidTarget, setVoidTarget] = React.useState<PaymentRow | null>(null);
  const [voiding, setVoiding] = React.useState(false);
  const [approvingId, setApprovingId] = React.useState<string | null>(null);

  const handleVoidPayment = async () => {
    if (!voidTarget) return;
    setVoiding(true);
    const res = await fetch(`/api/payments/${voidTarget.id}`, {
      method: "DELETE",
    });
    setVoiding(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      window.alert(d.error || "ยกเลิกรายการจ่ายเงินไม่สำเร็จ");
      return;
    }
    setVoidTarget(null);
    router.refresh();
  };

  const handleApproveCommission = async (commId: string) => {
    setApprovingId(commId);
    const res = await fetch(`/api/commissions/${commId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "UNPAID" }),
    });
    setApprovingId(null);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      window.alert(d.error || "อนุมัติรายการไม่สำเร็จ");
      return;
    }
    router.refresh();
  };

  const partnerUnpaid = React.useMemo(
    () =>
      unpaidCommissions.filter(
        (c) => c.partnerId === partnerId && c.remainingAmount > 0
      ),
    [unpaidCommissions, partnerId]
  );

  const totalToPay = Object.values(allocMap).reduce(
    (s, v) => s + (Number(v) || 0),
    0
  );

  const openModal = () => {
    setError(null);
    setAllocMap({});
    setReferenceNo("");
    setNotes("");
    setPaidAt(formatDateISO(new Date()));
    setModalOpen(true);
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const allocations = Object.entries(allocMap)
      .map(([commissionId, val]) => ({
        commissionId,
        amount: Number(val) || 0,
      }))
      .filter((a) => a.amount > 0);

    if (allocations.length === 0) {
      setError("กรุณากรอกจำนวนเงินที่ต้องการจ่ายอย่างน้อย 1 รายการ");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          partnerId,
          paidAt,
          method,
          referenceNo: referenceNo || null,
          notes: notes || null,
          allocations,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "บันทึกการจ่ายเงินไม่สำเร็จ");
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

  const handleUploadSlip = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadPaymentId) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("entityType", "PAYMENT");
    fd.append("entityId", uploadPaymentId);
    const res = await fetch("/api/attachments", { method: "POST", body: fd });
    setUploading(false);
    if (!res.ok) {
      const d = await res.json();
      window.alert(d.error || "อัปโหลดหลักฐานไม่สำเร็จ");
      return;
    }
    setUploadPaymentId(null);
    router.refresh();
  };

  const grandPaid = initialPayments.reduce((s, p) => s + p.totalAmount, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            การจ่ายเงินและรายงาน
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            บันทึกการจ่ายส่วนแบ่งการตลาด แนบสลิปหลักฐาน และ Export รายงาน Excel / PDF
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/admin/reports"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            รายงานสรุป / PDF
          </a>
          <a
            href="/api/reports/export"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Export Excel
          </a>
          <Button onClick={openModal}>
            <Plus className="h-4 w-4" />
            บันทึกการจ่ายส่วนแบ่งการตลาด
          </Button>
        </div>
      </div>

      <Card className="p-4">
        <p className="text-xs text-slate-500">
          ยอดจ่ายส่วนแบ่งการตลาดสะสมทั้งหมด
        </p>
        <p className="mt-1 text-2xl font-bold text-emerald-700">
          {formatCurrency(grandPaid, { withSymbol: true })}
        </p>
      </Card>

      {/* Pending Approval Commissions Queue (BUG-12) */}
      {pendingApprovalCommissions.length > 0 ? (
        <Card className="border-amber-200 bg-amber-50/40 p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-amber-950">
                รายการส่วนแบ่งการตลาดรออนุมัติ ({pendingApprovalCommissions.length} รายการ)
              </h2>
              <p className="text-xs text-amber-800/80">
                กดอนุมัติเพื่อเปลี่ยนสถานะเป็น &quot;รอจ่าย&quot; และเปิดให้บันทึกการจ่ายเงินได้
              </p>
            </div>
          </div>
          <div className="space-y-2">
            {pendingApprovalCommissions.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-white px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">
                    {c.partnerName}{" "}
                    <span className="font-mono text-slate-400">
                      ({c.partnerCode})
                    </span>
                  </p>
                  <p className="text-slate-600">
                    {c.projectTitle} ({c.projectCode}) •{" "}
                    <span className="font-semibold text-blue-700">
                      {formatCurrency(c.amount, { withSymbol: true })}
                    </span>
                  </p>
                </div>
                <Button
                  size="sm"
                  disabled={approvingId === c.id}
                  onClick={() => handleApproveCommission(c.id)}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {approvingId === c.id ? "กำลังอนุมัติ..." : "อนุมัติ (รอจ่าย)"}
                </Button>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3">เลขที่เอกสาร / วันที่</th>
                  <th className="whitespace-nowrap px-4 py-3">พาร์ทเนอร์</th>
                  <th className="whitespace-nowrap px-4 py-3">รายการโครงการที่จัดสรร</th>
                  <th className="whitespace-nowrap px-4 py-3">ช่องทาง / อ้างอิง</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">ยอดจ่าย (บาท)</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">หลักฐาน / จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {initialPayments.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-slate-400"
                    >
                      ยังไม่มีประวัติการจ่ายเงิน
                    </td>
                  </tr>
                ) : (
                  initialPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-semibold text-[#0F294A]">
                          {p.paymentCode}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatDateTH(p.paidAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-semibold text-slate-800">
                          {p.partnerName}
                        </p>
                        <p className="font-mono text-slate-400">
                          {p.partnerCode}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {p.allocations.map((a) => (
                          <p key={a.id}>
                            • {a.projectTitle} (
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
                        <div className="flex flex-col items-end gap-1">
                          {p.attachments.map((att) => (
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
                          ))}
                          <div className="flex items-center gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setUploadPaymentId(p.id)}
                            >
                              <Upload className="h-3 w-3" />
                              แนบสลิป
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setVoidTarget(p)}
                              className="border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                              title="ยกเลิกรายการจ่ายเงิน (Void)"
                            >
                              <RotateCcw className="h-3 w-3" />
                              ยกเลิก
                            </Button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Record Payment Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="บันทึกการจ่ายส่วนแบ่งการตลาด"
        description="เลือกพาร์ทเนอร์และระบุยอดเงินที่จะจัดสรรให้แต่ละรายการส่วนแบ่ง"
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          {error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label>พาร์ทเนอร์ผู้รับเงิน *</Label>
              <Select
                value={partnerId}
                onChange={(e) => {
                  setPartnerId(e.target.value);
                  setAllocMap({});
                }}
              >
                {partners.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.partnerCode} — {p.fullName}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>วันที่จ่ายเงิน</Label>
              <Input
                type="date"
                value={paidAt}
                onChange={(e) => setPaidAt(e.target.value)}
              />
            </div>
            <div>
              <Label>วิธีการชำระเงิน</Label>
              <Select
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              >
                {Object.entries(PAYMENT_METHOD_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>เลขอ้างอิงการโอน / สลิป</Label>
              <Input
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                placeholder="เช่น KBANK-20260301-001"
              />
            </div>
          </div>

          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-700">
              รายการส่วนแบ่งการตลาดที่ค้างจ่ายของพาร์ทเนอร์รายนี้ (
              {partnerUnpaid.length})
            </p>
            {partnerUnpaid.length === 0 ? (
              <p className="text-xs text-slate-400">
                ไม่มีรายการส่วนแบ่งการตลาดที่ค้างจ่ายสำหรับพาร์ทเนอร์รายนี้
              </p>
            ) : (
              <div className="space-y-2">
                {partnerUnpaid.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-800">
                        {c.projectTitle}
                      </p>
                      <p className="text-slate-500">
                        {c.projectCode} • คงเหลือ{" "}
                        <strong className="text-amber-700">
                          {formatCurrency(c.remainingAmount, {
                            withSymbol: true,
                          })}
                        </strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        max={c.remainingAmount}
                        placeholder="0"
                        className="w-28 text-right"
                        value={allocMap[c.id] || ""}
                        onChange={(e) =>
                          setAllocMap((prev) => ({
                            ...prev,
                            [c.id]: e.target.value,
                          }))
                        }
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setAllocMap((prev) => ({
                            ...prev,
                            [c.id]: String(c.remainingAmount),
                          }))
                        }
                      >
                        เต็มยอด
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-4 py-2.5 text-sm">
            <span className="font-medium text-emerald-900">ยอดจ่ายรวมครั้งนี้</span>
            <strong className="text-lg text-emerald-700">
              {formatCurrency(totalToPay, { withSymbol: true })}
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
            <Button type="submit" disabled={saving || totalToPay <= 0}>
              {saving ? "กำลังบันทึก..." : "ยืนยันการจ่ายเงิน"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Upload Slip Modal */}
      <Modal
        open={Boolean(uploadPaymentId)}
        onClose={() => setUploadPaymentId(null)}
        title="แนบหลักฐานการโอนเงิน / สลิป"
        maxWidthClass="max-w-md"
      >
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-sm font-medium text-slate-600 hover:bg-slate-100">
          <Upload className="h-4 w-4" />
          <span>{uploading ? "กำลังอัปโหลด..." : "เลือกไฟล์สลิป (JPG, PNG, PDF)"}</span>
          <input
            type="file"
            className="hidden"
            disabled={uploading}
            onChange={handleUploadSlip}
          />
        </label>
      </Modal>
      {/* Void Payment Confirmation Modal (BUG-03) */}
      <Modal
        open={Boolean(voidTarget)}
        onClose={() => setVoidTarget(null)}
        title="ยืนยันการยกเลิกรายการจ่ายเงิน (Void)"
        description="ระบบจะคืนยอดคงเหลือกลับไปยังรายการส่วนแบ่งการตลาดทั้งหมดในเอกสารนี้โดยอัตโนมัติ"
        maxWidthClass="max-w-md"
      >
        {voidTarget ? (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900">
              <p className="font-bold">
                เลขที่เอกสาร: {voidTarget.paymentCode}
              </p>
              <p className="mt-1">
                พาร์ทเนอร์: {voidTarget.partnerName} ({voidTarget.partnerCode})
              </p>
              <p className="mt-1 font-semibold">
                ยอดเงินที่จะยกเลิก:{" "}
                {formatCurrency(voidTarget.totalAmount, { withSymbol: true })}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setVoidTarget(null)}
              >
                ปิด
              </Button>
              <Button
                type="button"
                disabled={voiding}
                onClick={handleVoidPayment}
                className="bg-rose-600 hover:bg-rose-700"
              >
                {voiding ? "กำลังยกเลิก..." : "ยืนยันยกเลิก (Void)"}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
