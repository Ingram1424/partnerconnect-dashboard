"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building,
  Building2,
  Camera,
  ChevronDown,
  Edit2,
  ExternalLink,
  Factory,
  FolderKanban,
  GitFork,
  Home,
  Hospital,
  Hotel,
  KeyRound,
  Mail,
  MapPin,
  Phone,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import type {
  CommissionCalcMethod,
  CommissionStatus,
  CommissionType,
  LocationType,
  ProjectStatus,
} from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import {
  LOCATION_TYPE_LABELS,
  PROJECT_STATUS_COLORS,
  PROJECT_STATUS_LABELS,
} from "@/lib/constants";
import { formatCurrency, roundHalfUp } from "@/lib/format";
import type { NetworkPartnerNodeData } from "@/components/network/partner-network-tree";

export interface PortalCommissionItem {
  id: string;
  partnerId: string;
  partnerName: string;
  partnerCode: string;
  commissionType: CommissionType;
  calcMethod: CommissionCalcMethod;
  ratePercent: number | null;
  amount: number;
  paidAmount: number;
  status: CommissionStatus;
}

export interface PortalProjectItem {
  id: string;
  projectCode: string;
  title: string;
  areaId: string | null;
  areaLabel: string | null;
  projectValue: number;
  myCommission: number;
  myCommissionId: string | null;
  myCommissionMethod: CommissionCalcMethod;
  myCommissionRate: number | null;
  commissions?: PortalCommissionItem[];
  status: ProjectStatus;
}

export interface PortalLocationItem {
  id: string;
  name: string;
  type: LocationType;
  province: string | null;
  areas: Array<{ id: string; label: string }>;
  projects: PortalProjectItem[];
  totalValue: number;
  totalCommission: number;
}

export interface PortalPartnerProfile {
  id: string;
  userId: string;
  username: string;
  partnerCode: string;
  fullName: string;
  avatarUrl: string | null;
  position: string | null;
  company: string | null;
  partnerTier: string;
  level: number;
  phone: string | null;
  email: string | null;
}

function getLocationIconStyle(type: LocationType, isSelected: boolean) {
  if (isSelected) return "bg-white/15 text-white ring-1 ring-white/20";
  switch (type) {
    case "HOSPITAL":
      return "bg-sky-50 text-sky-700 ring-1 ring-sky-200/70";
    case "CONDOMINIUM":
      return "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/70";
    case "HOUSE":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70";
    case "OFFICE_BUILDING":
      return "bg-blue-50 text-[#0F294A] ring-1 ring-blue-200/70";
    case "HOTEL":
      return "bg-amber-50 text-amber-700 ring-1 ring-amber-200/70";
    case "FACTORY":
      return "bg-violet-50 text-violet-700 ring-1 ring-violet-200/70";
    default:
      return "bg-slate-100 text-slate-700 ring-1 ring-slate-200/70";
  }
}

function LocationIcon({ type }: { type: LocationType }) {
  const cls = "h-5 w-5";
  switch (type) {
    case "HOSPITAL":
      return <Hospital className={cls} />;
    case "CONDOMINIUM":
      return <Building2 className={cls} />;
    case "HOUSE":
      return <Home className={cls} />;
    case "OFFICE_BUILDING":
      return <Building className={cls} />;
    case "HOTEL":
      return <Hotel className={cls} />;
    case "FACTORY":
      return <Factory className={cls} />;
    default:
      return <MapPin className={cls} />;
  }
}

export function PartnerTreePortal({
  partner,
  locations,
  networkNodes,
  totals,
  canEdit,
  allPartners = [],
  suggestedSubCode,
  suggestedSubUsername,
}: {
  partner: PortalPartnerProfile;
  locations: PortalLocationItem[];
  networkNodes: NetworkPartnerNodeData[];
  totals: {
    totalProjectValue: number;
    totalCommission: number;
    paidCommission: number;
    pendingCommission: number;
    subPartnersCount: number;
  };
  canEdit: boolean;
  allPartners?: Array<{
    id: string;
    partnerCode: string;
    fullName: string;
    level: number;
  }>;
  suggestedSubCode: string;
  suggestedSubUsername: string;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<"tree" | "network">("tree");
  const [selectedLocId, setSelectedLocId] = React.useState<string | null>(
    locations[0]?.id ?? null
  );
  const [uploadingAvatar, setUploadingAvatar] = React.useState(false);

  // Admin: Edit Partner Profile & Reset Password Modal
  const [editProfileOpen, setEditProfileOpen] = React.useState(false);
  const [pfName, setPfName] = React.useState(partner.fullName);
  const [pfPosition, setPfPosition] = React.useState(partner.position || "");
  const [pfCompany, setPfCompany] = React.useState(partner.company || "");
  const [pfPhone, setPfPhone] = React.useState(partner.phone || "");
  const [pfEmail, setPfEmail] = React.useState(partner.email || "");
  const [pfNewPassword, setPfNewPassword] = React.useState("");
  const [savingProfile, setSavingProfile] = React.useState(false);

  // Admin: Add / Edit Location Modal
  const [locModalOpen, setLocModalOpen] = React.useState(false);
  const [editingLoc, setEditingLoc] = React.useState<PortalLocationItem | null>(
    null
  );
  const [locName, setLocName] = React.useState("");
  const [locType, setLocType] = React.useState<LocationType>("CONDOMINIUM");
  const [locProvince, setLocProvince] = React.useState("กรุงเทพมหานคร");
  const [locAreas, setLocAreas] = React.useState("ชั้น 1");
  const [savingLoc, setSavingLoc] = React.useState(false);

  // Admin: Add / Edit Project + Multi-Recipient Commissions Modal (BUG-12)
  type DraftComm = {
    id?: string;
    partnerId: string;
    commissionType: CommissionType;
    calcMethod: CommissionCalcMethod;
    amount: string;
    ratePercent: string;
    status: "PENDING_APPROVAL" | "UNPAID";
    paidAmount?: number;
  };

  const [prjModalOpen, setPrjModalOpen] = React.useState(false);
  const [editingPrj, setEditingPrj] = React.useState<PortalProjectItem | null>(
    null
  );
  const [prjTitle, setPrjTitle] = React.useState("");
  const [prjAreaId, setPrjAreaId] = React.useState("");
  const [prjValue, setPrjValue] = React.useState("");
  const [prjCommRows, setPrjCommRows] = React.useState<DraftComm[]>([]);
  const [prjStatus, setPrjStatus] =
    React.useState<ProjectStatus>("IN_PROGRESS");
  const [savingPrj, setSavingPrj] = React.useState(false);

  const computeRowAmount = (row: DraftComm, valStr: string) => {
    if (row.calcMethod === "PERCENTAGE") {
      return roundHalfUp(
        ((Number(valStr) || 0) * (Number(row.ratePercent) || 0)) / 100,
        2
      );
    }
    return roundHalfUp(Number(row.amount) || 0, 2);
  };

  // Admin: Add Sub-Partner Modal
  const [addSubOpen, setAddSubOpen] = React.useState(false);
  const [subCode, setSubCode] = React.useState(suggestedSubCode);
  const [subName, setSubName] = React.useState("");
  const [subPosition, setSubPosition] = React.useState("");
  const [subPhone, setSubPhone] = React.useState("");
  const [subEmail, setSubEmail] = React.useState("");
  const [subUsername, setSubUsername] = React.useState(suggestedSubUsername);
  const [subPassword, setSubPassword] = React.useState("");
  const [subError, setSubError] = React.useState<string | null>(null);
  const [savingSub, setSavingSub] = React.useState(false);

  const openAddSubPartner = () => {
    setSubCode(suggestedSubCode);
    setSubUsername(suggestedSubUsername);
    setSubPassword(String(Math.floor(100000 + Math.random() * 900000)));
    setSubError(null);
    setAddSubOpen(true);
  };

  const selectedLocation =
    locations.find((l) => l.id === selectedLocId) ?? null;

  // Direct sub-partners (2-level clean tree: Partner -> Direct Sub-Partners)
  const directSubPartners = React.useMemo(
    () => networkNodes.filter((n) => n.parentPartnerId === partner.id),
    [networkNodes, partner.id]
  );

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`/api/partners/${partner.id}/avatar`, {
      method: "POST",
      body: fd,
    });
    setUploadingAvatar(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      window.alert(d.error || "อัปโหลดรูปไม่สำเร็จ");
      return;
    }
    router.refresh();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    const endpoint = canEdit
      ? `/api/partners/${partner.id}`
      : "/api/account/profile";
    const res = await fetch(endpoint, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: pfName,
        position: pfPosition || null,
        company: pfCompany || null,
        phone: pfPhone || null,
        email: pfEmail || "",
      }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      window.alert(d.error || "บันทึกข้อมูลโปรไฟล์ไม่สำเร็จ");
      setSavingProfile(false);
      return;
    }
    if (canEdit && pfNewPassword.trim().length >= 6) {
      await fetch(`/api/users/${partner.userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword: pfNewPassword.trim() }),
      });
    }
    setSavingProfile(false);
    setPfNewPassword("");
    setEditProfileOpen(false);
    router.refresh();
  };

  const openAddLocation = () => {
    setEditingLoc(null);
    setLocName("");
    setLocType("CONDOMINIUM");
    setLocProvince("กรุงเทพมหานคร");
    setLocAreas("ชั้น 1");
    setLocModalOpen(true);
  };

  const openEditLocation = (loc: PortalLocationItem) => {
    setEditingLoc(loc);
    setLocName(loc.name);
    setLocType(loc.type);
    setLocProvince(loc.province || "");
    setLocModalOpen(true);
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLoc(true);
    const res = await fetch(
      editingLoc ? `/api/locations/${editingLoc.id}` : "/api/locations",
      {
        method: editingLoc ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingLoc
            ? {
                name: locName,
                type: locType,
                province: locProvince || null,
              }
            : {
                name: locName,
                type: locType,
                province: locProvince || null,
                referredByPartnerId: partner.id,
                initialAreas: locAreas
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .map((label) => ({ label })),
              }
        ),
      }
    );
    setSavingLoc(false);
    if (res.ok) {
      const data = await res.json();
      setLocModalOpen(false);
      if (!editingLoc && data.location?.id) setSelectedLocId(data.location.id);
      router.refresh();
    }
  };

  const handleDeleteLocation = async (loc: PortalLocationItem) => {
    if (!window.confirm(`ยืนยันการลบสถานที่ "${loc.name}"?`)) return;
    const res = await fetch(`/api/locations/${loc.id}`, { method: "DELETE" });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      window.alert(d.error || "ไม่สามารถลบสถานที่ที่มีงานผูกอยู่ได้");
      return;
    }
    setSelectedLocId(null);
    router.refresh();
  };

  const openAddProject = () => {
    if (!selectedLocation) return;
    setEditingPrj(null);
    setPrjTitle("");
    setPrjAreaId(selectedLocation.areas[0]?.id || "");
    setPrjValue("");
    setPrjCommRows([
      {
        partnerId: partner.id,
        commissionType: "DIRECT",
        calcMethod: "FIXED",
        amount: "",
        ratePercent: "3",
        status: "UNPAID",
      },
    ]);
    setPrjStatus("IN_PROGRESS");
    setPrjModalOpen(true);
  };

  const openEditProject = (prj: PortalProjectItem) => {
    setEditingPrj(prj);
    setPrjTitle(prj.title);
    setPrjAreaId(prj.areaId || "");
    setPrjValue(String(prj.projectValue));
    const existingRows: DraftComm[] =
      prj.commissions && prj.commissions.length > 0
        ? prj.commissions.map((c) => ({
            id: c.id,
            partnerId: c.partnerId,
            commissionType: c.commissionType,
            calcMethod: c.calcMethod,
            amount: String(c.amount),
            ratePercent: c.ratePercent != null ? String(c.ratePercent) : "3",
            status: c.status === "PENDING_APPROVAL" ? "PENDING_APPROVAL" : "UNPAID",
            paidAmount: c.paidAmount,
          }))
        : [
            {
              partnerId: partner.id,
              commissionType: "DIRECT",
              calcMethod: prj.myCommissionMethod || "FIXED",
              amount: prj.myCommission > 0 ? String(prj.myCommission) : "",
              ratePercent:
                prj.myCommissionRate != null ? String(prj.myCommissionRate) : "3",
              status: "UNPAID",
            },
          ];
    setPrjCommRows(existingRows);
    setPrjStatus(prj.status);
    setPrjModalOpen(true);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLocation) return;
    setSavingPrj(true);
    const valNum = Number(prjValue) || 0;

    if (editingPrj) {
      await fetch(`/api/projects/${editingPrj.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: prjTitle,
          locationAreaId: prjAreaId || null,
          projectValue: valNum,
          status: prjStatus,
        }),
      });

      const keptIds = new Set(prjCommRows.map((r) => r.id).filter(Boolean));
      const oldRows = editingPrj.commissions || [];
      for (const old of oldRows) {
        if (!keptIds.has(old.id) && old.paidAmount === 0) {
          await fetch(`/api/commissions/${old.id}`, { method: "DELETE" });
        }
      }

      for (const row of prjCommRows) {
        const amt = computeRowAmount(row, prjValue);
        if (row.id) {
          await fetch(`/api/commissions/${row.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              commissionType: row.commissionType,
              calcMethod: row.calcMethod,
              ratePercent:
                row.calcMethod === "PERCENTAGE"
                  ? Number(row.ratePercent) || 0
                  : null,
              amount: amt,
              status: row.status,
            }),
          });
        } else if (amt > 0) {
          await fetch("/api/commissions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              projectId: editingPrj.id,
              partnerId: row.partnerId,
              commissionType: row.commissionType,
              calcMethod: row.calcMethod,
              ratePercent:
                row.calcMethod === "PERCENTAGE"
                  ? Number(row.ratePercent) || 0
                  : null,
              amount: amt,
              status: row.status,
            }),
          });
        }
      }
    } else {
      const validComms = prjCommRows
        .map((row) => ({
          partnerId: row.partnerId,
          commissionType: row.commissionType,
          calcMethod: row.calcMethod,
          ratePercent:
            row.calcMethod === "PERCENTAGE"
              ? Number(row.ratePercent) || 0
              : null,
          amount: computeRowAmount(row, prjValue),
          status: row.status,
        }))
        .filter((c) => c.amount > 0);

      await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: prjTitle,
          locationId: selectedLocation.id,
          locationAreaId: prjAreaId || null,
          referredByPartnerId: partner.id,
          projectValue: valNum,
          status: prjStatus,
          ...(validComms.length > 0 ? { commissions: validComms } : {}),
        }),
      });
    }

    setSavingPrj(false);
    setPrjModalOpen(false);
    router.refresh();
  };

  const handleDeleteProject = async (prj: PortalProjectItem) => {
    if (!window.confirm(`ยืนยันการลบงาน "${prj.title}"?`)) return;
    const res = await fetch(`/api/projects/${prj.id}`, { method: "DELETE" });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      window.alert(d.error || "ไม่สามารถลบโครงการที่มีการจ่ายเงินแล้วได้");
      return;
    }
    router.refresh();
  };

  const handleCreateSubPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubError(null);
    setSavingSub(true);
    const res = await fetch("/api/partners", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        partnerCode: subCode,
        fullName: subName,
        position: subPosition || null,
        phone: subPhone || null,
        email: subEmail || "",
        parentPartnerId: partner.id,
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
    setSubName("");
    setSubUsername("");
    setSubPassword("");
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Clean 2-Tab Navigation */}
      <div className="flex justify-center">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab("tree")}
            className={`inline-flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold transition cursor-pointer ${
              activeTab === "tree"
                ? "bg-[var(--brand-primary)] text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FolderKanban className="h-4 w-4" />
            ผังสถานที่และโครงการ ({locations.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("network")}
            className={`inline-flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold transition cursor-pointer ${
              activeTab === "network"
                ? "bg-[var(--brand-primary)] text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <GitFork className="h-4 w-4" />
            เครือข่ายของฉัน ({directSubPartners.length})
          </button>
        </div>
      </div>

      {activeTab === "tree" ? (
        <div className="flex flex-col items-center">
          {/* LEVEL 0: Centered Executive Profile Box */}
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-lg shadow-slate-900/5">
            {/* Premium Navy Gradient Cover */}
            <div className="relative h-20 bg-gradient-to-r from-[#0B1E38] via-[#12325B] to-[#1E4E8C]">
              <div
                className="absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 20% 50%, #60a5fa 0%, transparent 50%), radial-gradient(circle at 80% 30%, #93c5fd 0%, transparent 40%)",
                }}
              />
            </div>

            <div className="flex flex-col items-center px-6 pb-6 text-center">
              <div className="relative -mt-12">
                {partner.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={partner.avatarUrl}
                    alt={partner.fullName}
                    className="h-24 w-24 rounded-full border-4 border-white bg-white object-cover shadow-md"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-[#0F294A] to-[#2563EB] text-2xl font-bold text-white shadow-md">
                    {partner.fullName.slice(0, 2)}
                  </div>
                )}

                <label
                  className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white shadow-sm transition hover:scale-105 hover:bg-blue-700"
                  title="เปลี่ยนรูปโปรไฟล์"
                >
                  <Camera className="h-4 w-4" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingAvatar}
                    onChange={handleAvatarUpload}
                  />
                </label>
              </div>

              <span className="mt-3 rounded-full border border-blue-100 bg-blue-50/90 px-3 py-0.5 font-mono text-[11px] font-semibold text-blue-700">
                {partner.partnerCode} • {partner.partnerTier}
              </span>

              <h1 className="mt-2 text-xl font-bold tracking-tight text-slate-900">
                {partner.fullName}
              </h1>
              <p className="text-sm font-medium text-slate-600">
                {partner.position || "พาร์ทเนอร์ทางธุรกิจ"}
              </p>
              {partner.company ? (
                <p className="text-xs text-slate-400">{partner.company}</p>
              ) : null}

              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  {partner.phone || "—"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {partner.email || "—"}
                </span>
              </div>

              {/* Clean Compact Financial Strip */}
              <div className="mt-4 grid w-full grid-cols-3 gap-2 rounded-2xl border border-slate-100 bg-slate-50/90 p-3 text-center">
                <div>
                  <p className="text-[11px] text-slate-500">มูลค่างานรวม</p>
                  <p className="mt-0.5 text-sm font-bold text-[#0F294A]">
                    {formatCurrency(totals.totalProjectValue, {
                      withSymbol: true,
                    })}
                  </p>
                </div>
                <div className="border-x border-slate-200/80">
                  <p className="text-[11px] text-slate-500">ส่วนแบ่งการตลาดรวม</p>
                  <p className="mt-0.5 text-sm font-bold text-blue-700">
                    {formatCurrency(totals.totalCommission, {
                      withSymbol: true,
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">รับแล้ว / รอจ่าย</p>
                  <p className="mt-0.5 text-xs font-bold text-emerald-700">
                    {formatCurrency(totals.paidCommission, { withSymbol: true })}
                    <span className="text-slate-400"> / </span>
                    <span className="text-amber-600">
                      {formatCurrency(totals.pendingCommission, {
                        withSymbol: true,
                      })}
                    </span>
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEditProfileOpen(true)}
                  className="rounded-xl"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  {canEdit ? "แก้ไขโปรไฟล์ / บัญชี" : "แก้ไขโปรไฟล์"}
                </Button>
                {canEdit ? (
                  <Button
                    size="sm"
                    onClick={openAddLocation}
                    className="rounded-xl"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    เพิ่มสถานที่ใหม่
                  </Button>
                ) : null}
              </div>
            </div>
          </div>

          {/* TREE CONNECTOR: Vertical Stem + Junction Dot */}
          <div className="flex flex-col items-center">
            <div className="h-7 w-0.5 bg-slate-300" />
            {locations.length > 0 ? (
              <div className="h-2.5 w-2.5 rounded-full bg-[#0F294A] ring-4 ring-blue-100" />
            ) : null}
          </div>

          {/* LEVEL 1: Location Branches with Exact Zero-Overhang Connectors */}
          {locations.length === 0 ? (
            <div className="w-full max-w-md rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <MapPin className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-medium text-slate-600">
                ยังไม่มีสถานที่ในผังนี้
              </p>
              {canEdit ? (
                <Button size="sm" className="mt-3" onClick={openAddLocation}>
                  <Plus className="h-3.5 w-3.5" />
                  เพิ่มสถานที่แรก
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="w-full max-w-5xl">
              <div className="grid grid-cols-1 gap-4 pt-3 sm:grid-cols-2 md:flex md:items-stretch md:justify-center md:gap-0 md:pt-0">
                {locations.map((loc, idx) => {
                  const isSelected = loc.id === selectedLocId;
                  const isFirst = idx === 0;
                  const isLast = idx === locations.length - 1;
                  return (
                    <div
                      key={loc.id}
                      className="relative flex flex-col items-center md:flex-1 md:max-w-[248px] md:px-2.5"
                    >
                      {/* Exact horizontal connector bar (starts at center of first, ends at center of last) */}
                      {locations.length > 1 ? (
                        <div className="hidden w-full md:flex">
                          <div
                            className={`h-0.5 flex-1 ${
                              isFirst ? "bg-transparent" : "bg-slate-300"
                            }`}
                          />
                          <div
                            className={`h-0.5 flex-1 ${
                              isLast ? "bg-transparent" : "bg-slate-300"
                            }`}
                          />
                        </div>
                      ) : null}

                      {/* Vertical drop stem */}
                      <div className="hidden h-6 w-0.5 bg-slate-300 md:block" />

                      <button
                        type="button"
                        onClick={() =>
                          setSelectedLocId(isSelected ? null : loc.id)
                        }
                        className={`flex h-full w-full flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-200 cursor-pointer ${
                          isSelected
                            ? "border-[#0F294A] bg-gradient-to-br from-[#0B1E38] via-[#12325B] to-[#1A437A] text-white shadow-lg shadow-[#0F294A]/20 -translate-y-0.5"
                            : "border-slate-200/90 bg-white text-slate-900 shadow-xs hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${getLocationIconStyle(
                                loc.type,
                                isSelected
                              )}`}
                            >
                              <LocationIcon type={loc.type} />
                            </div>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                                isSelected
                                  ? "bg-white/15 text-blue-100"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {LOCATION_TYPE_LABELS[loc.type]}
                            </span>
                          </div>

                          <h3 className="mt-3 line-clamp-2 text-sm font-bold leading-snug">
                            {loc.name}
                          </h3>
                        </div>

                        <div className="mt-3">
                          <div
                            className={`flex items-center justify-between text-xs ${
                              isSelected ? "text-slate-200" : "text-slate-500"
                            }`}
                          >
                            <span>{loc.projects.length} งาน / โปรเจค</span>
                            <ChevronDown
                              className={`h-4 w-4 transition-transform duration-200 ${
                                isSelected ? "rotate-180 text-white" : ""
                              }`}
                            />
                          </div>

                          <div
                            className={`mt-2.5 flex items-center justify-between border-t pt-2.5 text-xs font-semibold ${
                              isSelected
                                ? "border-white/15 text-blue-200"
                                : "border-slate-100 text-blue-700"
                            }`}
                          >
                            <span className="font-normal opacity-80">
                              ส่วนแบ่งการตลาด
                            </span>
                            <span>
                              {formatCurrency(loc.totalCommission, {
                                withSymbol: true,
                              })}
                            </span>
                          </div>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* LEVEL 2: Projects List of the Clicked Location */}
          {selectedLocation ? (
            <div className="flex w-full max-w-4xl flex-col items-center">
              <div className="flex flex-col items-center">
                <div className="h-7 w-0.5 bg-[#0F294A]" />
                <div className="h-2.5 w-2.5 rounded-full bg-blue-600 ring-4 ring-blue-100" />
              </div>

              <div className="mt-1 w-full overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-lg shadow-slate-900/5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 via-white to-blue-50/40 px-6 py-4">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0F294A] to-[#1D4ED8] text-white shadow-xs">
                      <LocationIcon type={selectedLocation.type} />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        {selectedLocation.name}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {LOCATION_TYPE_LABELS[selectedLocation.type]}
                        {selectedLocation.province
                          ? ` • ${selectedLocation.province}`
                          : ""}{" "}
                        • ทั้งหมด {selectedLocation.projects.length} รายการงาน
                      </p>
                    </div>
                  </div>

                  {canEdit ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditLocation(selectedLocation)}
                        className="rounded-xl"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                        แก้สถานที่
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeleteLocation(selectedLocation)}
                        className="rounded-xl"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                      </Button>
                      <Button
                        size="sm"
                        onClick={openAddProject}
                        className="rounded-xl"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        เพิ่มงาน / โปรเจค
                      </Button>
                    </div>
                  ) : null}
                </div>

                {selectedLocation.projects.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-400">
                    ยังไม่มีรายการงานหรือโปรเจคในสถานที่นี้
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-100 bg-slate-50/60 text-xs font-semibold text-slate-500">
                        <tr>
                          <th className="px-6 py-3">ชื่องาน / โปรเจค</th>
                          <th className="px-5 py-3">สถานะ</th>
                          <th className="px-5 py-3 text-right">มูลค่างาน</th>
                          <th className="px-6 py-3 text-right">
                            ส่วนแบ่งการตลาด
                          </th>
                          {canEdit ? (
                            <th className="px-4 py-3 text-right">จัดการ</th>
                          ) : null}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedLocation.projects.map((prj) => (
                          <tr
                            key={prj.id}
                            className="transition-colors hover:bg-blue-50/30"
                          >
                            <td className="px-6 py-4">
                              <p className="font-semibold text-slate-900">
                                {prj.title}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {prj.areaLabel ? `${prj.areaLabel} • ` : ""}
                                <span className="font-mono text-slate-400">
                                  {prj.projectCode}
                                </span>
                              </p>
                            </td>
                            <td className="px-5 py-4">
                              <Badge className={PROJECT_STATUS_COLORS[prj.status]}>
                                {PROJECT_STATUS_LABELS[prj.status]}
                              </Badge>
                            </td>
                            <td className="px-5 py-4 text-right font-semibold text-slate-900">
                              {formatCurrency(prj.projectValue, {
                                withSymbol: true,
                              })}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <span className="inline-block rounded-lg bg-blue-50 px-2.5 py-1 font-bold text-blue-700">
                                {formatCurrency(prj.myCommission, {
                                  withSymbol: true,
                                })}
                              </span>
                            </td>
                            {canEdit ? (
                              <td className="px-4 py-4 text-right">
                                <div className="flex justify-end gap-1">
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => openEditProject(prj)}
                                    title="แก้ไขงาน / มูลค่า / ส่วนแบ่ง"
                                  >
                                    <Edit2 className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleDeleteProject(prj)}
                                    title="ลบงาน"
                                  >
                                    <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                                  </Button>
                                </div>
                              </td>
                            ) : null}
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="border-t-2 border-slate-200/80 bg-slate-50/90 font-bold">
                        <tr>
                          <td colSpan={2} className="px-6 py-4 text-slate-900">
                            รวมทั้งหมด ({selectedLocation.name})
                          </td>
                          <td className="px-5 py-4 text-right text-base text-[#0F294A]">
                            {formatCurrency(selectedLocation.totalValue, {
                              withSymbol: true,
                            })}
                          </td>
                          <td className="px-6 py-4 text-right text-base text-blue-700">
                            {formatCurrency(selectedLocation.totalCommission, {
                              withSymbol: true,
                            })}
                          </td>
                          {canEdit ? <td /> : null}
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        /* TAB 2: Clean 2-Level Static Tree Diagram (Matches Location Tree!) */
        <div className="flex flex-col items-center">
          {/* LEVEL 1: Root Partner Box */}
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-lg shadow-slate-900/5">
            <div className="h-16 bg-gradient-to-r from-[#0B1E38] via-[#12325B] to-[#1E4E8C]" />
            <div className="flex flex-col items-center px-6 pb-6 text-center">
              <div className="-mt-10">
                {partner.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={partner.avatarUrl}
                    alt={partner.fullName}
                    className="h-20 w-20 rounded-full border-4 border-white bg-white object-cover shadow-md"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-[#0F294A] to-[#2563EB] text-xl font-bold text-white shadow-md">
                    {partner.fullName.slice(0, 2)}
                  </div>
                )}
              </div>

              <span className="mt-3 rounded-full border border-blue-100 bg-blue-50 px-3 py-0.5 font-mono text-[11px] font-semibold text-blue-700">
                {partner.partnerCode} • Lv.{partner.level}
              </span>
              <h2 className="mt-1.5 text-lg font-bold text-slate-900">
                {partner.fullName}
              </h2>
              <p className="text-xs text-slate-500">
                {partner.position || partner.partnerTier}
              </p>

              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1 text-xs font-medium text-slate-700">
                <Users className="h-3.5 w-3.5 text-[#0F294A]" />
                เครือข่ายติดตัว {directSubPartners.length} คน
              </div>

              {canEdit ? (
                <div className="mt-4">
                  <Button
                    size="sm"
                    onClick={openAddSubPartner}
                    className="rounded-xl"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    เพิ่มพาร์ทเนอร์ย่อยในเครือข่ายนี้
                  </Button>
                </div>
              ) : null}
            </div>
          </div>

          {/* TREE CONNECTOR */}
          <div className="flex flex-col items-center">
            <div className="h-7 w-0.5 bg-slate-300" />
            {directSubPartners.length > 0 ? (
              <div className="h-2.5 w-2.5 rounded-full bg-[#0F294A] ring-4 ring-blue-100" />
            ) : null}
          </div>

          {/* LEVEL 2: Direct Sub-Partners */}
          {directSubPartners.length === 0 ? (
            <div className="w-full max-w-md rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <Users className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-medium text-slate-600">
                ยังไม่มีพาร์ทเนอร์ย่อยในเครือข่ายนี้
              </p>
              {canEdit ? (
                <Button
                  size="sm"
                  className="mt-3 rounded-xl"
                  onClick={openAddSubPartner}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  เพิ่มพาร์ทเนอร์ย่อยคนแรก
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="w-full max-w-5xl">
              <div className="grid grid-cols-1 gap-4 pt-3 sm:grid-cols-2 md:flex md:items-stretch md:justify-center md:gap-0 md:pt-0">
                {directSubPartners.map((sub, idx) => {
                  const isFirst = idx === 0;
                  const isLast = idx === directSubPartners.length - 1;
                  return (
                    <div
                      key={sub.id}
                      className="flex flex-col items-center md:flex-1 md:max-w-[280px] md:px-3"
                    >
                      {directSubPartners.length > 1 ? (
                        <div className="hidden w-full md:flex">
                          <div
                            className={`h-0.5 flex-1 ${
                              isFirst ? "bg-transparent" : "bg-slate-300"
                            }`}
                          />
                          <div
                            className={`h-0.5 flex-1 ${
                              isLast ? "bg-transparent" : "bg-slate-300"
                            }`}
                          />
                        </div>
                      ) : null}
                      <div className="hidden h-6 w-0.5 bg-slate-300 md:block" />

                      <div className="flex h-full w-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 text-center shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md">
                        <div className="flex flex-col items-center">
                          {sub.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={sub.avatarUrl}
                              alt={sub.fullName}
                              className="h-14 w-14 rounded-full border-2 border-slate-100 object-cover shadow-xs"
                            />
                          ) : (
                            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-blue-50 to-indigo-100 text-base font-bold text-[#0F294A] ring-2 ring-white shadow-xs">
                              {sub.fullName.slice(0, 2)}
                            </div>
                          )}

                          <span className="mt-2.5 rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                            {sub.partnerCode} • Lv.{sub.level}
                          </span>
                          <h3 className="mt-1.5 line-clamp-1 text-sm font-bold text-slate-900">
                            {sub.fullName}
                          </h3>
                          <p className="line-clamp-1 text-xs text-slate-500">
                            {sub.position || sub.company || sub.partnerTier}
                          </p>
                        </div>

                        <div className="mt-3">
                          <div className="grid w-full grid-cols-2 gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs">
                            <div>
                              <p className="font-bold text-[#0F294A]">
                                {sub.locationCount}
                              </p>
                              <p className="text-[10px] text-slate-400">สถานที่</p>
                            </div>
                            <div className="border-l border-slate-200">
                              <p className="font-bold text-blue-700">
                                {sub.projectCount}
                              </p>
                              <p className="text-[10px] text-slate-400">โครงการ</p>
                            </div>
                          </div>

                          {canEdit ? (
                            <Link
                              href={`/partner?previewPartnerId=${sub.id}`}
                              className="mt-3 block w-full"
                            >
                              <Button
                                size="sm"
                                variant="outline"
                                className="w-full rounded-xl text-xs"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                ดูผังงานของคนนี้
                              </Button>
                            </Link>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Edit Profile Modal (Available to both Partner for self & Admin) */}
      <Modal
        open={editProfileOpen}
        onClose={() => setEditProfileOpen(false)}
        title={
          canEdit
            ? `แก้ไขข้อมูล & บัญชี (${partner.partnerCode})`
            : "แก้ไขโปรไฟล์ของฉัน"
        }
        description={`Username: @${partner.username}`}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSaveProfile} className="space-y-3.5">
          <div>
            <Label>ชื่อ–นามสกุล *</Label>
            <Input
              required
              value={pfName}
              onChange={(e) => setPfName(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>ตำแหน่ง</Label>
              <Input
                value={pfPosition}
                onChange={(e) => setPfPosition(e.target.value)}
              />
            </div>
            <div>
              <Label>บริษัท / หน่วยงาน</Label>
              <Input
                value={pfCompany}
                onChange={(e) => setPfCompany(e.target.value)}
              />
            </div>
            <div>
              <Label>เบอร์โทรศัพท์</Label>
              <Input
                value={pfPhone}
                onChange={(e) => setPfPhone(e.target.value)}
              />
            </div>
            <div>
              <Label>อีเมล</Label>
              <Input
                type="email"
                value={pfEmail}
                onChange={(e) => setPfEmail(e.target.value)}
              />
            </div>
          </div>
          {canEdit ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3">
              <Label className="flex items-center gap-1.5 text-amber-900">
                <KeyRound className="h-3.5 w-3.5" />
                ตั้งรหัสผ่านใหม่ (เว้นว่างหากไม่ต้องการเปลี่ยน)
              </Label>
              <Input
                type="text"
                minLength={6}
                placeholder="อย่างน้อย 6 ตัวอักษร"
                value={pfNewPassword}
                onChange={(e) => setPfNewPassword(e.target.value)}
              />
            </div>
          ) : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditProfileOpen(false)}
            >
              ยกเลิก
            </Button>
            <Button type="submit" disabled={savingProfile}>
              {savingProfile ? "กำลังบันทึก..." : "บันทึกข้อมูล"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Admin Inline Modals */}
      {canEdit ? (
        <>

          {/* Add / Edit Location Modal */}
          <Modal
            open={locModalOpen}
            onClose={() => setLocModalOpen(false)}
            title={
              editingLoc
                ? `แก้ไขสถานที่: ${editingLoc.name}`
                : `เพิ่มสถานที่ให้ ${partner.fullName}`
            }
            maxWidthClass="max-w-md"
          >
            <form onSubmit={handleSaveLocation} className="space-y-4">
              <div>
                <Label>ชื่อสถานที่ *</Label>
                <Input
                  required
                  value={locName}
                  onChange={(e) => setLocName(e.target.value)}
                  placeholder="เช่น คอนโด เดอะ ไพรม์, บ้านคุณสมชาย, โรงพยาบาล A"
                />
              </div>
              <div>
                <Label>ประเภทสถานที่ *</Label>
                <Select
                  value={locType}
                  onChange={(e) => setLocType(e.target.value as LocationType)}
                >
                  {Object.entries(LOCATION_TYPE_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>จังหวัด</Label>
                <Input
                  value={locProvince}
                  onChange={(e) => setLocProvince(e.target.value)}
                />
              </div>
              {!editingLoc ? (
                <div>
                  <Label>ชั้น / อาคาร / พื้นที่ (คั่นด้วยจุลภาค)</Label>
                  <Input
                    value={locAreas}
                    onChange={(e) => setLocAreas(e.target.value)}
                    placeholder="เช่น ชั้น 1, ชั้น 2"
                  />
                </div>
              ) : null}
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setLocModalOpen(false)}
                >
                  ยกเลิก
                </Button>
                <Button type="submit" disabled={savingLoc}>
                  {savingLoc ? "กำลังบันทึก..." : "บันทึกสถานที่"}
                </Button>
              </div>
            </form>
          </Modal>

          {/* Add / Edit Project + Commission Modal */}
          <Modal
            open={prjModalOpen}
            onClose={() => setPrjModalOpen(false)}
            title={
              editingPrj
                ? `แก้ไขงาน: ${editingPrj.title}`
                : `เพิ่มงาน / โปรเจค ใน ${selectedLocation?.name ?? ""}`
            }
            maxWidthClass="max-w-md"
          >
            <form onSubmit={handleSaveProject} className="space-y-4">
              <div>
                <Label>ชื่องาน / โปรเจค *</Label>
                <Input
                  required
                  value={prjTitle}
                  onChange={(e) => setPrjTitle(e.target.value)}
                  placeholder="เช่น ล้างแอร์, ซ่อมเครื่องปรับอากาศ"
                />
              </div>
              {(selectedLocation?.areas.length ?? 0) > 0 ? (
                <div>
                  <Label>ชั้น / อาคาร / พื้นที่</Label>
                  <Select
                    value={prjAreaId}
                    onChange={(e) => setPrjAreaId(e.target.value)}
                  >
                    <option value="">— ไม่ระบุพื้นที่ย่อย —</option>
                    {selectedLocation?.areas.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </Select>
                </div>
              ) : null}

              <div>
                <Label>มูลค่างาน (บาท) *</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={prjValue}
                  onChange={(e) => setPrjValue(e.target.value)}
                  placeholder="10000"
                />
              </div>

              {/* Multi-Recipient Commission Rows (BUG-12) */}
              <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Label className="mb-0 text-[#0F294A]">
                    ส่วนแบ่งการตลาด ({prjCommRows.length} ผู้รับ)
                  </Label>
                  <button
                    type="button"
                    onClick={() =>
                      setPrjCommRows((prev) => [
                        ...prev,
                        {
                          partnerId: allPartners[0]?.id || partner.id,
                          commissionType: "NETWORK",
                          calcMethod: "FIXED",
                          amount: "",
                          ratePercent: "2",
                          status: "PENDING_APPROVAL",
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-200 hover:bg-blue-50 cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    เพิ่มผู้รับส่วนแบ่ง
                  </button>
                </div>

                {prjCommRows.map((row, idx) => {
                  const rowAmt = computeRowAmount(row, prjValue);
                  return (
                    <div
                      key={row.id || `new-${idx}`}
                      className="space-y-2 rounded-lg border border-slate-200 bg-white p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Select
                          value={row.partnerId}
                          disabled={Boolean(row.id)}
                          onChange={(e) =>
                            setPrjCommRows((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? { ...r, partnerId: e.target.value }
                                  : r
                              )
                            )
                          }
                          className="h-8 text-xs"
                        >
                          {(allPartners.length > 0
                            ? allPartners
                            : [
                                {
                                  id: partner.id,
                                  partnerCode: partner.partnerCode,
                                  fullName: partner.fullName,
                                  level: partner.level,
                                },
                              ]
                          ).map((ap) => (
                            <option key={ap.id} value={ap.id}>
                              {ap.partnerCode} — {ap.fullName}
                            </option>
                          ))}
                        </Select>

                        {prjCommRows.length > 1 && !(row.paidAmount && row.paidAmount > 0) ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPrjCommRows((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="rounded p-1 text-rose-500 hover:bg-rose-50 cursor-pointer"
                            title="ลบผู้รับนี้"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>

                      <div className="grid grid-cols-3 gap-1.5">
                        <Select
                          value={row.commissionType}
                          onChange={(e) =>
                            setPrjCommRows((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? {
                                      ...r,
                                      commissionType: e.target
                                        .value as CommissionType,
                                    }
                                  : r
                              )
                            )
                          }
                          className="h-8 text-[11px]"
                        >
                          <option value="DIRECT">งานแนะนำตรง</option>
                          <option value="NETWORK">จากเครือข่าย</option>
                        </Select>

                        <Select
                          value={row.calcMethod}
                          onChange={(e) =>
                            setPrjCommRows((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? {
                                      ...r,
                                      calcMethod: e.target
                                        .value as CommissionCalcMethod,
                                    }
                                  : r
                              )
                            )
                          }
                          className="h-8 text-[11px]"
                        >
                          <option value="FIXED">บาท</option>
                          <option value="PERCENTAGE">เปอร์เซ็นต์ (%)</option>
                        </Select>

                        <Select
                          value={row.status}
                          onChange={(e) =>
                            setPrjCommRows((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? {
                                      ...r,
                                      status: e.target.value as
                                        | "PENDING_APPROVAL"
                                        | "UNPAID",
                                    }
                                  : r
                              )
                            )
                          }
                          className="h-8 text-[11px]"
                        >
                          <option value="UNPAID">รอจ่าย</option>
                          <option value="PENDING_APPROVAL">รออนุมัติ</option>
                        </Select>
                      </div>

                      {row.calcMethod === "FIXED" ? (
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={row.amount}
                          onChange={(e) =>
                            setPrjCommRows((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, amount: e.target.value } : r
                              )
                            )
                          }
                          placeholder="จำนวนเงินส่วนแบ่ง (บาท)"
                          className="h-8 text-xs"
                        />
                      ) : (
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            step="0.1"
                            value={row.ratePercent}
                            onChange={(e) =>
                              setPrjCommRows((prev) =>
                                prev.map((r, i) =>
                                  i === idx
                                    ? { ...r, ratePercent: e.target.value }
                                    : r
                                )
                              )
                            }
                            placeholder="เช่น 3"
                            className="h-8 text-xs"
                          />
                          <span className="shrink-0 text-xs font-medium text-slate-600">
                            % ={" "}
                            <strong className="text-blue-700">
                              {formatCurrency(rowAmt, { withSymbol: true })}
                            </strong>
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div>
                <Label>สถานะงาน</Label>
                <Select
                  value={prjStatus}
                  onChange={(e) => setPrjStatus(e.target.value as ProjectStatus)}
                >
                  {Object.entries(PROJECT_STATUS_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPrjModalOpen(false)}
                >
                  ยกเลิก
                </Button>
                <Button type="submit" disabled={savingPrj}>
                  {savingPrj ? "กำลังบันทึก..." : "บันทึกงาน"}
                </Button>
              </div>
            </form>
          </Modal>

          {/* Add Sub-Partner Modal */}
          <Modal
            open={addSubOpen}
            onClose={() => setAddSubOpen(false)}
            title={`เพิ่มพาร์ทเนอร์ย่อยภายใต้ ${partner.fullName}`}
            maxWidthClass="max-w-md"
          >
            <form onSubmit={handleCreateSubPartner} className="space-y-3">
              {subError ? (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {subError}
                </div>
              ) : null}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>รหัสพาร์ทเนอร์ *</Label>
                  <Input
                    required
                    value={subCode}
                    onChange={(e) => setSubCode(e.target.value)}
                  />
                </div>
                <div>
                  <Label>ชื่อ–นามสกุล *</Label>
                  <Input
                    required
                    value={subName}
                    onChange={(e) => setSubName(e.target.value)}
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
                  <Label>เบอร์โทรศัพท์</Label>
                  <Input
                    value={subPhone}
                    onChange={(e) => setSubPhone(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label>อีเมล</Label>
                <Input
                  type="email"
                  value={subEmail}
                  onChange={(e) => setSubEmail(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3 rounded-lg bg-blue-50/70 p-3">
                <div>
                  <Label>Username *</Label>
                  <Input
                    required
                    value={subUsername}
                    onChange={(e) => setSubUsername(e.target.value)}
                  />
                </div>
                <div>
                  <Label>รหัสผ่านเริ่มต้น *</Label>
                  <Input
                    required
                    minLength={6}
                    value={subPassword}
                    onChange={(e) => setSubPassword(e.target.value)}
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
                  {savingSub ? "กำลังบันทึก..." : "เพิ่มพาร์ทเนอร์ย่อย"}
                </Button>
              </div>
            </form>
          </Modal>
        </>
      ) : null}
    </div>
  );
}
