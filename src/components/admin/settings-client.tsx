"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Palette, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";

export function SettingsClient({
  initialSettings,
}: {
  initialSettings: {
    companyName: string;
    companyShortName: string;
    logoUrl: string;
    portalName: string;
    portalLogoUrl: string;
    primaryColor: string;
    accentColor: string;
    contactPhone: string;
    contactEmail: string;
    address: string;
  };
}) {
  const router = useRouter();
  const [form, setForm] = React.useState(initialSettings);
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);

    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error || "บันทึกการตั้งค่าไม่สำเร็จ");
      return;
    }
    setSaved(true);
    router.refresh();
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">ตั้งค่าระบบ</h1>
          <p className="mt-1 text-sm text-slate-500">
            ปรับเปลี่ยนชื่อบริษัท โลโก้ โทนสี จัดการบัญชีผู้ใช้งาน และดูประวัติการแก้ไข
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/admin/users"
            className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            จัดการบัญชีผู้ใช้งาน
          </a>
          <a
            href="/admin/audit-logs"
            className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            ประวัติการแก้ไขข้อมูล
          </a>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-[#0F294A]" />
            อัตลักษณ์และข้อมูลบริษัท (Branding)
          </CardTitle>
          <CardDescription>
            สีหลักจะถูกนำไปใช้กับ Sidebar ปุ่มหลัก และส่วนหัวของทั้ง Admin และ Partner Portal
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            {error ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </div>
            ) : null}
            {saved ? (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                บันทึกการตั้งค่าบริษัทเรียบร้อยแล้ว
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>ชื่อบริษัท *</Label>
                <Input
                  required
                  value={form.companyName}
                  onChange={(e) =>
                    setForm({ ...form, companyName: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>ชื่อย่อบริษัท *</Label>
                <Input
                  required
                  value={form.companyShortName}
                  onChange={(e) =>
                    setForm({ ...form, companyShortName: e.target.value })
                  }
                />
              </div>
              <div className="sm:col-span-2">
                <Label>URL โลโก้บริษัทหลังบ้าน (Admin)</Label>
                <Input
                  value={form.logoUrl}
                  onChange={(e) =>
                    setForm({ ...form, logoUrl: e.target.value })
                  }
                  placeholder="/cpe-logo.png"
                />
              </div>
              <div>
                <Label>ชื่อหน้าบ้านฝั่งพาร์ทเนอร์ & Login (White-label) *</Label>
                <Input
                  required
                  value={form.portalName}
                  onChange={(e) =>
                    setForm({ ...form, portalName: e.target.value })
                  }
                  placeholder="เช่น PartnerConnect"
                />
              </div>
              <div>
                <Label>URL โลโก้หน้าบ้านฝั่งพาร์ทเนอร์ (ไม่บังคับ)</Label>
                <Input
                  value={form.portalLogoUrl}
                  onChange={(e) =>
                    setForm({ ...form, portalLogoUrl: e.target.value })
                  }
                  placeholder="เว้นว่างเพื่อใช้ไอคอนเริ่มต้นของ PartnerConnect"
                />
              </div>
              <div>
                <Label>สีหลักขององค์กร (Primary Color)</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.primaryColor}
                    onChange={(e) =>
                      setForm({ ...form, primaryColor: e.target.value })
                    }
                    className="h-9 w-12 cursor-pointer rounded border border-slate-200"
                  />
                  <Input
                    value={form.primaryColor}
                    onChange={(e) =>
                      setForm({ ...form, primaryColor: e.target.value })
                    }
                  />
                </div>
              </div>
              <div>
                <Label>สีเน้น (Accent Color)</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.accentColor}
                    onChange={(e) =>
                      setForm({ ...form, accentColor: e.target.value })
                    }
                    className="h-9 w-12 cursor-pointer rounded border border-slate-200"
                  />
                  <Input
                    value={form.accentColor}
                    onChange={(e) =>
                      setForm({ ...form, accentColor: e.target.value })
                    }
                  />
                </div>
              </div>
              <div>
                <Label>เบอร์โทรศัพท์บริษัท</Label>
                <Input
                  value={form.contactPhone}
                  onChange={(e) =>
                    setForm({ ...form, contactPhone: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>อีเมลบริษัท</Label>
                <Input
                  value={form.contactEmail}
                  onChange={(e) =>
                    setForm({ ...form, contactEmail: e.target.value })
                  }
                />
              </div>
            </div>

            <div>
              <Label>ที่อยู่บริษัท</Label>
              <Textarea
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? "กำลังบันทึก..." : "บันทึกการตั้งค่า"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
