"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Shield, Trash2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";

interface PermItem {
  id: string;
  targetPartnerId: string;
  canViewLocations: boolean;
  canViewProjects: boolean;
  canViewFinancials: boolean;
  targetPartner: { id: string; partnerCode: string; fullName: string };
}

export function PartnerPermissionsEditor({
  viewerPartnerId,
  existingPermissions,
  allPartners,
}: {
  viewerPartnerId: string;
  existingPermissions: PermItem[];
  allPartners: Array<{ id: string; partnerCode: string; fullName: string; level: number }>;
}) {
  const router = useRouter();
  const [targetPartnerId, setTargetPartnerId] = React.useState("");
  const [canViewLocations, setCanViewLocations] = React.useState(true);
  const [canViewProjects, setCanViewProjects] = React.useState(true);
  const [canViewFinancials, setCanViewFinancials] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const handleAdd = async () => {
    if (!targetPartnerId) return;
    setSaving(true);
    await fetch(`/api/partners/${viewerPartnerId}/permissions`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetPartnerId,
        canViewLocations,
        canViewProjects,
        canViewFinancials,
      }),
    });
    setTargetPartnerId("");
    setSaving(false);
    router.refresh();
  };

  const handleRemove = async (targetId: string) => {
    await fetch(
      `/api/partners/${viewerPartnerId}/permissions?targetPartnerId=${targetId}`,
      { method: "DELETE" }
    );
    router.refresh();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#0F294A]" />
          สิทธิ์การดูข้อมูลเครือข่าย (Access Permissions)
        </CardTitle>
        <CardDescription>
          กำหนดว่าพาร์ทเนอร์รายนี้สามารถดูสถานที่ โครงการ หรือข้อมูลการเงินของพาร์ทเนอร์รายอื่นใดได้บ้าง
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <Select
            value={targetPartnerId}
            onChange={(e) => setTargetPartnerId(e.target.value)}
          >
            <option value="">เลือกพาร์ทเนอร์ที่ต้องการอนุญาต...</option>
            {allPartners.map((p) => (
              <option key={p.id} value={p.id}>
                {p.partnerCode} — {p.fullName} (Lv.{p.level})
              </option>
            ))}
          </Select>
          <div className="flex flex-wrap gap-4 text-xs text-slate-700">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={canViewLocations}
                onChange={(e) => setCanViewLocations(e.target.checked)}
              />
              ดูสถานที่
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={canViewProjects}
                onChange={(e) => setCanViewProjects(e.target.checked)}
              />
              ดูโครงการ
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={canViewFinancials}
                onChange={(e) => setCanViewFinancials(e.target.checked)}
              />
              ดูข้อมูลการเงิน
            </label>
          </div>
          <Button
            size="sm"
            onClick={handleAdd}
            disabled={!targetPartnerId || saving}
          >
            <Plus className="h-3.5 w-3.5" />
            บันทึกสิทธิ์
          </Button>
        </div>

        <div className="space-y-2">
          {existingPermissions.length === 0 ? (
            <p className="text-xs text-slate-400">
              ยังไม่มีการอนุญาตดูข้อมูลของพาร์ทเนอร์รายอื่น (เห็นเฉพาะข้อมูลตนเอง)
            </p>
          ) : (
            existingPermissions.map((perm) => (
              <div
                key={perm.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-800">
                    {perm.targetPartner.partnerCode} — {perm.targetPartner.fullName}
                  </p>
                  <p className="text-slate-500">
                    {[
                      perm.canViewLocations ? "สถานที่" : null,
                      perm.canViewProjects ? "โครงการ" : null,
                      perm.canViewFinancials ? "การเงิน" : null,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleRemove(perm.targetPartnerId)}
                >
                  <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                </Button>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
