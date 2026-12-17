"use client";

import * as React from "react";
import Link from "next/link";
import { Building2, ChevronDown, ExternalLink, Users } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { Button } from "@/components/ui/button";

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
}: {
  partners: NetworkPartnerNodeData[];
  companyName?: string;
  showRootCompany?: boolean;
  isAdmin?: boolean;
  showFinancials?: boolean;
}) {
  const level1 = React.useMemo(
    () => partners.filter((p) => !p.parentPartnerId || p.level === 1),
    [partners]
  );

  const [selectedId, setSelectedId] = React.useState<string | null>(
    level1[0]?.id ?? null
  );

  const selectedPartner =
    partners.find((p) => p.id === selectedId) ?? null;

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

      {/* Level 1 Partners */}
      <div className="relative w-full">
        {level1.length > 1 ? (
          <div className="mx-auto hidden h-0.5 w-2/3 max-w-3xl bg-slate-300 md:block" />
        ) : null}

        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-4 sm:grid-cols-2 md:flex md:flex-wrap md:justify-center md:gap-5">
          {level1.map((p) => {
            const isSelected = p.id === selectedId;
            return (
              <div
                key={p.id}
                className="flex flex-col items-center md:w-64"
              >
                <div className="hidden h-6 w-0.5 bg-slate-300 md:block" />
                <button
                  type="button"
                  onClick={() => setSelectedId(isSelected ? null : p.id)}
                  className={`w-full rounded-2xl border-2 p-4 text-center transition-all cursor-pointer ${
                    isSelected
                      ? "border-[#0F294A] bg-[#0F294A] text-white shadow-md"
                      : "border-slate-200 bg-white text-slate-900 hover:border-blue-400 hover:shadow-sm"
                  }`}
                >
                  <div className="flex flex-col items-center">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-full text-sm font-bold ${
                        isSelected
                          ? "bg-white/20 text-white"
                          : "bg-blue-50 text-[#0F294A]"
                      }`}
                    >
                      {p.fullName.slice(0, 2)}
                    </div>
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
                <Link href={`/partner?previewPartnerId=${selectedPartner.id}`}>
                  <Button size="sm" variant="outline">
                    <ExternalLink className="h-3.5 w-3.5" />
                    เปิดผังงานของ {selectedPartner.fullName}
                  </Button>
                </Link>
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
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0F294A] text-xs font-bold text-white">
                        {child.fullName.slice(0, 2)}
                      </div>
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
    </div>
  );
}
