import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth-guard";
import {
  COMMISSION_STATUS_LABELS,
  COMMISSION_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  PROJECT_STATUS_LABELS,
} from "@/lib/constants";
import { formatDateTH, toNumber } from "@/lib/format";

export async function GET() {
  const { error } = await requireAdminApi();
  if (error) return error;

  const [partners, projects, commissions, payments] = await Promise.all([
    prisma.partner.findMany({
      include: {
        parentPartner: { select: { partnerCode: true, fullName: true } },
        referredProjects: {
          where: { status: { not: "CANCELLED" } },
          select: { projectValue: true },
        },
        commissions: {
          where: {
            status: { not: "CANCELLED" },
            project: { status: { not: "CANCELLED" } },
          },
          select: { amount: true, paidAmount: true },
        },
        _count: { select: { referredLocations: true, subPartners: true } },
      },
      orderBy: [{ level: "asc" }, { partnerCode: "asc" }],
    }),
    prisma.project.findMany({
      include: {
        location: { select: { name: true } },
        locationArea: { select: { label: true } },
        referredByPartner: { select: { partnerCode: true, fullName: true } },
        commissions: {
          where: { status: { not: "CANCELLED" } },
          select: { amount: true },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.projectCommission.findMany({
      include: {
        partner: { select: { partnerCode: true, fullName: true } },
        project: {
          select: {
            projectCode: true,
            title: true,
            location: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.payment.findMany({
      include: {
        partner: { select: { partnerCode: true, fullName: true } },
        recordedByUser: { select: { fullName: true } },
      },
      orderBy: { paidAt: "desc" },
    }),
  ]);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Chang Pround Engineering";
  workbook.created = new Date();

  const headerStyle: Partial<ExcelJS.Style> = {
    font: { bold: true, color: { argb: "FFFFFFFF" } },
    fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F294A" } },
    alignment: { vertical: "middle", horizontal: "center" },
  };

  // Sheet 1: Partners
  const sPartners = workbook.addWorksheet("ภาพรวมพาร์ทเนอร์");
  sPartners.columns = [
    { header: "รหัสพาร์ทเนอร์", key: "code", width: 16 },
    { header: "ชื่อ–นามสกุล", key: "name", width: 28 },
    { header: "บริษัท/หน่วยงาน", key: "company", width: 32 },
    { header: "ระดับ", key: "level", width: 10 },
    { header: "พาร์ทเนอร์ต้นสาย", key: "parent", width: 24 },
    { header: "จำนวนสถานที่", key: "locations", width: 14 },
    { header: "พาร์ทเนอร์ย่อย", key: "subs", width: 14 },
    { header: "มูลค่าโครงการรวม (บาท)", key: "value", width: 22 },
    { header: "ส่วนแบ่งรวม (บาท)", key: "comm", width: 18 },
    { header: "จ่ายแล้ว (บาท)", key: "paid", width: 18 },
    { header: "รอจ่าย (บาท)", key: "pending", width: 18 },
  ];
  sPartners.getRow(1).eachCell((cell) => Object.assign(cell, { style: headerStyle }));
  for (const p of partners) {
    const val = p.referredProjects.reduce((s, x) => s + toNumber(x.projectValue), 0);
    const comm = p.commissions.reduce((s, x) => s + toNumber(x.amount), 0);
    const paid = p.commissions.reduce((s, x) => s + toNumber(x.paidAmount), 0);
    sPartners.addRow({
      code: p.partnerCode,
      name: p.fullName,
      company: p.company || "-",
      level: `Level ${p.level}`,
      parent: p.parentPartner ? `${p.parentPartner.partnerCode} ${p.parentPartner.fullName}` : "-",
      locations: p._count.referredLocations,
      subs: p._count.subPartners,
      value: val,
      comm,
      paid,
      pending: Math.max(0, comm - paid),
    });
  }

  // Sheet 2: Projects
  const sProjects = workbook.addWorksheet("โครงการทั้งหมด");
  sProjects.columns = [
    { header: "รหัสโครงการ", key: "code", width: 20 },
    { header: "ชื่อโครงการ/รายการงาน", key: "title", width: 36 },
    { header: "สถานที่", key: "location", width: 28 },
    { header: "พื้นที่/ชั้น", key: "area", width: 22 },
    { header: "ผู้แนะนำ", key: "partner", width: 26 },
    { header: "มูลค่างาน (บาท)", key: "value", width: 18 },
    { header: "ส่วนแบ่งรวม (บาท)", key: "comm", width: 18 },
    { header: "สถานะโครงการ", key: "status", width: 18 },
  ];
  sProjects.getRow(1).eachCell((cell) => Object.assign(cell, { style: headerStyle }));
  for (const prj of projects) {
    sProjects.addRow({
      code: prj.projectCode,
      title: prj.title,
      location: prj.location.name,
      area: prj.locationArea?.label || "-",
      partner: `${prj.referredByPartner.partnerCode} ${prj.referredByPartner.fullName}`,
      value: toNumber(prj.projectValue),
      comm: prj.commissions.reduce((s, c) => s + toNumber(c.amount), 0),
      status: PROJECT_STATUS_LABELS[prj.status],
    });
  }

  // Sheet 3: Commissions
  const sComm = workbook.addWorksheet("ส่วนแบ่งการตลาด");
  sComm.columns = [
    { header: "รหัสโครงการ", key: "prjCode", width: 20 },
    { header: "โครงการ", key: "prjTitle", width: 32 },
    { header: "สถานที่", key: "location", width: 24 },
    { header: "ผู้รับส่วนแบ่ง", key: "partner", width: 26 },
    { header: "ประเภท", key: "type", width: 16 },
    { header: "ยอดส่วนแบ่ง (บาท)", key: "amount", width: 18 },
    { header: "จ่ายแล้ว (บาท)", key: "paid", width: 18 },
    { header: "คงเหลือ (บาท)", key: "rem", width: 18 },
    { header: "สถานะ", key: "status", width: 16 },
  ];
  sComm.getRow(1).eachCell((cell) => Object.assign(cell, { style: headerStyle }));
  for (const c of commissions) {
    const amt = toNumber(c.amount);
    const paid = toNumber(c.paidAmount);
    sComm.addRow({
      prjCode: c.project.projectCode,
      prjTitle: c.project.title,
      location: c.project.location.name,
      partner: `${c.partner.partnerCode} ${c.partner.fullName}`,
      type: COMMISSION_TYPE_LABELS[c.commissionType],
      amount: amt,
      paid,
      rem: Math.max(0, amt - paid),
      status: COMMISSION_STATUS_LABELS[c.status],
    });
  }

  // Sheet 4: Payments
  const sPay = workbook.addWorksheet("ประวัติการจ่ายเงิน");
  sPay.columns = [
    { header: "เลขที่เอกสาร", key: "code", width: 20 },
    { header: "วันที่จ่าย", key: "date", width: 18 },
    { header: "พาร์ทเนอร์", key: "partner", width: 28 },
    { header: "ยอดจ่าย (บาท)", key: "amount", width: 18 },
    { header: "วิธีชำระเงิน", key: "method", width: 20 },
    { header: "เลขอ้างอิง", key: "ref", width: 22 },
    { header: "ผู้บันทึก", key: "recorder", width: 24 },
  ];
  sPay.getRow(1).eachCell((cell) => Object.assign(cell, { style: headerStyle }));
  for (const pay of payments) {
    sPay.addRow({
      code: pay.paymentCode,
      date: formatDateTH(pay.paidAt),
      partner: `${pay.partner.partnerCode} ${pay.partner.fullName}`,
      amount: toNumber(pay.totalAmount),
      method: PAYMENT_METHOD_LABELS[pay.method],
      ref: pay.referenceNo || "-",
      recorder: pay.recordedByUser.fullName,
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const fileDate = new Date().toISOString().slice(0, 10);

  return new NextResponse(new Uint8Array(buffer as ArrayBuffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="CPE-Partner-Report-${fileDate}.xlsx"`,
    },
  });
}
