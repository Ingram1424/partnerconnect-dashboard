"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Edit2,
  Eye,
  KeyRound,
  Plus,
  Search,
  UserPlus,
  UserX,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { ACCOUNT_STATUS_COLORS, ACCOUNT_STATUS_LABELS } from "@/lib/constants";
import { formatCurrency, formatDateISO, formatDateTH } from "@/lib/format";

export interface PartnerRowItem {
  id: string;
  userId: string;
  username: string;
  partnerCode: string;
  fullName: string;
  avatarUrl: string | null;
  company: string | null;
  position: string | null;
  partnerTier: string;
  level: number;
  phone: string | null;
  email: string | null;
  joinedAt: string;
  parentPartnerId: string | null;
  parentPartner: { id: string; partnerCode: string; fullName: string } | null;
  notes: string | null;
  status: "ACTIVE" | "SUSPENDED";
  subPartnersCount: number;
  locationsCount: number;
  projectsCount: number;
  totalProjectValue: number;
  totalCommission: number;
  paidCommission: number;
}

export function PartnersClient({
  initialPartners,
  suggestedCode,
}: {
  initialPartners: PartnerRowItem[];
  suggestedCode: string;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<PartnerRowItem | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [partnerCode, setPartnerCode] = React.useState(suggestedCode);
  const [fullName, setFullName] = React.useState("");
  const [company, setCompany] = React.useState("");
  const [position, setPosition] = React.useState("");
  const [partnerTier, setPartnerTier] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [avatarUrl, setAvatarUrl] = React.useState("");
  const [joinedAt, setJoinedAt] = React.useState(formatDateISO(new Date()));
  const [parentPartnerId, setParentPartnerId] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [status, setStatus] = React.useState<"ACTIVE" | "SUSPENDED">("ACTIVE");

  // Reset Password Modal
  const [resetTarget, setResetTarget] = React.useState<PartnerRowItem | null>(null);
  const [newPassword, setNewPassword] = React.useState("");
  const [resetMsg, setResetMsg] = React.useState<string | null>(null);

  const openCreateModal = (presetParentId = "") => {
    setEditing(null);
    setFormError(null);
    setPartnerCode(suggestedCode);
    setFullName("");
    setCompany("");
    setPosition("");
    setPartnerTier("");
    setPhone("");
    setEmail("");
    setAvatarUrl("");
    setJoinedAt(formatDateISO(new Date()));
    setParentPartnerId(presetParentId);
    setNotes("");
    setUsername("");
    setPassword("");
    setStatus("ACTIVE");
    setModalOpen(true);
  };

  const openEditModal = (p: PartnerRowItem) => {
    setEditing(p);
    setFormError(null);
    setPartnerCode(p.partnerCode);
    setFullName(p.fullName);
    setCompany(p.company || "");
    setPosition(p.position || "");
    setPartnerTier(p.partnerTier || "");
    setPhone(p.phone || "");
    setEmail(p.email || "");
    setAvatarUrl(p.avatarUrl || "");
    setJoinedAt(formatDateISO(p.joinedAt));
    setParentPartnerId(p.parentPartnerId || "");
    setNotes(p.notes || "");
    setUsername(p.username);
    setPassword("");
    setStatus(p.status);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const payload = editing
        ? {
            partnerCode,
            fullName,
            company: company || null,
            position: position || null,
            partnerTier: partnerTier || undefined,
            phone: phone || null,
            email: email || "",
            avatarUrl: avatarUrl || null,
            joinedAt,
            parentPartnerId: parentPartnerId || null,
            notes: notes || null,
            status,
          }
        : {
            partnerCode,
            fullName,
            company: company || null,
            position: position || null,
            partnerTier: partnerTier || undefined,
            phone: phone || null,
            email: email || "",
            avatarUrl: avatarUrl || null,
            joinedAt,
            parentPartnerId: parentPartnerId || null,
            notes: notes || null,
            username,
            password,
            status,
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
        setFormError(data.error || "บันทึกไม่สำเร็จ");
        setSaving(false);
        return;
      }
      setModalOpen(false);
      router.refresh();
    } catch {
      setFormError("เกิดข้อผิดพลาดในการเชื่อมต่อ");
    } finally {
      setSaving(false);
    }
  };

  const handleCopyLink = async (p: PartnerRowItem) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/p/${p.partnerCode}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(p.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleToggleStatus = async (p: PartnerRowItem) => {
    const nextStatus = p.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    const ok = window.confirm(
      nextStatus === "SUSPENDED"
        ? `ยืนยันการระงับบัญชีพาร์ทเนอร์ ${p.fullName}?`
        : `ยืนยันการเปิดใช้งานบัญชีพาร์ทเนอร์ ${p.fullName}?`
    );
    if (!ok) return;
    await fetch(`/api/partners/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    router.refresh();
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetMsg(null);
    const res = await fetch(`/api/users/${resetTarget.userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setResetMsg(data.error || "รีเซ็ตรหัสผ่านไม่สำเร็จ");
      return;
    }
    setResetTarget(null);
    setNewPassword("");
    router.refresh();
  };

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialPartners.filter((p) => {
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.partnerCode.toLowerCase().includes(q) ||
        (p.company || "").toLowerCase().includes(q) ||
        p.username.toLowerCase().includes(q)
      );
    });
  }, [initialPartners, query, statusFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">จัดการพาร์ทเนอร์</h1>
          <p className="mt-1 text-sm text-slate-500">
            สร้างบัญชีพาร์ทเนอร์ พาร์ทเนอร์ย่อย คัดลอกลิงก์ และดูตัวอย่างหน้าจอพาร์ทเนอร์
          </p>
        </div>
        <Button onClick={() => openCreateModal("")}>
          <Plus className="h-4 w-4" />
          เพิ่มพาร์ทเนอร์ใหม่
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="ค้นหาชื่อ, รหัส, Username, บริษัท..."
              className="pl-8"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Select
            className="w-36"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">ทุกสถานะ</option>
            <option value="ACTIVE">ใช้งานอยู่</option>
            <option value="SUSPENDED">ระงับบัญชี</option>
          </Select>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">รหัส / พาร์ทเนอร์</th>
                  <th className="px-4 py-3">ติดต่อ / Username</th>
                  <th className="px-4 py-3">ระดับ / ต้นสาย</th>
                  <th className="px-4 py-3 text-right">มูลค่างาน / ส่วนแบ่ง</th>
                  <th className="px-4 py-3 text-center">สถานะ</th>
                  <th className="px-4 py-3 text-right">ดำเนินการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0F294A] text-xs font-semibold text-white">
                          {p.fullName.slice(0, 2)}
                        </div>
                        <div>
                          <Link
                            href={`/admin/partners/${p.id}`}
                            className="font-semibold text-[#0F294A] hover:underline"
                          >
                            {p.fullName}
                          </Link>
                          <p className="text-xs text-slate-500">
                            <span className="font-mono font-medium">
                              {p.partnerCode}
                            </span>{" "}
                            {p.company ? `• ${p.company}` : ""}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <p className="font-mono text-slate-800">@{p.username}</p>
                      <p>{p.phone || "—"}</p>
                      <p className="text-slate-400">
                        เข้าร่วม {formatDateTH(p.joinedAt)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="inline-block rounded bg-blue-50 px-2 py-0.5 font-semibold text-blue-700">
                        Level {p.level}
                      </span>
                      <p className="mt-0.5 text-slate-500">
                        {p.parentPartner
                          ? `ต้นสาย: ${p.parentPartner.partnerCode}`
                          : "พาร์ทเนอร์หลัก"}
                      </p>
                      <p className="text-slate-400">
                        พาร์ทเนอร์ย่อย {p.subPartnersCount} คน
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right text-xs">
                      <p className="font-semibold text-slate-900">
                        {formatCurrency(p.totalProjectValue, { withSymbol: true })}
                      </p>
                      <p className="text-blue-700">
                        ส่วนแบ่ง {formatCurrency(p.totalCommission, { withSymbol: true })}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Badge className={ACCOUNT_STATUS_COLORS[p.status]}>
                        {ACCOUNT_STATUS_LABELS[p.status]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEditModal(p)}
                          title="แก้ไขข้อมูล"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openCreateModal(p.id)}
                          title="เพิ่มพาร์ทเนอร์ย่อยภายใต้คนนี้"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleCopyLink(p)}
                          title="คัดลอกลิงก์หน้าจอพาร์ทเนอร์"
                        >
                          {copiedId === p.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </Button>
                        <Link href={`/partner?previewPartnerId=${p.id}`}>
                          <Button
                            size="sm"
                            variant="outline"
                            title="Preview หน้าจอพาร์ทเนอร์"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setResetTarget(p);
                            setNewPassword("");
                            setResetMsg(null);
                          }}
                          title="รีเซ็ตรหัสผ่าน"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleToggleStatus(p)}
                          title={
                            p.status === "ACTIVE" ? "ระงับบัญชี" : "เปิดใช้งานบัญชี"
                          }
                        >
                          {p.status === "ACTIVE" ? (
                            <UserX className="h-3.5 w-3.5 text-rose-600" />
                          ) : (
                            <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                          )}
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

      {/* Create/Edit Partner Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `แก้ไขข้อมูลพาร์ทเนอร์ (${editing.partnerCode})` : "เพิ่มพาร์ทเนอร์ใหม่"}
        description="กรอกข้อมูลพาร์ทเนอร์และบัญชีพาร์ทเนอร์สำหรับเข้าสู่ระบบ"
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label>รหัสพาร์ทเนอร์ *</Label>
              <Input
                required
                value={partnerCode}
                onChange={(e) => setPartnerCode(e.target.value)}
                placeholder="เช่น CPE-P006"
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
              <Label>บริษัทหรือหน่วยงาน</Label>
              <Input
                value={company}
                onChange={(e) => setCompany(e.target.value)}
              />
            </div>
            <div>
              <Label>ตำแหน่ง</Label>
              <Input
                value={position}
                onChange={(e) => setPosition(e.target.value)}
              />
            </div>
            <div>
              <Label>ระดับพาร์ทเนอร์ (ป้ายแสดงผล)</Label>
              <Input
                value={partnerTier}
                onChange={(e) => setPartnerTier(e.target.value)}
                placeholder="เว้นว่างเพื่อให้ระบบกำหนดตามระดับ"
              />
            </div>
            <div>
              <Label>พาร์ทเนอร์ต้นสาย (ถ้าเป็นพาร์ทเนอร์ย่อย)</Label>
              <Select
                value={parentPartnerId}
                onChange={(e) => setParentPartnerId(e.target.value)}
              >
                <option value="">— ไม่มี (พาร์ทเนอร์หลัก Level 1) —</option>
                {initialPartners
                  .filter((p) => p.id !== editing?.id)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.partnerCode} — {p.fullName} (Lv.{p.level})
                    </option>
                  ))}
              </Select>
            </div>
            <div>
              <Label>เบอร์โทรศัพท์</Label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div>
              <Label>อีเมล</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <Label>วันที่เข้าร่วม</Label>
              <Input
                type="date"
                value={joinedAt}
                onChange={(e) => setJoinedAt(e.target.value)}
              />
            </div>
            <div>
              <Label>สถานะบัญชี</Label>
              <Select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "ACTIVE" | "SUSPENDED")
                }
              >
                <option value="ACTIVE">ใช้งานอยู่</option>
                <option value="SUSPENDED">ระงับบัญชี</option>
              </Select>
            </div>
          </div>

          {!editing ? (
            <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-3.5">
              <p className="mb-2 text-xs font-semibold text-[#0F294A]">
                ข้อมูลบัญชีเข้าสู่ระบบ (Credentials)
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Label>Username *</Label>
                  <Input
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="เช่น partner_c"
                  />
                </div>
                <div>
                  <Label>รหัสผ่านเริ่มต้น (อย่างน้อย 6 ตัวอักษร) *</Label>
                  <Input
                    required
                    minLength={6}
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="กำหนดรหัสผ่านเริ่มต้น"
                  />
                </div>
              </div>
            </div>
          ) : null}

          <div>
            <Label>หมายเหตุ</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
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

      {/* Reset Password Modal */}
      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title={`รีเซ็ตรหัสผ่าน: ${resetTarget?.fullName ?? ""}`}
        description={`บัญชี @${resetTarget?.username ?? ""}`}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          {resetMsg ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {resetMsg}
            </div>
          ) : null}
          <div>
            <Label>รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)</Label>
            <Input
              required
              minLength={6}
              type="text"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="กรอกรหัสผ่านใหม่"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setResetTarget(null)}
            >
              ยกเลิก
            </Button>
            <Button type="submit">ยืนยันรีเซ็ตรหัสผ่าน</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
