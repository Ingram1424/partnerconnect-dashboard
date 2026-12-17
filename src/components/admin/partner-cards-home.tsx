"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  Check,
  Copy,
  Edit2,
  GitFork,
  Mail,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Share2,
  Trash2,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { formatCurrency } from "@/lib/format";

export interface PartnerCardItem {
  id: string;
  userId: string;
  username: string;
  initialPassword: string | null;
  partnerCode: string;
  fullName: string;
  avatarUrl: string | null;
  company: string | null;
  position: string | null;
  partnerTier: string;
  level: number;
  phone: string | null;
  email: string | null;
  parentPartnerId: string | null;
  parentPartner: { id: string; partnerCode: string; fullName: string } | null;
  status: "ACTIVE" | "SUSPENDED";
  locationsCount: number;
  projectsCount: number;
  subPartnersCount: number;
  totalProjectValue: number;
  totalCommission: number;
}

function generateEasyPassword() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function PartnerCardsHome({
  partners,
  suggestedCode,
  suggestedUsername,
}: {
  partners: PartnerCardItem[];
  suggestedCode: string;
  suggestedUsername: string;
}) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [uploadingId, setUploadingId] = React.useState<string | null>(null);

  // Add / Edit Modal
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<PartnerCardItem | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [partnerCode, setPartnerCode] = React.useState(suggestedCode);
  const [fullName, setFullName] = React.useState("");
  const [position, setPosition] = React.useState("");
  const [company, setCompany] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [parentPartnerId, setParentPartnerId] = React.useState("");
  const [username, setUsername] = React.useState(suggestedUsername);
  const [password, setPassword] = React.useState("");
  const [resetPasswordInput, setResetPasswordInput] = React.useState("");
  const [copiedCreds, setCopiedCreds] = React.useState(false);
  const [avatarFile, setAvatarFile] = React.useState<File | null>(null);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return partners;
    return partners.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.partnerCode.toLowerCase().includes(q) ||
        (p.phone || "").toLowerCase().includes(q) ||
        (p.email || "").toLowerCase().includes(q) ||
        (p.company || "").toLowerCase().includes(q) ||
        (p.position || "").toLowerCase().includes(q)
    );
  }, [partners, search]);

  const openCreate = () => {
    setEditing(null);
    setError(null);
    setPartnerCode(suggestedCode);
    setFullName("");
    setPosition("");
    setCompany("");
    setPhone("");
    setEmail("");
    setParentPartnerId("");
    setUsername(suggestedUsername);
    setPassword(generateEasyPassword());
    setCopiedCreds(false);
    setAvatarFile(null);
    setModalOpen(true);
  };

  const openEdit = (p: PartnerCardItem) => {
    setEditing(p);
    setError(null);
    setPartnerCode(p.partnerCode);
    setFullName(p.fullName);
    setPosition(p.position || "");
    setCompany(p.company || "");
    setPhone(p.phone || "");
    setEmail(p.email || "");
    setParentPartnerId(p.parentPartnerId || "");
    setResetPasswordInput("");
    setCopiedCreds(false);
    setAvatarFile(null);
    setModalOpen(true);
  };

  const handleUploadAvatarDirect = async (partnerId: string, file: File) => {
    setUploadingId(partnerId);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`/api/partners/${partnerId}/avatar`, {
      method: "POST",
      body: fd,
    });
    setUploadingId(null);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      window.alert(d.error || "อัปโหลดรูปโปรไฟล์ไม่สำเร็จ");
      return;
    }
    router.refresh();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const payload = editing
        ? {
            partnerCode,
            fullName,
            position: position || null,
            company: company || null,
            phone: phone || null,
            email: email || "",
            parentPartnerId: parentPartnerId || null,
          }
        : {
            partnerCode,
            fullName,
            position: position || null,
            company: company || null,
            phone: phone || null,
            email: email || "",
            parentPartnerId: parentPartnerId || null,
            username,
            password,
          };

      const res = await fetch(
        editing ? `/api/partners/${editing.id}` : "/api/partners",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "บันทึกข้อมูลไม่สำเร็จ");
        setSaving(false);
        return;
      }

      const targetId = editing ? editing.id : data.partner?.id;
      if (editing && resetPasswordInput.trim().length >= 6) {
        await fetch(`/api/users/${editing.userId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ newPassword: resetPasswordInput.trim() }),
        });
      }
      if (avatarFile && targetId) {
        const fd = new FormData();
        fd.append("file", avatarFile);
        await fetch(`/api/partners/${targetId}/avatar`, {
          method: "POST",
          body: fd,
        });
      }

      setModalOpen(false);
      router.refresh();
    } catch {
      setError("เกิดข้อผิดพลาดในการเชื่อมต่อ");
    } finally {
      setSaving(false);
    }
  };

  const handleShareLink = async (p: PartnerCardItem) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/p/${p.partnerCode}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(p.id);
    setTimeout(() => setCopiedId(null), 2200);
  };

  const handleDeletePartner = async (p: PartnerCardItem) => {
    const ok = window.confirm(
      `ยืนยันการลบพาร์ทเนอร์ "${p.fullName}" (${p.partnerCode}) และข้อมูลสถานที่/โครงการ/ส่วนแบ่งที่ผูกอยู่ทั้งหมด?\n\nการลบนี้ไม่สามารถย้อนกลับได้`
    );
    if (!ok) return;
    const res = await fetch(`/api/partners/${p.id}?force=true`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      window.alert(d.error || "ลบพาร์ทเนอร์ไม่สำเร็จ");
      return;
    }
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Clean Header with Search + Add Button */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              รายชื่อพาร์ทเนอร์
            </h1>
            <span className="rounded-full bg-[#0F294A]/10 px-2.5 py-0.5 text-xs font-semibold text-[#0F294A]">
              {filtered.length} คน
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            คลิกที่การ์ดพาร์ทเนอร์เพื่อดูผังสถานที่ โครงการ ส่วนแบ่ง และเครือข่าย หรือกดแชร์ลิงก์ให้พาร์ทเนอร์
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="ค้นหาชื่อ, เบอร์, อีเมล..."
              className="pl-9 bg-white"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            เพิ่มพาร์ทเนอร์
          </Button>
        </div>
      </div>

      {/* 3-5 Partner Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <Users className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-600">
            ไม่พบรายชื่อพาร์ทเนอร์ที่ค้นหา
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-lg"
            >
              {/* Subtle Executive Cover Strip */}
              <div className="h-14 bg-gradient-to-r from-[#0B1E38] via-[#12325B] to-[#1E4E8C]" />

              {/* Edit & Delete shortcuts top-right */}
              <div className="absolute right-3 top-3 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  title="แก้ไขข้อมูลพาร์ทเนอร์"
                  className="rounded-lg bg-white/15 p-1.5 text-white/90 backdrop-blur-xs transition hover:bg-white/25 hover:text-white cursor-pointer"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeletePartner(p)}
                  title="ลบพาร์ทเนอร์นี้"
                  className="rounded-lg bg-rose-500/25 p-1.5 text-rose-100 backdrop-blur-xs transition hover:bg-rose-600 hover:text-white cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-1 flex-col px-5 pb-5">
                {/* Profile Photo (clickable to upload) */}
                <div className="-mt-10 flex flex-col items-center text-center">
                  <label
                    className="relative cursor-pointer"
                    title="คลิกเพื่อเปลี่ยนรูปโปรไฟล์"
                  >
                    {p.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.avatarUrl}
                        alt={p.fullName}
                        className="h-20 w-20 rounded-full border-4 border-white bg-white object-cover shadow-md"
                      />
                    ) : (
                      <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-[#0F294A] to-[#2563EB] text-xl font-bold text-white shadow-md">
                        {p.fullName.slice(0, 2)}
                      </div>
                    )}
                    <span className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-slate-800 text-white shadow-xs transition group-hover:bg-blue-600">
                      <Camera className="h-3.5 w-3.5" />
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingId === p.id}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadAvatarDirect(p.id, f);
                      }}
                    />
                  </label>

                  <span className="mt-2.5 rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                    {p.partnerCode} • Lv.{p.level}
                  </span>

                  <Link
                    href={`/partner?previewPartnerId=${p.id}`}
                    className="mt-2 line-clamp-1 text-base font-bold text-slate-900 hover:text-[#0F294A] hover:underline"
                  >
                    {p.fullName}
                  </Link>
                  <p className="line-clamp-1 text-xs text-slate-500">
                    {p.position || p.company || p.partnerTier}
                  </p>
                </div>

                {/* Contact Info */}
                <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{p.phone || "ไม่ระบุเบอร์โทร"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{p.email || "ไม่ระบุอีเมล"}</span>
                  </div>
                </div>

                {/* Mini Metrics */}
                <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 px-3 py-2 text-center text-[11px]">
                  <div>
                    <p className="font-bold text-[#0F294A]">
                      {p.locationsCount} สถานที่
                    </p>
                    <p className="text-slate-400">{p.projectsCount} งาน</p>
                  </div>
                  <div className="border-l border-slate-200">
                    <p className="font-bold text-blue-700">
                      {formatCurrency(p.totalCommission, { withSymbol: true })}
                    </p>
                    <p className="text-slate-400">เครือข่าย {p.subPartnersCount}</p>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-auto flex gap-2 pt-4">
                  <Link
                    href={`/partner?previewPartnerId=${p.id}`}
                    className="flex-1"
                  >
                    <Button variant="default" size="sm" className="w-full rounded-xl text-xs">
                      <MapPin className="h-3.5 w-3.5" />
                      ดูผังงาน
                    </Button>
                  </Link>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleShareLink(p)}
                    title="แชร์ลิงก์ให้พาร์ทเนอร์สำหรับเข้าดูและสร้างเครือข่าย"
                    className="shrink-0 rounded-xl text-xs"
                  >
                    {copiedId === p.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-700">คัดลอกแล้ว</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5" />
                        <span>แชร์ลิงก์</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Partner Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editing
            ? `แก้ไขข้อมูลพาร์ทเนอร์ (${editing.partnerCode})`
            : "เพิ่มพาร์ทเนอร์ใหม่"
        }
        description="กรอกข้อมูลรูปโปรไฟล์ ชื่อ เบอร์โทร อีเมล ตำแหน่ง และบัญชีเข้าใช้งาน"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label>รหัสพาร์ทเนอร์ *</Label>
              <Input
                required
                value={partnerCode}
                onChange={(e) => setPartnerCode(e.target.value)}
              />
            </div>
            <div>
              <Label>ชื่อ–นามสกุล *</Label>
              <Input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="เช่น สมชาย วัฒนากุล"
              />
            </div>
            <div>
              <Label>ตำแหน่ง</Label>
              <Input
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                placeholder="เช่น ผู้จัดการอาคาร"
              />
            </div>
            <div>
              <Label>บริษัท / หน่วยงาน</Label>
              <Input
                value={company}
                onChange={(e) => setCompany(e.target.value)}
              />
            </div>
            <div>
              <Label>เบอร์โทรศัพท์</Label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="08x-xxx-xxxx"
              />
            </div>
            <div>
              <Label>อีเมล</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
              />
            </div>
            <div className="sm:col-span-2">
              <Label>รูปโปรไฟล์ (อัปโหลดรูป JPG / PNG)</Label>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>พาร์ทเนอร์ต้นสาย (ถ้าเป็นพาร์ทเนอร์ย่อยในเครือข่าย)</Label>
              <Select
                value={parentPartnerId}
                onChange={(e) => setParentPartnerId(e.target.value)}
              >
                <option value="">— พาร์ทเนอร์หลัก (Level 1) —</option>
                {partners
                  .filter((p) => p.id !== editing?.id)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.partnerCode} — {p.fullName} (Lv.{p.level})
                    </option>
                  ))}
              </Select>
            </div>
          </div>

          {!editing ? (
            <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#0F294A]">
                  <GitFork className="h-3.5 w-3.5" />
                  บัญชีสำหรับให้พาร์ทเนอร์เข้าสู่ระบบ (ตั้งรหัสใหม่เองได้ภายหลัง)
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(
                      `Username: ${username}\nPassword: ${password}`
                    );
                    setCopiedCreds(true);
                    setTimeout(() => setCopiedCreds(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[11px] font-medium text-slate-700 shadow-2xs ring-1 ring-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  {copiedCreds ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600" />
                      คัดลอกแล้ว
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      คัดลอกบัญชี
                    </>
                  )}
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Label>Username (รันอัตโนมัติ) *</Label>
                  <Input
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="เช่น cpe01"
                  />
                </div>
                <div>
                  <Label>รหัสผ่านเริ่มต้น (สุ่มให้อัตโนมัติ) *</Label>
                  <div className="flex gap-1.5">
                    <Input
                      required
                      minLength={6}
                      type="text"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="ตัวเลข 6 หลัก"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => setPassword(generateEasyPassword())}
                      title="สุ่มรหัสผ่านใหม่"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#0F294A]">
                  <GitFork className="h-3.5 w-3.5" />
                  บัญชีเข้าสู่ระบบของพาร์ทเนอร์นี้
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    const pwToCopy =
                      resetPasswordInput.trim() ||
                      editing.initialPassword ||
                      "(ยังไม่ได้ตั้งรหัสใหม่)";
                    await navigator.clipboard.writeText(
                      `Username: ${editing.username}\nPassword: ${pwToCopy}`
                    );
                    setCopiedCreds(true);
                    setTimeout(() => setCopiedCreds(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[11px] font-medium text-slate-700 shadow-2xs ring-1 ring-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  {copiedCreds ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600" />
                      คัดลอกแล้ว
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      คัดลอกบัญชี
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Label>Username</Label>
                  <Input readOnly value={editing.username} className="bg-white/80 font-mono" />
                </div>
                <div>
                  <Label>รหัสผ่านที่บันทึกไว้</Label>
                  <Input
                    readOnly
                    value={
                      editing.initialPassword ||
                      "พาร์ทเนอร์เปลี่ยนเองแล้ว / สร้างก่อนอัปเดต"
                    }
                    className="bg-white/80 font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <Label>ตั้ง / สุ่มรหัสผ่านใหม่ (เว้นว่างหากไม่เปลี่ยน)</Label>
                <div className="flex gap-1.5">
                  <Input
                    minLength={6}
                    type="text"
                    value={resetPasswordInput}
                    onChange={(e) => setResetPasswordInput(e.target.value)}
                    placeholder="กรอกรหัสใหม่ หรือกดสุ่ม 6 หลัก"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setResetPasswordInput(generateEasyPassword())}
                    title="สุ่มรหัสผ่าน 6 หลัก"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
            >
              ยกเลิก
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "กำลังบันทึก..." : editing ? "บันทึกการแก้ไข" : "สร้างพาร์ทเนอร์"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
