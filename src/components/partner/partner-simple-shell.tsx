"use client";

import * as React from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import {
  ArrowLeft,
  Check,
  KeyRound,
  LogOut,
  Network,
  Share2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";

interface PartnerSimpleShellProps {
  children: React.ReactNode;
  company: {
    companyName: string;
    companyShortName: string;
    logoUrl: string | null;
  };
  user: {
    fullName: string;
    username: string;
    role: "ADMIN" | "PARTNER";
  };
  partnerMeta: {
    id: string;
    partnerCode: string;
    fullName: string;
  };
  isPreview: boolean;
}

export function PartnerSimpleShell({
  children,
  company,
  user,
  partnerMeta,
  isPreview,
}: PartnerSimpleShellProps) {
  const [copied, setCopied] = React.useState(false);
  const [pwOpen, setPwOpen] = React.useState(false);
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [pwError, setPwError] = React.useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = React.useState(false);
  const [pwLoading, setPwLoading] = React.useState(false);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    await signOut({ callbackUrl: "/login" });
  };

  const handleCopyShareLink = async () => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    await navigator.clipboard.writeText(`${origin}/p/${partnerMeta.partnerCode}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(false);
    if (newPassword !== confirmPassword) {
      setPwError("รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน");
      return;
    }
    setPwLoading(true);
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwError(data.error || "เปลี่ยนรหัสผ่านไม่สำเร็จ");
      } else {
        setPwSuccess(true);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch {
      setPwError("เกิดข้อผิดพลาดในการเชื่อมต่อ");
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-[#f5f7fb]"
      style={{
        backgroundImage:
          "radial-gradient(circle at 50% 0%, rgba(37, 99, 235, 0.06) 0%, transparent 45%), radial-gradient(#cbd5e1 0.75px, transparent 0.75px)",
        backgroundSize: "100% 100%, 24px 24px",
      }}
    >
      {/* Unified Sticky Top Bar (Preview Strip + Corporate Header) */}
      <div className="sticky top-0 z-30">
        {isPreview ? (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0F294A] px-4 py-2 text-xs text-white shadow-sm">
            <div className="flex items-center gap-3">
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 font-medium text-white hover:bg-white/25"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                กลับหน้ารายชื่อพาร์ทเนอร์
              </Link>
              <span className="text-slate-200">
                มุมมองพาร์ทเนอร์:{" "}
                <strong className="text-white">
                  {partnerMeta.partnerCode} — {partnerMeta.fullName}
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 font-medium text-white hover:bg-blue-500 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    คัดลอกลิงก์แล้ว
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" />
                    แชร์ลิงก์พาร์ทเนอร์
                  </>
                )}
              </button>
            </div>
          </div>
        ) : null}

        {/* Clean Minimal Corporate Header */}
        <header className="border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            {company.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={company.logoUrl}
                alt={company.companyName}
                className="h-9 w-auto max-w-[200px] object-contain"
              />
            ) : (
              <>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0F294A] to-[#2563EB] text-white shadow-xs">
                  <Network className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-base font-bold tracking-tight text-[#0F294A]">
                    {company.companyName}
                  </p>
                  <p className="text-[10px] font-medium tracking-wide text-slate-500 uppercase">
                    Business Partner Dashboard
                  </p>
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!isPreview ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setPwOpen(true)}
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">เปลี่ยนรหัส</span>
              </Button>
            ) : null}
            <Button
              size="sm"
              variant="ghost"
              onClick={handleLogout}
              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">ออกจากระบบ</span>
            </Button>
          </div>
        </div>
      </header>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>

      <Modal
        open={pwOpen}
        onClose={() => {
          setPwOpen(false);
          setPwError(null);
          setPwSuccess(false);
        }}
        title="เปลี่ยนรหัสผ่าน"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          {pwError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {pwError}
            </div>
          ) : null}
          {pwSuccess ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
              เปลี่ยนรหัสผ่านเรียบร้อยแล้ว
            </div>
          ) : null}
          <div>
            <Label>รหัสผ่านปัจจุบัน</Label>
            <Input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div>
            <Label>รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)</Label>
            <Input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <div>
            <Label>ยืนยันรหัสผ่านใหม่</Label>
            <Input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPwOpen(false)}
            >
              ปิด
            </Button>
            <Button type="submit" disabled={pwLoading}>
              {pwLoading ? "กำลังบันทึก..." : "บันทึกรหัสผ่าน"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
