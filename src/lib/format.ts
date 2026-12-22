import { Prisma } from "@prisma/client";

export function toNumber(
  value: Prisma.Decimal | number | string | null | undefined
): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return Number(value.toString());
}

export function formatCurrency(
  value: Prisma.Decimal | number | string | null | undefined,
  options?: { withSymbol?: boolean; decimals?: number }
): string {
  const num = toNumber(value);
  const hasFraction = Math.abs(num - Math.round(num)) > 0.0001;
  const minDec = options?.decimals ?? (hasFraction ? 2 : 0);
  const maxDec = options?.decimals ?? 2;
  const formatted = new Intl.NumberFormat("th-TH", {
    minimumFractionDigits: minDec,
    maximumFractionDigits: maxDec,
  }).format(num);
  return options?.withSymbol ? `฿${formatted}` : formatted;
}

export function formatDateTH(
  value: Date | string | null | undefined,
  includeTime = false
): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("th-TH", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "short",
    day: "numeric",
    ...(includeTime
      ? { hour: "2-digit", minute: "2-digit", hour12: false }
      : {}),
  }).format(d);
}

export function formatDateISO(value: Date | string | null | undefined): string {
  if (!value) return "";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
  return parts;
}
