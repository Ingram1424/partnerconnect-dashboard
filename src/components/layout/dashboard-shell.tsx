"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Building2,
  ClipboardList,
  CreditCard,
  Eye,
  FileBarChart2,
  FolderKanban,
  GitFork,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Percent,
  Settings,
  ShieldCheck,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";

export interface NavItem {
  label: string;
  href: string;
  icon:
    | "dashboard"
    | "partners"
    | "locations"
    | "projects"
    | "network"
    | "commissions"
    | "payments"
    | "reports"
    | "users"
    | "settings"
    | "audit";
}

const ICON_MAP = {
  dashboard: LayoutDashboard,
  partners: Users,
  locations: MapPin,
  projects: FolderKanban,
  network: GitFork,
  commissions: Percent,
  payments: CreditCard,
  reports: FileBarChart2,
  users: UserCog,
  settings: Settings,
  audit: History,
};

interface DashboardShellProps {
  children: React.ReactNode;
  navItems: NavItem[];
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
  previewBanner?: {
    partnerName: string;
    partnerCode: string;
    backHref: string;
  } | null;
}

export function DashboardShell({
  children,
  navItems,
  company,
  user,
  previewBanner,
}: DashboardShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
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

  const isActive = (href: string) => {
    const cleanHref = href.split("?")[0];
    if (cleanHref === "/admin" || cleanHref === "/partner") {
      return pathname === cleanHref;
    }
    return pathname === cleanHref || pathname.startsWith(cleanHref + "/");
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[var(--brand-primary)] text-white">
      <div className="border-b border-white/10 px-5 py-5">
        {company.logoUrl ? (
          <div className="flex flex-col items-start gap-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={
                company.logoUrl === "/cpe-logo.png"
                  ? "/cpe-logo-white.png"
                  : company.logoUrl
              }
              alt={company.companyName}
              className="h-9 w-auto max-w-full object-contain"
            />
            <p className="text-[11px] font-medium tracking-wide text-slate-300/90">
              {user.role === "ADMIN" && !previewBanner
                ? "Admin Management"
                : "Partner Portal"}
            </p>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15 font-bold text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-white">
                {company.companyName}
              </p>
              <p className="truncate text-[11px] text-slate-300">
                {user.role === "ADMIN" && !previewBanner
                  ? "Admin Management"
                  : "Partner Portal"}
              </p>
            </div>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const Icon = ICON_MAP[item.icon] || ClipboardList;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-white/15 text-white shadow-xs"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="mb-2 flex items-center gap-2.5 rounded-lg bg-white/5 px-3 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs font-semibold">
            {user.fullName.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">
              {user.fullName}
            </p>
            <p className="truncate text-[11px] text-slate-300">
              @{user.username}
            </p>
          </div>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setPwOpen(true)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-2 text-xs text-slate-200 hover:bg-white/20 cursor-pointer"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>เปลี่ยนรหัส</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-rose-500/20 px-3 py-2 text-xs text-rose-100 hover:bg-rose-500/35 cursor-pointer"
            title="ออกจากระบบ"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>ออก</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f4f6f9]">
      {/* Desktop Sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex w-64 flex-col">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-1.5 text-white/80 hover:bg-white/10"
              aria-label="ปิดเมนู"
            >
              <X className="h-5 w-5" />
            </button>
            {SidebarContent}
          </div>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64 print:pl-0 print:ml-0">
        {previewBanner ? (
          <div className="no-print sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 bg-amber-500 px-4 py-2 text-xs font-medium text-slate-950 shadow-xs">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 shrink-0" />
              <span>
                โหมดดูตัวอย่าง (Admin Preview): กำลังแสดงหน้าจอในมุมมองของพาร์ทเนอร์{" "}
                <strong>
                  {previewBanner.partnerCode} — {previewBanner.partnerName}
                </strong>
              </span>
            </div>
            <Link
              href={previewBanner.backHref}
              className="rounded-md bg-slate-900 px-3 py-1 text-xs font-semibold text-white hover:bg-slate-800"
            >
              กลับสู่หน้า Admin
            </Link>
          </div>
        ) : null}

        <header className="no-print sticky top-0 z-10 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="เปิดเมนู"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-slate-800">
              {company.companyName}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--brand-accent)]" />
              {user.role === "ADMIN" ? "ผู้ดูแลระบบ (Admin)" : "พาร์ทเนอร์ (Read-Only)"}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>

      {/* Change Own Password Modal */}
      <Modal
        open={pwOpen}
        onClose={() => {
          setPwOpen(false);
          setPwError(null);
          setPwSuccess(false);
        }}
        title="เปลี่ยนรหัสผ่าน"
        description="รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 8 ตัวอักษร"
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
            <Label htmlFor="cur-pw">รหัสผ่านปัจจุบัน</Label>
            <Input
              id="cur-pw"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="new-pw">รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)</Label>
            <Input
              id="new-pw"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="confirm-pw">ยืนยันรหัสผ่านใหม่</Label>
            <Input
              id="confirm-pw"
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPwOpen(false)}
            >
              ปิด
            </Button>
            <Button type="submit" disabled={pwLoading}>
              {pwLoading ? "กำลังบันทึก..." : "บันทึกรหัสผ่านใหม่"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
