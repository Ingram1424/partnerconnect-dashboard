import type {
  AccountStatus,
  CommissionCalcMethod,
  CommissionStatus,
  CommissionType,
  LocationType,
  PaymentMethod,
  ProjectStatus,
} from "@prisma/client";

export const LOCATION_TYPE_LABELS: Record<LocationType, string> = {
  CONDOMINIUM: "คอนโดมิเนียม",
  HOUSE: "บ้าน / ที่พักอาศัย",
  HOSPITAL: "โรงพยาบาล",
  OFFICE_BUILDING: "อาคารสำนักงาน",
  HOTEL: "โรงแรม",
  FACTORY: "โรงงาน",
  OTHER: "อื่นๆ",
};

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  REFERRED: "ได้รับการแนะนำ",
  SITE_SURVEY: "สำรวจหน้างาน",
  QUOTED: "เสนอราคา",
  PENDING_APPROVAL: "รออนุมัติ",
  IN_PROGRESS: "กำลังดำเนินการ",
  COMPLETED: "เสร็จสิ้น",
  CANCELLED: "ยกเลิก",
};

export const PROJECT_STATUS_COLORS: Record<ProjectStatus, string> = {
  REFERRED: "bg-sky-100 text-sky-800 border-sky-200",
  SITE_SURVEY: "bg-indigo-100 text-indigo-800 border-indigo-200",
  QUOTED: "bg-violet-100 text-violet-800 border-violet-200",
  PENDING_APPROVAL: "bg-amber-100 text-amber-800 border-amber-200",
  IN_PROGRESS: "bg-blue-100 text-blue-800 border-blue-200",
  COMPLETED: "bg-emerald-100 text-emerald-800 border-emerald-200",
  CANCELLED: "bg-rose-100 text-rose-800 border-rose-200",
};

export const COMMISSION_STATUS_LABELS: Record<CommissionStatus, string> = {
  PENDING_APPROVAL: "รออนุมัติ",
  UNPAID: "รอจ่าย",
  PARTIALLY_PAID: "จ่ายบางส่วน",
  PAID: "จ่ายครบแล้ว",
  CANCELLED: "ยกเลิก",
};

export const COMMISSION_STATUS_COLORS: Record<CommissionStatus, string> = {
  PENDING_APPROVAL: "bg-slate-100 text-slate-700 border-slate-200",
  UNPAID: "bg-amber-100 text-amber-800 border-amber-200",
  PARTIALLY_PAID: "bg-blue-100 text-blue-800 border-blue-200",
  PAID: "bg-emerald-100 text-emerald-800 border-emerald-200",
  CANCELLED: "bg-rose-100 text-rose-700 border-rose-200",
};

export const COMMISSION_TYPE_LABELS: Record<CommissionType, string> = {
  DIRECT: "แนะนำโดยตรง",
  NETWORK: "จากเครือข่าย",
};

export const COMMISSION_CALC_LABELS: Record<CommissionCalcMethod, string> = {
  FIXED: "จำนวนเงินคงที่ (บาท)",
  PERCENTAGE: "เปอร์เซ็นต์ (%)",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  BANK_TRANSFER: "โอนเงินผ่านธนาคาร",
  CASH: "เงินสด",
  CHEQUE: "เช็คธนาคาร",
  OTHER: "อื่นๆ",
};

export const ACCOUNT_STATUS_LABELS: Record<AccountStatus, string> = {
  ACTIVE: "ใช้งานอยู่",
  SUSPENDED: "ระงับบัญชี",
};

export const ACCOUNT_STATUS_COLORS: Record<AccountStatus, string> = {
  ACTIVE: "bg-emerald-100 text-emerald-800 border-emerald-200",
  SUSPENDED: "bg-rose-100 text-rose-800 border-rose-200",
};
