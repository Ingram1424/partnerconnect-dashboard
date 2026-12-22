"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  GitFork,
  RefreshCw,
  UserPlus,
  Users,
} from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";

export interface NetworkPartnerNodeData {
  id: string;
  partnerCode: string;
  fullName: string;
  avatarUrl?: string | null;
  company: string | null;
  position: string | null;
  partnerTier: string;
  level: number;
  parentPartnerId: string | null;
  status: "ACTIVE" | "SUSPENDED";
  locationCount: number;
  projectCount: number;
  subPartnerCount: number;
  totalProjectValue?: number;
  totalCommission?: number;
}

export function PartnerNetworkTree({
  partners,
  companyName = "Chang Pround Engineering",
  showRootCompany = true,
  isAdmin = false,
  showFinancials = false,
  suggestedCode = "PTN-001",
  suggestedUsername = "cpe01",
}: {
  partners: NetworkPartnerNodeData[];
  companyName?: string;
  showRootCompany?: boolean;
  isAdmin?: boolean;
  showFinancials?: boolean;
  suggestedCode?: string;
  suggestedUsername?: string;
}) {
  const router = useRouter();
  const level1 = React.useMemo(
    () => partners.filter((p) => !p.parentPartnerId || p.level === 1),
    [partners]
  );

  const [selectedId, setSelectedId] = React.useState<string | null>(
    level1[0]?.id ?? null
  );

  // Inline Add Sub-Partner Modal
  const [addSubOpen, setAddSubOpen] = React.useState(false);
  const [subName, setSubName] = React.useState("");
  const [subPhone, setSubPhone] = React.useState("");
  const [subEmail, setSubEmail] = React.useState("");
  const [subPosition, setSubPosition] = React.useState("");
  const [subCode, setSubCode] = React.useState(suggestedCode);
  const [subUsername, setSubUsername] = React.useState(suggestedUsername);
  const [subPassword, setSubPassword] = React.useState("");
  const [subError, setSubError] = React.useState<string | null>(null);
  const [savingSub, setSavingSub] = React.useState(false);
  const [copiedCreds, setCopiedCreds] = React.useState(false);

  const selectedPartner =
    partners.find((p) => p.id === selectedId) ?? null;

  const openAddSub = () => {
    setSubName("");
    setSubPhone("");
    setSubEmail("");
    setSubPosition("");
    setSubCode(suggestedCode);
    setSubUsername(suggestedUsername);
    setSubPassword(String(Math.floor(100000 + Math.random() * 900000)));
    setSubError(null);
    setCopiedCreds(false);
    setAddSubOpen(true);
  };

  const handleCreateSub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPartner) return;
    setSubError(null);
    setSavingSub(true);
    const res = await fetch("/api/partners", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        partnerCode: subCode,
        fullName: subName,
        phone: subPhone || null,
        email: subEmail || "",
        position: subPosition || null,
        parentPartnerId: selectedPartner.id,
        username: subUsername,
        password: subPassword,
      }),
    });
    const data = await res.json();
    setSavingSub(false);
    if (!res.ok) {
      setSubError(data.error || "เพิ่มพาร์ทเนอร์ย่อยไม่สำเร็จ");
      return;
    }
    setAddSubOpen(false);
    router.refresh();
  };

  const directChildren = React.useMemo(
    () =>
      selectedId
        ? partners.filter((p) => p.parentPartnerId === selectedId)
        : [],
    [partners, selectedId]
  );

  if (partners.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-400">
        ยังไม่มีข้อมูลเครือข่ายพาร์ทเนอร์
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center py-2">
      {/* Root Company Box */}
      {showRootCompany ? (
        <>
          <div className="w-full max-w-sm rounded-2xl bg-[#0F294A] px-6 py-5 text-center text-white shadow-md">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
              <Building2 className="h-6 w-6 text-white" />
            </div>
            <h2 className="mt-2.5 text-lg font-bold">{companyName}</h2>
            <p className="mt-0.5 text-xs text-slate-300">
              พาร์ทเนอร์หลัก {level1.length} คน • ทั้งหมด {partners.length} คน
            </p>
          </div>
          <div className="h-8 w-0.5 bg-slate-300" />
        </>
      ) : null}

      {/* Level 1 Partners — single horizontal scrollable row so connectors never cross rows */}
      <div className="relative w-full overflow-x-auto pb-2">
        <div className="mx-auto flex w-max min-w-full flex-col items-center px-2">
          {level1.length > 1 ? (
            <div
              className="hidden h-0.5 bg-slate-300 md:block"
              style={{
                width: `calc(100% - ${Math.round(100 / level1.length)}%)`,
              }}
            />
          ) : null}

          <div className="flex flex-col items-center gap-4 md:flex-row md:flex-nowrap md:items-stretch md:justify-center md:gap-5">
            {level1.map((p) => {
              const isSelected = p.id === selectedId;
              return (
                <div
                  key={p.id}
                  className="flex w-72 flex-col items-center md:w-60 shrink-0"
                >
                  <div className="hidden h-6 w-0.5 bg-slate-300 md:block" />
                  <button
                    type="button"
                    onClick={() => setSelectedId(isSelected ? null : p.id)}
                    className={`w-full flex-1 rounded-2xl border-2 p-4 text-center transition-all cursor-pointer ${
                      isSelected
                        ? "border-[#0F294A] bg-[#0F294A] text-white shadow-md"
                        : "border-slate-200 bg-white text-slate-900 hover:border-blue-400 hover:shadow-sm"
                    }`}
                  >
                    <div className="flex flex-col items-center">
                      {p.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.avatarUrl}
                          alt={p.fullName}
                          className="h-12 w-12 rounded-full border-2 border-white/80 object-cover shadow-xs"
                        />
                      ) : (
                        <div
                          className={`flex h-12 w-12 items-center justify-center rounded-full text-sm font-bold ${
                            isSelected
                              ? "bg-white/20 text-white"
                              : "bg-blue-50 text-[#0F294A]"
                          }`}
                        >
                          {p.fullName.slice(0, 2)}
                        </div>
                      )}
                    <span
                      className={`mt-2 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                        isSelected
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {p.partnerCode} • Lv.{p.level}
                    </span>
                    <p className="mt-1.5 text-sm font-bold">{p.fullName}</p>
                    <p
                      className={`line-clamp-1 text-xs ${
                        isSelected ? "text-slate-200" : "text-slate-500"
                      }`}
                    >
                      {p.company || p.position || p.partnerTier}
                    </p>
                    <div
                      className={`mt-2.5 flex items-center gap-1 text-xs font-medium ${
                        isSelected ? "text-blue-200" : "text-blue-700"
                      }`}
                    >
                      <Users className="h-3.5 w-3.5" />
                      <span>เครือข่าย {p.subPartnerCount} คน</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${
                          isSelected ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Level 2: Direct Sub-Partners of Selected Primary Partner */}
      {selectedPartner ? (
        <div className="flex w-full max-w-5xl flex-col items-center">
          <div className="h-8 w-0.5 bg-[#0F294A]" />

          <div className="w-full rounded-2xl border-2 border-[#0F294A]/15 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  เครือข่ายติดตัวของ {selectedPartner.fullName} (
                  {directChildren.length} คน)
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedPartner.partnerCode} • แสดงระดับลูกทีมติดตัว (2 ชั้น)
                </p>
              </div>
              {isAdmin ? (
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={openAddSub} className="rounded-xl">
                    <UserPlus className="h-3.5 w-3.5" />
                    เพิ่มพาร์ทเนอร์ย่อยใต้คนนี้
                  </Button>
                  <Link href={`/partner?previewPartnerId=${selectedPartner.id}`}>
                    <Button size="sm" variant="outline" className="rounded-xl">
                      <ExternalLink className="h-3.5 w-3.5" />
                      เปิดผังงาน
                    </Button>
                  </Link>
                </div>
              ) : null}
            </div>

            {directChildren.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                ยังไม่มีพาร์ทเนอร์ย่อยภายใต้ {selectedPartner.fullName}
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {directChildren.map((child) => (
                  <div
                    key={child.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex items-center gap-3">
                      {child.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={child.avatarUrl}
                          alt={child.fullName}
                          className="h-11 w-11 shrink-0 rounded-full border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0F294A] text-xs font-bold text-white">
                          {child.fullName.slice(0, 2)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] font-semibold text-blue-700">
                          {child.partnerCode} • Lv.{child.level}
                        </p>
                        <p className="truncate text-sm font-bold text-slate-900">
                          {child.fullName}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {child.position || child.company || child.partnerTier}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-200/80 pt-2.5 text-xs text-slate-600">
                      <span>
                        {child.locationCount} สถานที่ / {child.projectCount} งาน
                      </span>
                      {showFinancials && child.totalProjectValue !== undefined ? (
                        <span className="font-semibold text-[#0F294A]">
                          {formatCurrency(child.totalProjectValue, {
                            withSymbol: true,
                          })}
                        </span>
                      ) : null}
                    </div>

                    {isAdmin ? (
                      <Link
                        href={`/partner?previewPartnerId=${child.id}`}
                        className="mt-3 block"
                      >
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full bg-white text-xs"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          ดูผังงาน
                        </Button>
                      </Link>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* Inline Add Sub-Partner Modal */}
      {isAdmin && selectedPartner ? (
        <Modal
          open={addSubOpen}
          onClose={() => setAddSubOpen(false)}
          title="เพิ่มพาร์ทเนอร์ย่อย (ลูกทีม)"
          maxWidthClass="max-w-md"
        >
          <form onSubmit={handleCreateSub} className="space-y-4">
            {subError ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {subError}
              </div>
            ) : null}

            <div className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-[#0F294A]">
              <GitFork className="h-4 w-4 shrink-0 text-blue-600" />
              <span>
                ภายใต้ต้นสาย:{" "}
                <strong>
                  {selectedPartner.fullName} ({selectedPartner.partnerCode})
                </strong>
              </span>
            </div>

            <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0F294A]">
                  บัญชีเข้าใช้งาน (อัตโนมัติ)
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(
                      `Username: ${subUsername}\nPassword: ${subPassword}`
                    );
                    setCopiedCreds(true);
                    setTimeout(() => setCopiedCreds(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200 cursor-pointer"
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
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <Label>Username *</Label>
                  <Input
                    required
                    value={subUsername}
                    onChange={(e) => setSubUsername(e.target.value)}
                    className="bg-white font-mono font-semibold"
                  />
                </div>
                <div>
                  <Label>รหัสผ่าน 6 หลัก *</Label>
                  <div className="flex gap-1">
                    <Input
                      required
                      minLength={6}
                      value={subPassword}
                      onChange={(e) => setSubPassword(e.target.value)}
                      className="bg-white font-mono font-semibold"
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      className="bg-white"
                      onClick={() =>
                        setSubPassword(
                          String(Math.floor(100000 + Math.random() * 900000))
                        )
                      }
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label>ชื่อ–นามสกุล *</Label>
                <Input
                  required
                  autoFocus
                  value={subName}
                  onChange={(e) => setSubName(e.target.value)}
                  placeholder="กรอกชื่อพาร์ทเนอร์ย่อย"
                />
              </div>
              <div>
                <Label>เบอร์โทรศัพท์</Label>
                <Input
                  value={subPhone}
                  onChange={(e) => setSubPhone(e.target.value)}
                />
              </div>
              <div>
                <Label>อีเมล</Label>
                <Input
                  type="email"
                  value={subEmail}
                  onChange={(e) => setSubEmail(e.target.value)}
                />
              </div>
              <div>
                <Label>ตำแหน่ง</Label>
                <Input
                  value={subPosition}
                  onChange={(e) => setSubPosition(e.target.value)}
                />
              </div>
              <div>
                <Label>รหัสพาร์ทเนอร์</Label>
                <Input
                  required
                  value={subCode}
                  onChange={(e) => setSubCode(e.target.value)}
                  className="font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddSubOpen(false)}
              >
                ยกเลิก
              </Button>
              <Button type="submit" disabled={savingSub}>
                {savingSub ? "กำลังบันทึก..." : "สร้างพาร์ทเนอร์ย่อย"}
              </Button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
