"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Plus, ShieldCheck, UserCheck, UserX } from "lucide-react";
import type { AccountStatus, UserRole } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { ACCOUNT_STATUS_COLORS, ACCOUNT_STATUS_LABELS } from "@/lib/constants";
import { formatDateTH } from "@/lib/format";

interface UserRow {
  id: string;
  username: string;
  fullName: string;
  email: string | null;
  role: UserRole;
  status: AccountStatus;
  lastLoginAt: string | null;
  createdAt: string;
  partnerCode: string | null;
}

export function UsersClient({
  currentUserId,
  initialUsers,
}: {
  currentUserId: string;
  initialUsers: UserRow[];
}) {
  const router = useRouter();
  const [createOpen, setCreateOpen] = React.useState(false);
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [resetUser, setResetUser] = React.useState<UserRow | null>(null);
  const [newPassword, setNewPassword] = React.useState("");

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password, fullName, email }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error || "สร้างบัญชีไม่สำเร็จ");
      return;
    }
    setCreateOpen(false);
    setUsername("");
    setPassword("");
    setFullName("");
    setEmail("");
    router.refresh();
  };

  const handleToggle = async (u: UserRow) => {
    const nextStatus = u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    const ok = window.confirm(
      `${nextStatus === "SUSPENDED" ? "ระงับ" : "เปิดใช้งาน"}บัญชี @${u.username}?`
    );
    if (!ok) return;
    const res = await fetch(`/api/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!res.ok) {
      const d = await res.json();
      window.alert(d.error || "ดำเนินการไม่สำเร็จ");
      return;
    }
    router.refresh();
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetUser) return;
    const res = await fetch(`/api/users/${resetUser.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newPassword }),
    });
    if (!res.ok) {
      const d = await res.json();
      window.alert(d.error || "รีเซ็ตรหัสผ่านไม่สำเร็จ");
      return;
    }
    setResetUser(null);
    setNewPassword("");
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            จัดการบัญชีผู้ใช้งาน
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            จัดการบัญชี Admin และ Partner รีเซ็ตรหัสผ่าน และระงับ/เปิดใช้งานบัญชี
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          เพิ่มผู้ดูแลระบบ (Admin)
        </Button>
      </div>

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3">Username / ชื่อ</th>
                  <th className="whitespace-nowrap px-4 py-3">บทบาท</th>
                  <th className="whitespace-nowrap px-4 py-3">เข้าสู่ระบบล่าสุด</th>
                  <th className="whitespace-nowrap px-4 py-3 text-center">สถานะ</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {initialUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{u.fullName}</p>
                      <p className="font-mono text-xs text-slate-500">
                        @{u.username}
                        {u.partnerCode ? ` • ${u.partnerCode}` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {u.role === "ADMIN" ? (
                        <span className="inline-flex items-center gap-1 rounded bg-[#0F294A] px-2 py-0.5 font-medium text-white">
                          <ShieldCheck className="h-3 w-3" />
                          Admin
                        </span>
                      ) : (
                        <span className="inline-block rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                          Partner
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {formatDateTH(u.lastLoginAt, true)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Badge className={ACCOUNT_STATUS_COLORS[u.status]}>
                        {ACCOUNT_STATUS_LABELS[u.status]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setResetUser(u);
                            setNewPassword("");
                          }}
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          รีเซ็ตรหัส
                        </Button>
                        {u.id === currentUserId ? (
                          <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-500">
                            บัญชีของคุณ
                          </span>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleToggle(u)}
                          >
                            {u.status === "ACTIVE" ? (
                              <>
                                <UserX className="h-3.5 w-3.5 text-rose-600" />
                                ระงับ
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                                เปิดใช้งาน
                              </>
                            )}
                          </Button>
                        )}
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
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="เพิ่มบัญชีผู้ดูแลระบบ (Admin)"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCreateAdmin} className="space-y-4">
          {error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          ) : null}
          <div>
            <Label>ชื่อ–นามสกุล *</Label>
            <Input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div>
            <Label>Username *</Label>
            <Input
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div>
            <Label>รหัสผ่าน (อย่างน้อย 8 ตัวอักษร) *</Label>
            <Input
              required
              minLength={8}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreateOpen(false)}
            >
              ยกเลิก
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "กำลังสร้าง..." : "สร้างบัญชี Admin"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(resetUser)}
        onClose={() => setResetUser(null)}
        title={`รีเซ็ตรหัสผ่าน @${resetUser?.username ?? ""}`}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleReset} className="space-y-4">
          <div>
            <Label>รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)</Label>
            <Input
              required
              minLength={6}
              type="text"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setResetUser(null)}
            >
              ยกเลิก
            </Button>
            <Button type="submit">ยืนยันรีเซ็ต</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
