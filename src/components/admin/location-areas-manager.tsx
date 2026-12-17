"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Layers, Plus, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LocationAreasManager({
  locationId,
  areas,
}: {
  locationId: string;
  areas: Array<{
    id: string;
    building: string | null;
    floor: string | null;
    zone: string | null;
    label: string;
  }>;
}) {
  const router = useRouter();
  const [building, setBuilding] = React.useState("");
  const [floor, setFloor] = React.useState("");
  const [zone, setZone] = React.useState("");
  const [label, setLabel] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const computedLabel =
      label.trim() ||
      [building.trim(), floor.trim(), zone.trim()].filter(Boolean).join(" — ");
    if (!computedLabel) return;

    setSaving(true);
    await fetch(`/api/locations/${locationId}/areas`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        building: building || null,
        floor: floor || null,
        zone: zone || null,
        label: computedLabel,
      }),
    });
    setBuilding("");
    setFloor("");
    setZone("");
    setLabel("");
    setSaving(false);
    router.refresh();
  };

  const handleDelete = async (areaId: string) => {
    if (!window.confirm("ยืนยันการลบพื้นที่ย่อยนี้?")) return;
    await fetch(`/api/locations/${locationId}/areas?areaId=${areaId}`, {
      method: "DELETE",
    });
    router.refresh();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <Layers className="h-4 w-4 text-[#0F294A]" />
          อาคาร / ชั้น / พื้นที่ย่อย ({areas.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 gap-2 sm:grid-cols-5"
        >
          <Input
            placeholder="อาคาร (เช่น อาคาร A)"
            value={building}
            onChange={(e) => setBuilding(e.target.value)}
          />
          <Input
            placeholder="ชั้น (เช่น ชั้น 1)"
            value={floor}
            onChange={(e) => setFloor(e.target.value)}
          />
          <Input
            placeholder="โซน/พื้นที่"
            value={zone}
            onChange={(e) => setZone(e.target.value)}
          />
          <Input
            placeholder="ชื่อแสดงผล (เช่น ชั้น 1)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
          <Button type="submit" disabled={saving}>
            <Plus className="h-4 w-4" />
            เพิ่มพื้นที่
          </Button>
        </form>

        <div className="flex flex-wrap gap-2">
          {areas.map((a) => (
            <div
              key={a.id}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
            >
              <span>{a.label}</span>
              <button
                type="button"
                onClick={() => handleDelete(a.id)}
                className="text-slate-400 hover:text-rose-600 cursor-pointer"
                title="ลบพื้นที่"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
