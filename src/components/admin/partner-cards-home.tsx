"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  Check,
  CheckCircle2,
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
  UserPlus,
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
  subPartners: Array<{
    id: string;
    partnerCode: string;
    fullName: string;
    level: number;
  }>;
  status: "ACTIVE" | "SUSPENDED";
  locationsCount: number;
  projectsCount: number;
  subPartnersCount: number;
  totalProjectValue: number;
  totalCommission: number;
}

function generateEasyPassword() {
  const letters = "abcdefghjkmnpqrstuvwxyz";
  const digits = "23456789";
  let out = "";
  for (let i = 0; i < 4; i++) {
    out += letters[Math.floor(Math.random() * letters.length)];
  }
  for (let i = 0; i < 4; i++) {
    out += digits[Math.floor(Math.random() * digits.length)];
  }
  return out;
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
  const [viewMode, setViewMode] = React.useState<"root" | "all">("root");
  const [search, setSearch] = React.useState("");
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [uploadingId, setUploadingId] = React.useState<string | null>(null);

  // Add / Edit Modal
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<PartnerCardItem | null>(null);
  const [lockedParent, setLockedParent] = React.useState<{
    id: string;
    partnerCode: string;
    fullName: string;
  } | null>(null);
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

  // Post-Create "Ready to send via LINE" summary modal
  const [createdSummary, setCreatedSummary] = React.useState<{
    fullName: string;
    partnerCode: string;
    username: string;
    password: string;
    parentName: string | null;
  } | null>(null);
  const [copiedSummary, setCopiedSummary] = React.useState(false);

  // Custom Cascade Delete Confirmation Modal (BUG-20)
  const [deleteTarget, setDeleteTarget] =
    React.useState<PartnerCardItem | null>(null);
  const [deleteConfirmCode, setDeleteConfirmCode] = React.useState("");
  const [deleting, setDeleting] = React.useState(false);

  // Compute all descendant IDs of the currently edited partner to prevent cycle selection (BUG-14)
  const excludedParentIds = React.useMemo(() => {
    if (!editing) return new Set<string>();
    const excluded = new Set<string>([editing.id]);
    let added = true;
    while (added) {
      added = false;
      for (const p of partners) {
        if (p.parentPartnerId && excluded.has(p.parentPartnerId) && !excluded.has(p.id)) {
          excluded.add(p.id);
          added = true;
        }
      }
    }
    return excluded;
  }, [editing, partners]);

  const rootPartnersCount = React.useMemo(
    () => partners.filter((p) => !p.parentPartnerId || p.level === 1).length,
    [partners]
  );

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return partners.filter((p) => {
      if (viewMode === "root" && !q) {
        if (p.parentPartnerId && p.level > 1) return false;
      }
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.partnerCode.toLowerCase().includes(q) ||
        p.username.toLowerCase().includes(q) ||
        (p.phone || "").toLowerCase().includes(q) ||
        (p.email || "").toLowerCase().includes(q) ||
        (p.company || "").toLowerCase().includes(q) ||
        (p.position || "").toLowerCase().includes(q)
      );
    });
  }, [partners, search, viewMode]);

  const openCreateRoot = () => {
    setEditing(null);
    setLockedParent(null);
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

  const openCreateSub = (parent: PartnerCardItem) => {
    setEditing(null);
    setLockedParent({
      id: parent.id,
      partnerCode: parent.partnerCode,
      fullName: parent.fullName,
    });
    setError(null);
    setPartnerCode(suggestedCode);
    setFullName("");
    setPosition("");
    setCompany("");
    setPhone("");
    setEmail("");
    setParentPartnerId(parent.id);
    setUsername(suggestedUsername);
    setPassword(generateEasyPassword());
    setCopiedCreds(false);
    setAvatarFile(null);
    setModalOpen(true);
  };

  const openEdit = (p: PartnerCardItem) => {
    setEditing(p);
    setLockedParent(null);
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
      const effectiveParentId = lockedParent
        ? lockedParent.id
        : parentPartnerId || null;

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
            parentPartnerId: effectiveParentId,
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
      if (!editing) {
        setCreatedSummary({
          fullName,
          partnerCode,
          username,
          password,
          parentName: lockedParent
            ? `${lockedParent.fullName} (${lockedParent.partnerCode})`
            : null,
        });
        setCopiedSummary(false);
      }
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

  const openDeleteModal = (p: PartnerCardItem) => {
    setDeleteTarget(p);
    setDeleteConfirmCode("");
  };

  const handleConfirmDeletePartner = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await fetch(`/api/partners/${deleteTarget.id}?force=true`, {
      method: "DELETE",
    });
    setDeleting(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      window.alert(d.error || "ลบพาร์ทเนอร์ไม่สำเร็จ");
      return;
    }
    setDeleteTarget(null);
    setDeleteConfirmCode("");
    router.refresh();
  };

  const copyLineInviteMessage = async () => {
    if (!createdSummary) return;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const link = `${origin}/p/${createdSummary.partnerCode}`;
    const msg = [
      `สวัสดีคุณ${createdSummary.fullName}`,
      `ข้อมูลสำหรับเข้าใช้งานระบบ PartnerConnect:`,
      `ลิงก์เข้าใช้งาน: ${link}`,
      `Username: ${createdSummary.username}`,
      `Password: ${createdSummary.password}`,
      `(สามารถเปลี่ยนรหัสผ่านเองได้หลังเข้าสู่ระบบครับ)`,
    ].join("\n");
    await navigator.clipboard.writeText(msg);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Clean Header with Tabs + Search + Add Primary Partner */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              รายชื่อพาร์ทเนอร์
            </h1>
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs shadow-2xs">
              <button
                type="button"
                onClick={() => setViewMode("root")}
                className={`rounded-lg px-3 py-1.5 font-semibold transition cursor-pointer ${
                  viewMode === "root"
                    ? "bg-[#0F294A] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                พาร์ทเนอร์หลัก ({rootPartnersCount})
              </button>
              <button
                type="button"
                onClick={() => setViewMode("all")}
                className={`rounded-lg px-3 py-1.5 font-semibold transition cursor-pointer ${
                  viewMode === "all"
                    ? "bg-[#0F294A] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                ทั้งหมด ({partners.length})
              </button>
            </div>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            กด <strong>+ เพิ่มพาร์ทเนอร์หลัก</strong> เพื่อสร้างต้นสายใหม่ หรือกด{" "}
            <strong>+ เพิ่มลูกทีม</strong> บนการ์ดเพื่อเพิ่มพาร์ทเนอร์ย่อยใต้คนนั้นทันที
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="ค้นหาชื่อ, @username, เบอร์..."
              className="pl-9 bg-white"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button onClick={openCreateRoot} className="rounded-xl">
            <Plus className="h-4 w-4" />
            เพิ่มพาร์ทเนอร์หลัก
          </Button>
        </div>
      </div>

      {/* Partner Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <Users className="mx-auto h-10 w-10 text-slate-300" />
          {search.trim() ? (
            <>
              <p className="mt-3 text-sm font-medium text-slate-700">
                ไม่พบพาร์ทเนอร์ที่ตรงกับ &quot;{search.trim()}&quot;
              </p>
              <p className="mt-1 text-xs text-slate-400">
                ลองตรวจสอบคำสะกด หรือล้างคำค้นหาเพื่อดูรายชื่อทั้งหมด
              </p>
              <Button
                onClick={() => setSearch("")}
                size="sm"
                variant="outline"
                className="mt-4 rounded-xl"
              >
                ล้างคำค้นหา
              </Button>
            </>
          ) : (
            <>
              <p className="mt-3 text-sm font-medium text-slate-600">
                ยังไม่มีรายชื่อพาร์ทเนอร์
              </p>
              <Button onClick={openCreateRoot} size="sm" className="mt-4 rounded-xl">
                <Plus className="h-4 w-4" />
                เพิ่มพาร์ทเนอร์หลักคนแรก
              </Button>
            </>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-lg"
            >
              {/* Executive Cover Strip */}
              <div
                className={`h-14 ${
                  p.level === 1
                    ? "bg-gradient-to-r from-[#0B1E38] via-[#12325B] to-[#1E4E8C]"
                    : "bg-gradient-to-r from-blue-600 to-indigo-600"
                }`}
              />

              {/* Edit & Delete shortcuts top-right */}
              <div className="absolute right-3 top-3 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  title="แก้ไขข้อมูล / ดูรหัสผ่าน"
                  className="rounded-lg bg-white/15 p-1.5 text-white/90 backdrop-blur-xs transition hover:bg-white/25 hover:text-white cursor-pointer"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => openDeleteModal(p)}
                  title="ลบพาร์ทเนอร์นี้"
                  className="rounded-lg bg-rose-500/25 p-1.5 text-rose-100 backdrop-blur-xs transition hover:bg-rose-600 hover:text-white cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-1 flex-col px-5 pb-5">
                {/* Profile Photo */}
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

                  <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                      @{p.username}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        p.level === 1
                          ? "bg-blue-50 text-blue-700"
                          : "bg-indigo-50 text-indigo-700"
                      }`}
                    >
                      {p.level === 1 ? "พาร์ทเนอร์หลัก" : `พาร์ทเนอร์ย่อย Lv.${p.level}`}
                    </span>
                  </div>

                  <Link
                    href={`/partner?previewPartnerId=${p.id}`}
                    className="mt-2 line-clamp-1 text-base font-bold text-slate-900 hover:text-[#0F294A] hover:underline"
                  >
                    {p.fullName}
                  </Link>
                  <p className="line-clamp-1 text-xs text-slate-500">
                    {p.parentPartner
                      ? `ใต้: ${p.parentPartner.fullName}`
                      : p.position || p.company || p.partnerCode}
                  </p>
                </div>

                {/* Contact Info */}
                <div className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600">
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
                  <div className="border-l border-slate-200 pl-1">
                    <p className="font-bold text-blue-700 whitespace-nowrap">
                      {formatCurrency(p.totalCommission, { withSymbol: true })}
                    </p>
                    <p className="text-[10px] text-slate-400 whitespace-nowrap">
                      ส่วนแบ่งการตลาด
                    </p>
                  </div>
                </div>

                {/* Nested Sub-Partners Preview inside Card */}
                <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50/60 p-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-600">
                      ลูกทีม ({p.subPartners.length} คน)
                    </span>
                    <button
                      type="button"
                      onClick={() => openCreateSub(p)}
                      className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                    >
                      <UserPlus className="h-3 w-3" />
                      เพิ่มลูกทีม
                    </button>
                  </div>
                  {p.subPartners.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {p.subPartners.map((sub) => (
                        <Link
                          key={sub.id}
                          href={`/partner?previewPartnerId=${sub.id}`}
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                          {sub.fullName}
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1 text-[11px] text-slate-400">
                      ยังไม่มีลูกทีมภายใต้คนนี้
                    </p>
                  )}
                </div>

                {/* Bottom Clear Actions */}
                <div className="mt-auto flex gap-2 pt-4">
                  <Link
                    href={`/partner?previewPartnerId=${p.id}`}
                    className="flex-1"
                  >
                    <Button
                      variant="default"
                      size="sm"
                      className="w-full rounded-xl text-xs"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      ดูผังงาน
                    </Button>
                  </Link>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleShareLink(p)}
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

      {/* Simplified Add / Edit Partner Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editing
            ? `แก้ไขข้อมูลพาร์ทเนอร์ (${editing.partnerCode})`
            : lockedParent
            ? "เพิ่มพาร์ทเนอร์ย่อย (ลูกทีม)"
            : "เพิ่มพาร์ทเนอร์หลัก (Level 1)"
        }
        description={
          editing
            ? "แก้ไขข้อมูลส่วนตัว ดูบัญชีเข้าใช้งาน หรือตั้งรหัสผ่านใหม่"
            : "กรอกแค่ชื่อ–นามสกุลก็สร้างได้เลย ระบบรัน Username และสุ่มรหัสผ่านให้อัตโนมัติ"
        }
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          ) : null}

          {/* Locked Parent Banner when adding Sub-Partner */}
          {lockedParent ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-[#0F294A]">
              <GitFork className="h-4 w-4 shrink-0 text-blue-600" />
              <div>
                กำลังเพิ่มพาร์ทเนอร์ย่อย ภายใต้ต้นสาย:{" "}
                <strong>
                  {lockedParent.fullName} ({lockedParent.partnerCode})
                </strong>
              </div>
            </div>
          ) : null}

          {/* Auto-generated Account Box on top for instant visibility when creating */}
          {!editing ? (
            <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#0F294A]">
                  บัญชีเข้าใช้งาน (ระบบสร้างให้อัตโนมัติ)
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
                  className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 cursor-pointer"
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
                  <Label>Username ถัดไปอัตโนมัติ *</Label>
                  <Input
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="bg-white font-mono font-semibold text-[#0F294A]"
                  />
                </div>
                <div>
                  <Label>รหัสผ่านเริ่มต้น (สุ่ม 8 ตัวอักษร) *</Label>
                  <div className="flex gap-1.5">
                    <Input
                      required
                      minLength={6}
                      type="text"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="bg-white font-mono font-semibold"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => setPassword(generateEasyPassword())}
                      title="สุ่มรหัสใหม่"
                      className="bg-white"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label>ชื่อ–นามสกุล *</Label>
              <Input
                required
                autoFocus
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="เช่น คุณสมชาย วัฒนากุล"
              />
            </div>
            <div>
              <Label>เบอร์โทรศัพท์ (ไม่บังคับ)</Label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="08x-xxx-xxxx"
              />
            </div>
            <div>
              <Label>อีเมล (ไม่บังคับ)</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
              />
            </div>
            <div>
              <Label>ตำแหน่ง (ไม่บังคับ)</Label>
              <Input
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                placeholder="เช่น ผู้จัดการอาคาร"
              />
            </div>
            <div>
              <Label>บริษัท / หน่วยงาน (ไม่บังคับ)</Label>
              <Input
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="เช่น บริษัท เอ บี ซี จำกัด"
              />
            </div>
            <div>
              <Label>รหัสพาร์ทเนอร์</Label>
              <Input
                required
                value={partnerCode}
                onChange={(e) => setPartnerCode(e.target.value)}
                className="font-mono"
              />
            </div>
            <div>
              <Label>รูปโปรไฟล์ (ไม่บังคับ)</Label>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
              />
            </div>

            {/* Only show parent dropdown in Edit mode if Admin wants to move someone */}
            {editing ? (
              <div className="sm:col-span-2">
                <Label>ย้ายสังกัดพาร์ทเนอร์ต้นสาย</Label>
                <Select
                  value={parentPartnerId}
                  onChange={(e) => setParentPartnerId(e.target.value)}
                >
                  <option value="">— พาร์ทเนอร์หลัก (Level 1) —</option>
                  {partners
                    .filter((p) => !excludedParentIds.has(p.id))
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.partnerCode} — {p.fullName} (Lv.{p.level})
                      </option>
                    ))}
                </Select>
              </div>
            ) : null}
          </div>

          {/* Account Credentials Viewer + Reset inside Edit Modal */}
          {editing ? (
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
                  className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 cursor-pointer"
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
                  <Input
                    readOnly
                    value={editing.username}
                    className="bg-white/80 font-mono"
                  />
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
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
            >
              ยกเลิก
            </Button>
            <Button type="submit" disabled={saving}>
              {saving
                ? "กำลังบันทึก..."
                : editing
                ? "บันทึกการแก้ไข"
                : lockedParent
                ? "สร้างพาร์ทเนอร์ย่อย"
                : "สร้างพาร์ทเนอร์หลัก"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Post-Create Ready-to-Send LINE Card */}
      <Modal
        open={Boolean(createdSummary)}
        onClose={() => setCreatedSummary(null)}
        title="สร้างบัญชีพาร์ทเนอร์เรียบร้อยแล้ว"
        description="กดคัดลอกข้อความด้านล่างเพื่อส่งให้พาร์ทเนอร์ทาง LINE ได้ทันที"
        maxWidthClass="max-w-md"
      >
        {createdSummary ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
              <div className="text-xs text-emerald-900">
                <p className="font-bold text-sm">{createdSummary.fullName}</p>
                <p>
                  รหัส {createdSummary.partnerCode}
                  {createdSummary.parentName
                    ? ` • ลูกทีมของ ${createdSummary.parentName}`
                    : " • พาร์ทเนอร์หลัก"}
                </p>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-800">
              <div className="flex justify-between">
                <span className="text-slate-500">Username:</span>
                <strong className="text-sm text-[#0F294A]">
                  {createdSummary.username}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Password:</span>
                <strong className="text-sm text-blue-700">
                  {createdSummary.password}
                </strong>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Button onClick={copyLineInviteMessage} className="w-full rounded-xl">
                {copiedSummary ? (
                  <>
                    <Check className="h-4 w-4" />
                    คัดลอกข้อความแล้ว! นำไปวางส่งใน LINE ได้เลย
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    คัดลอกลิงก์ + Username + Password ส่งเข้า LINE
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                onClick={() => setCreatedSummary(null)}
                className="w-full rounded-xl"
              >
                ปิดหน้าต่าง
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
      {/* Custom Cascade Delete Confirmation Modal (BUG-20) */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="ยืนยันการลบพาร์ทเนอร์ถาวร"
        description="การลบนี้ไม่สามารถย้อนกลับได้ กรุณาตรวจสอบข้อมูลที่จะถูกลบทั้งหมดก่อนยืนยัน"
        maxWidthClass="max-w-md"
      >
        {deleteTarget ? (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900 space-y-1">
              <p className="font-bold text-sm">
                {deleteTarget.fullName} ({deleteTarget.partnerCode})
              </p>
              <p>
                ข้อมูลที่จะถูกลบถาวร: <strong>{deleteTarget.locationsCount} สถานที่</strong>,{" "}
                <strong>{deleteTarget.projectsCount} โครงการ</strong>, และยอดส่วนแบ่งการตลาด{" "}
                <strong>
                  {formatCurrency(deleteTarget.totalCommission, {
                    withSymbol: true,
                  })}
                </strong>{" "}
                รวมถึงประวัติการจ่ายเงินทั้งหมดของพาร์ทเนอร์นี้
              </p>
            </div>
            <div>
              <Label>
                พิมพ์รหัสพาร์ทเนอร์{" "}
                <strong className="font-mono text-rose-700">
                  {deleteTarget.partnerCode}
                </strong>{" "}
                เพื่อยืนยันการลบถาวร
              </Label>
              <Input
                value={deleteConfirmCode}
                onChange={(e) => setDeleteConfirmCode(e.target.value)}
                placeholder={deleteTarget.partnerCode}
                className="font-mono"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeleteTarget(null)}
              >
                ยกเลิก
              </Button>
              <Button
                type="button"
                disabled={
                  deleting ||
                  deleteConfirmCode.trim().toUpperCase() !==
                    deleteTarget.partnerCode.toUpperCase()
                }
                onClick={handleConfirmDeletePartner}
                className="bg-rose-600 hover:bg-rose-700"
              >
                {deleting ? "กำลังลบ..." : "ยืนยันลบถาวร"}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
