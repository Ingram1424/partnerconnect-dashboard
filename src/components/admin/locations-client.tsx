"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Edit2, MapPin, Plus, Search, Trash2 } from "lucide-react";
import type { LocationType } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { LOCATION_TYPE_LABELS } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";

interface LocationRow {
  id: string;
  name: string;
  type: LocationType;
  address: string | null;
  province: string | null;
  contactName: string | null;
  contactPhone: string | null;
  notes: string | null;
  referredByPartnerId: string;
  referredByPartner: { id: string; partnerCode: string; fullName: string };
  areasCount: number;
  projectsCount: number;
  totalProjectValue: number;
}

export function LocationsClient({
  initialLocations,
  partners,
}: {
  initialLocations: LocationRow[];
  partners: Array<{ id: string; partnerCode: string; fullName: string }>;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState("ALL");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<LocationRow | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [name, setName] = React.useState("");
  const [type, setType] = React.useState<LocationType>("HOSPITAL");
  const [address, setAddress] = React.useState("");
  const [province, setProvince] = React.useState("กรุงเทพมหานคร");
  const [contactName, setContactName] = React.useState("");
  const [contactPhone, setContactPhone] = React.useState("");
  const [referredByPartnerId, setReferredByPartnerId] = React.useState(
    partners[0]?.id || ""
  );
  const [notes, setNotes] = React.useState("");
  const [initialAreaLabels, setInitialAreaLabels] = React.useState("ชั้น 1");

  const openCreate = () => {
    setEditing(null);
    setError(null);
    setName("");
    setType("HOSPITAL");
    setAddress("");
    setProvince("กรุงเทพมหานคร");
    setContactName("");
    setContactPhone("");
    setReferredByPartnerId(partners[0]?.id || "");
    setNotes("");
    setInitialAreaLabels("ชั้น 1");
    setModalOpen(true);
  };

  const openEdit = (loc: LocationRow) => {
    setEditing(loc);
    setError(null);
    setName(loc.name);
    setType(loc.type);
    setAddress(loc.address || "");
    setProvince(loc.province || "");
    setContactName(loc.contactName || "");
    setContactPhone(loc.contactPhone || "");
    setReferredByPartnerId(loc.referredByPartnerId);
    setNotes(loc.notes || "");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = editing
        ? {
            name,
            type,
            address: address || null,
            province: province || null,
            contactName: contactName || null,
            contactPhone: contactPhone || null,
            referredByPartnerId,
            notes: notes || null,
          }
        : {
            name,
            type,
            address: address || null,
            province: province || null,
            contactName: contactName || null,
            contactPhone: contactPhone || null,
            referredByPartnerId,
            notes: notes || null,
            initialAreas: initialAreaLabels
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
              .map((label) => ({ label })),
          };

      const res = await fetch(
        editing ? `/api/locations/${editing.id}` : "/api/locations",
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

  const handleDelete = async (loc: LocationRow) => {
    if (!window.confirm(`ยืนยันการลบสถานที่ "${loc.name}"?`)) return;
    const res = await fetch(`/api/locations/${loc.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      window.alert(data.error || "ไม่สามารถลบสถานที่ได้");
      return;
    }
    router.refresh();
  };

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialLocations.filter((l) => {
      if (typeFilter !== "ALL" && l.type !== typeFilter) return false;
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        (l.province || "").toLowerCase().includes(q) ||
        l.referredByPartner.fullName.toLowerCase().includes(q)
      );
    });
  }, [initialLocations, query, typeFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">จัดการสถานที่</h1>
          <p className="mt-1 text-sm text-slate-500">
            คลิกชื่อสถานที่เพื่อจัดการอาคาร ชั้น พื้นที่ และดูสรุปรายการงานแยกตามพื้นที่
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          เพิ่มสถานที่ใหม่
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="ค้นหาชื่อสถานที่, จังหวัด, พาร์ทเนอร์..."
              className="pl-8"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Select
            className="w-44"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="ALL">ทุกประเภทสถานที่</option>
            {Object.entries(LOCATION_TYPE_LABELS).map(([k, label]) => (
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
                  <th className="px-4 py-3">ชื่อสถานที่</th>
                  <th className="px-4 py-3">ประเภท / จังหวัด</th>
                  <th className="px-4 py-3">พาร์ทเนอร์ผู้แนะนำ</th>
                  <th className="px-4 py-3 text-center">พื้นที่ / โครงการ</th>
                  <th className="px-4 py-3 text-right">มูลค่างานรวม</th>
                  <th className="px-4 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((loc) => (
                  <tr key={loc.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/locations/${loc.id}`}
                        className="flex items-center gap-2 font-semibold text-[#0F294A] hover:underline"
                      >
                        <Building2 className="h-4 w-4 shrink-0 text-blue-600" />
                        {loc.name}
                      </Link>
                      {loc.address ? (
                        <p className="mt-0.5 text-xs text-slate-500">
                          {loc.address}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="inline-block rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                        {LOCATION_TYPE_LABELS[loc.type]}
                      </span>
                      <p className="mt-0.5 text-slate-500">
                        {loc.province || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <Link
                        href={`/admin/partners/${loc.referredByPartner.id}`}
                        className="font-medium text-slate-800 hover:underline"
                      >
                        {loc.referredByPartner.fullName}
                      </Link>
                      <p className="font-mono text-slate-400">
                        {loc.referredByPartner.partnerCode}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-center text-xs text-slate-700">
                      {loc.areasCount} พื้นที่ / {loc.projectsCount} โครงการ
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {formatCurrency(loc.totalProjectValue, { withSymbol: true })}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Link href={`/admin/locations/${loc.id}`}>
                          <Button size="sm" variant="outline">
                            <MapPin className="h-3.5 w-3.5" />
                            ดูพื้นที่/งาน
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEdit(loc)}
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDelete(loc)}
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
        title={editing ? "แก้ไขข้อมูลสถานที่" : "เพิ่มสถานที่ใหม่"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          ) : null}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label>ชื่อสถานที่ *</Label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="เช่น โรงพยาบาล A, คอนโดมิเนียม เดอะ ไพรม์"
              />
            </div>
            <div>
              <Label>ประเภทสถานที่ *</Label>
              <Select
                value={type}
                onChange={(e) => setType(e.target.value as LocationType)}
              >
                {Object.entries(LOCATION_TYPE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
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
              <Label>จังหวัด</Label>
              <Input
                value={province}
                onChange={(e) => setProvince(e.target.value)}
              />
            </div>
            <div>
              <Label>ผู้ติดต่อหน้างาน</Label>
              <Input
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
              />
            </div>
            <div>
              <Label>เบอร์ติดต่อ</Label>
              <Input
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
              />
            </div>
            <div>
              <Label>ที่อยู่</Label>
              <Input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
            {!editing ? (
              <div className="sm:col-span-2">
                <Label>พื้นที่ย่อยเริ่มต้น (คั่นด้วยจุลภาค เช่น ชั้น 1, ชั้น 2, อาคาร B — ชั้น 3)</Label>
                <Input
                  value={initialAreaLabels}
                  onChange={(e) => setInitialAreaLabels(e.target.value)}
                />
              </div>
            ) : null}
          </div>
          <div>
            <Label>หมายเหตุ</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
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
