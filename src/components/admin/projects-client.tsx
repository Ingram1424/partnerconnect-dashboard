"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Edit2, Paperclip, Plus, Search, Trash2, Upload } from "lucide-react";
import type { CommissionStatus, ProjectStatus } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { PROJECT_STATUS_COLORS, PROJECT_STATUS_LABELS } from "@/lib/constants";
import { formatCurrency, formatDateISO, formatDateTH } from "@/lib/format";

interface ProjectRow {
  id: string;
  projectCode: string;
  title: string;
  description: string | null;
  locationId: string;
  locationName: string;
  locationAreaId: string | null;
  locationAreaLabel: string | null;
  referredByPartnerId: string;
  referredByPartner: { id: string; partnerCode: string; fullName: string };
  projectValue: number;
  startDate: string | null;
  endDate: string | null;
  status: ProjectStatus;
  notes: string | null;
  commissions: Array<{
    id: string;
    partnerName: string;
    amount: number;
    paidAmount: number;
    status: CommissionStatus;
  }>;
  attachments: Array<{ id: string; fileName: string; fileSize: number }>;
}

export function ProjectsClient({
  initialProjects,
  locations,
  partners,
}: {
  initialProjects: ProjectRow[];
  locations: Array<{
    id: string;
    name: string;
    referredByPartnerId: string;
    areas: Array<{ id: string; label: string }>;
  }>;
  partners: Array<{ id: string; partnerCode: string; fullName: string }>;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("ALL");

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ProjectRow | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [locationId, setLocationId] = React.useState(locations[0]?.id || "");
  const [locationAreaId, setLocationAreaId] = React.useState("");
  const [referredByPartnerId, setReferredByPartnerId] = React.useState(
    partners[0]?.id || ""
  );
  const [projectValue, setProjectValue] = React.useState("0");
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const [status, setStatus] = React.useState<ProjectStatus>("REFERRED");
  const [notes, setNotes] = React.useState("");
  const [initialCommAmount, setInitialCommAmount] = React.useState("");

  // Attachment Modal
  const [attachTarget, setAttachTarget] = React.useState<ProjectRow | null>(null);
  const [uploading, setUploading] = React.useState(false);

  const selectedLocation = locations.find((l) => l.id === locationId);

  const openCreate = () => {
    setEditing(null);
    setError(null);
    setTitle("");
    setDescription("");
    const firstLoc = locations[0];
    setLocationId(firstLoc?.id || "");
    setLocationAreaId(firstLoc?.areas[0]?.id || "");
    setReferredByPartnerId(firstLoc?.referredByPartnerId || partners[0]?.id || "");
    setProjectValue("0");
    setStartDate(formatDateISO(new Date()));
    setEndDate("");
    setStatus("REFERRED");
    setNotes("");
    setInitialCommAmount("");
    setModalOpen(true);
  };

  const openEdit = (p: ProjectRow) => {
    setEditing(p);
    setError(null);
    setTitle(p.title);
    setDescription(p.description || "");
    setLocationId(p.locationId);
    setLocationAreaId(p.locationAreaId || "");
    setReferredByPartnerId(p.referredByPartnerId);
    setProjectValue(String(p.projectValue));
    setStartDate(formatDateISO(p.startDate));
    setEndDate(formatDateISO(p.endDate));
    setStatus(p.status);
    setNotes(p.notes || "");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const valNum = Number(projectValue) || 0;
      const commNum = Number(initialCommAmount);
      const payload = editing
        ? {
            title,
            description: description || null,
            locationId,
            locationAreaId: locationAreaId || null,
            referredByPartnerId,
            projectValue: valNum,
            startDate: startDate || null,
            endDate: endDate || null,
            status,
            notes: notes || null,
          }
        : {
            title,
            description: description || null,
            locationId,
            locationAreaId: locationAreaId || null,
            referredByPartnerId,
            projectValue: valNum,
            startDate: startDate || null,
            endDate: endDate || null,
            status,
            notes: notes || null,
            ...(commNum > 0
              ? {
                  commissions: [
                    {
                      partnerId: referredByPartnerId,
                      commissionType: "DIRECT",
                      calcMethod: "FIXED",
                      amount: commNum,
                      status: "UNPAID",
                    },
                  ],
                }
              : {}),
          };

      const res = await fetch(
        editing ? `/api/projects/${editing.id}` : "/api/projects",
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

  const handleDelete = async (p: ProjectRow) => {
    if (!window.confirm(`ยืนยันการลบโครงการ "${p.title}"?`)) return;
    const res = await fetch(`/api/projects/${p.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      window.alert(data.error || "ไม่สามารถลบโครงการได้");
      return;
    }
    router.refresh();
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !attachTarget) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("entityType", "PROJECT");
    fd.append("entityId", attachTarget.id);
    const res = await fetch("/api/attachments", { method: "POST", body: fd });
    setUploading(false);
    if (!res.ok) {
      const d = await res.json();
      window.alert(d.error || "อัปโหลดไม่สำเร็จ");
      return;
    }
    setAttachTarget(null);
    router.refresh();
  };

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialProjects.filter((p) => {
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.projectCode.toLowerCase().includes(q) ||
        p.locationName.toLowerCase().includes(q) ||
        p.referredByPartner.fullName.toLowerCase().includes(q)
      );
    });
  }, [initialProjects, query, statusFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">จัดการโครงการ</h1>
          <p className="mt-1 text-sm text-slate-500">
            บันทึกรายการงาน มูลค่างาน สถานะโครงการ เอกสารแนบ และตรวจสอบส่วนแบ่งการตลาด
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          เพิ่มโครงการใหม่
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="ค้นหาชื่อโครงการ, รหัส, สถานที่..."
              className="pl-8"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Select
            className="w-44"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">ทุกสถานะโครงการ</option>
            {Object.entries(PROJECT_STATUS_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </Select>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">รหัส / โครงการ</th>
                  <th className="px-4 py-3">สถานที่ / พื้นที่</th>
                  <th className="px-4 py-3">ผู้แนะนำ</th>
                  <th className="px-4 py-3 text-right">มูลค่างาน</th>
                  <th className="px-4 py-3 text-right">ส่วนแบ่งรวม</th>
                  <th className="px-4 py-3 text-center">สถานะ</th>
                  <th className="px-4 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => {
                  const totalComm = p.commissions.reduce(
                    (s, c) => s + c.amount,
                    0
                  );
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{p.title}</p>
                        <p className="font-mono text-xs text-slate-400">
                          {p.projectCode}
                          {p.startDate ? ` • เริ่ม ${formatDateTH(p.startDate)}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        <p className="font-medium">{p.locationName}</p>
                        {p.locationAreaLabel ? (
                          <p className="text-slate-500">{p.locationAreaLabel}</p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium text-slate-800">
                          {p.referredByPartner.fullName}
                        </p>
                        <p className="font-mono text-slate-400">
                          {p.referredByPartner.partnerCode}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        {formatCurrency(p.projectValue, { withSymbol: true })}
                      </td>
                      <td className="px-4 py-3 text-right text-xs">
                        <p className="font-semibold text-blue-700">
                          {formatCurrency(totalComm, { withSymbol: true })}
                        </p>
                        <p className="text-slate-400">
                          {p.commissions.length} ผู้รับ
                        </p>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge className={PROJECT_STATUS_COLORS[p.status]}>
                          {PROJECT_STATUS_LABELS[p.status]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setAttachTarget(p)}
                            title="เอกสารแนบ"
                          >
                            <Paperclip className="h-3.5 w-3.5" />
                            <span>{p.attachments.length}</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEdit(p)}
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDelete(p)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Create/Edit Project Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `แก้ไขโครงการ (${editing.projectCode})` : "เพิ่มโครงการใหม่"}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          ) : null}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label>ชื่อโครงการหรือรายการงาน *</Label>
              <Input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="เช่น ล้างแอร์, ซ่อมเครื่องปรับอากาศ, ติดตั้ง Chiller"
              />
            </div>
            <div>
              <Label>สถานที่ *</Label>
              <Select
                required
                value={locationId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setLocationId(nextId);
                  const found = locations.find((l) => l.id === nextId);
                  setLocationAreaId(found?.areas[0]?.id || "");
                  if (found) setReferredByPartnerId(found.referredByPartnerId);
                }}
              >
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>อาคาร / ชั้น / พื้นที่</Label>
              <Select
                value={locationAreaId}
                onChange={(e) => setLocationAreaId(e.target.value)}
              >
                <option value="">— ไม่ระบุพื้นที่ย่อย —</option>
                {(selectedLocation?.areas || []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>พาร์ทเนอร์ผู้แนะนำ *</Label>
              <Select
                required
                value={referredByPartnerId}
                onChange={(e) => setReferredByPartnerId(e.target.value)}
              >
                {partners.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.partnerCode} — {p.fullName}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>มูลค่างาน (บาท) *</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                required
                value={projectValue}
                onChange={(e) => setProjectValue(e.target.value)}
              />
            </div>
            <div>
              <Label>วันที่เริ่มงาน</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <Label>วันที่เสร็จสิ้น</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div>
              <Label>สถานะโครงการ *</Label>
              <Select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              >
                {Object.entries(PROJECT_STATUS_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
            {!editing ? (
              <div>
                <Label>ส่วนแบ่งเบื้องต้นให้ผู้แนะนำ (บาท — ไม่บังคับ)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="เพิ่มผู้รับหลายคนได้ในเมนูส่วนแบ่งการตลาด"
                  value={initialCommAmount}
                  onChange={(e) => setInitialCommAmount(e.target.value)}
                />
              </div>
            ) : null}
          </div>
          <div>
            <Label>รายละเอียดงาน</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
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
              {saving ? "กำลังบันทึก..." : "บันทึกโครงการ"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Attachments Modal */}
      <Modal
        open={Boolean(attachTarget)}
        onClose={() => setAttachTarget(null)}
        title={`เอกสารแนบ: ${attachTarget?.title ?? ""}`}
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-sm font-medium text-slate-600 hover:bg-slate-100">
            <Upload className="h-4 w-4" />
            <span>{uploading ? "กำลังอัปโหลด..." : "คลิกเพื่อเลือกไฟล์แนบ (PDF, รูปภาพ, Excel, Word)"}</span>
            <input
              type="file"
              className="hidden"
              disabled={uploading}
              onChange={handleUpload}
            />
          </label>
          <div className="space-y-2">
            {(attachTarget?.attachments || []).length === 0 ? (
              <p className="text-center text-xs text-slate-400">
                ยังไม่มีเอกสารแนบในโครงการนี้
              </p>
            ) : (
              attachTarget?.attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs"
                >
                  <a
                    href={`/api/attachments/${att.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-blue-700 hover:underline"
                  >
                    {att.fileName}
                  </a>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/attachments/${att.id}`, {
                        method: "DELETE",
                      });
                      setAttachTarget(null);
                      router.refresh();
                    }}
                    className="text-rose-600 hover:underline cursor-pointer"
                  >
                    ลบ
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
