"use client";

import * as React from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Lock, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const router = useRouter();
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        username: username.trim(),
        password,
        redirect: false,
      });

      if (!res || res.error) {
        const code = (res?.code || "").toLowerCase();
        const errStr = (res?.error || "").toLowerCase();
        if (
          code === "account_suspended" ||
          errStr.includes("account_suspended")
        ) {
          setError("บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ");
        } else if (
          code === "rate_limited" ||
          errStr.includes("rate_limited")
        ) {
          setError(
            "พยายามเข้าสู่ระบบผิดเกินกำหนด กรุณารอสักครู่ (ประมาณ 15 นาที) แล้วลองใหม่อีกครั้ง"
          );
        } else {
          setError("ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง");
        }
        setLoading(false);
        return;
      }

      if (callbackUrl && callbackUrl.startsWith("/")) {
        router.push(callbackUrl);
      } else {
        router.push("/");
      }
      router.refresh();
    } catch {
      setError("เกิดข้อผิดพลาดในการเชื่อมต่อระบบ");
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-white p-7 shadow-2xl">
      <h2 className="text-lg font-bold text-slate-900">เข้าสู่ระบบ</h2>
      <p className="mt-1 text-xs text-slate-500">
        กรุณากรอก Username และ Password ที่ได้รับจากบริษัท
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {error ? (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <div>
          <Label htmlFor="username">ชื่อผู้ใช้งาน (Username)</Label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              required
              placeholder="กรอก Username"
              className="pl-9"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
        </div>

        <div>
          <Label htmlFor="password">รหัสผ่าน (Password)</Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              placeholder="กรอกรหัสผ่าน"
              className="pl-9 pr-10"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
              className="absolute right-2.5 top-2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={loading}
        >
          {loading ? "กำลังตรวจสอบข้อมูล..." : "เข้าสู่ระบบ"}
        </Button>
      </form>
    </div>
  );
}
