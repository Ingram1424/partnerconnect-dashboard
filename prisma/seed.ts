import fs from "node:fs";
import path from "node:path";
import { PrismaClient, Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";

// Load .env locally if present (in Docker/Coolify env vars are injected directly)
const envPath = path.join(process.cwd(), ".env");
if (!process.env.DATABASE_URL && fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

const prisma = new PrismaClient();

async function seedProductionEssentials() {
  // 1. Company Settings (non-destructive)
  await prisma.companySetting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      companyName: "Chang Pround Engineering",
      companyShortName: "CPE",
      logoUrl: "/cpe-logo.png",
      primaryColor: "#0F294A",
      accentColor: "#2563EB",
      contactPhone: "02-000-0000",
      contactEmail: "contact@changpround.com",
      address: "กรุงเทพมหานคร ประเทศไทย",
    },
  });

  // 2. Default Admin User (non-destructive)
  const adminUsername = process.env.ADMIN_DEFAULT_USERNAME || "admin";
  const adminPassword = process.env.ADMIN_DEFAULT_PASSWORD || "ChangeMe@CPE2026!";
  const adminName =
    process.env.ADMIN_DEFAULT_NAME || "ผู้ดูแลระบบ Chang Pround Engineering";
  const adminEmail = process.env.ADMIN_DEFAULT_EMAIL || "admin@changpround.com";

  const existingAdmin = await prisma.user.findUnique({
    where: { username: adminUsername },
  });

  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    const admin = await prisma.user.create({
      data: {
        username: adminUsername,
        passwordHash,
        fullName: adminName,
        email: adminEmail,
        role: "ADMIN",
        status: "ACTIVE",
      },
    });
    console.log(`Created default admin user: ${admin.username}`);
    return admin;
  }

  if (process.env.FORCE_RESET_ADMIN === "true") {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await prisma.user.update({
      where: { id: existingAdmin.id },
      data: { passwordHash },
    });
    console.log(`Reset password for admin user: ${existingAdmin.username}`);
  }

  console.log(`Admin user already exists: ${existingAdmin.username}`);
  return existingAdmin;
}

async function seedDemoData(adminUserId: string) {
  const existingDemo = await prisma.partner.findFirst({
    where: { partnerCode: { in: ["PTN-001", "CPE-P001"] } },
  });

  if (existingDemo) {
    console.log("Demo data already exists (CPE-P001 found). Skipping demo seed.");
    return;
  }

  console.log("Seeding demo data for Chang Pround Engineering...");
  const demoPasswordHash = await bcrypt.hash("1234", 12);

  // Create Partner Users + Partners (3-Level Hierarchy)
  const createPartner = async (input: {
    username: string;
    partnerCode: string;
    fullName: string;
    company: string;
    position: string;
    partnerTier: string;
    level: number;
    phone: string;
    email: string;
    joinedAt: Date;
    parentPartnerId?: string;
  }) => {
    const user = await prisma.user.create({
      data: {
        username: input.username,
        passwordHash: demoPasswordHash,
        fullName: input.fullName,
        email: input.email,
        role: "PARTNER",
        status: "ACTIVE",
      },
    });

    return prisma.partner.create({
      data: {
        partnerCode: input.partnerCode,
        userId: user.id,
        fullName: input.fullName,
        company: input.company,
        position: input.position,
        partnerTier: input.partnerTier,
        level: input.level,
        phone: input.phone,
        email: input.email,
        joinedAt: input.joinedAt,
        parentPartnerId: input.parentPartnerId,
        status: "ACTIVE",
      },
    });
  };

  // Level 1 Partners
  const partnerA = await createPartner({
    username: "pt1",
    partnerCode: "PTN-001",
    fullName: "สมชาย วัฒนากุล",
    company: "บริษัท สยามพร็อพเพอร์ตี้ แมนเนจเมนท์ จำกัด",
    position: "ผู้อำนวยการฝ่ายบริหารอาคาร",
    partnerTier: "พาร์ทเนอร์หลัก (Level 1)",
    level: 1,
    phone: "081-234-5678",
    email: "somchai@siamproperty.co.th",
    joinedAt: new Date("2025-01-15"),
  });

  const partnerB = await createPartner({
    username: "partner_b",
    partnerCode: "CPE-P005",
    fullName: "ณัฐธิดา ปิยะวัฒน์",
    company: "กลุ่มโรงแรมรอยัล แกรนด์",
    position: "ผู้จัดการฝ่ายวิศวกรรมและจัดซื้อ",
    partnerTier: "พาร์ทเนอร์หลัก (Level 1)",
    level: 1,
    phone: "089-876-5432",
    email: "natthida@royalgrand.co.th",
    joinedAt: new Date("2025-02-10"),
  });

  // Level 2 Partners (under Partner A)
  const partnerA01 = await createPartner({
    username: "partner_a01",
    partnerCode: "CPE-P002",
    fullName: "วิภาดา ศรีสุข",
    company: "เดอะ ไพรม์ เรสซิเดนซ์ จูริสติก",
    position: "ผู้จัดการนิติบุคคลอาคารชุด",
    partnerTier: "พาร์ทเนอร์ย่อย (Level 2)",
    level: 2,
    phone: "082-345-6789",
    email: "wipada@theprime.co.th",
    joinedAt: new Date("2025-03-01"),
    parentPartnerId: partnerA.id,
  });

  const partnerA02 = await createPartner({
    username: "partner_a02",
    partnerCode: "CPE-P003",
    fullName: "กิตติพงษ์ รุ่งเรือง",
    company: "บจก. เมโทร ออฟฟิศ เซอร์วิส",
    position: "หัวหน้าฝ่ายอาคารสถานที่",
    partnerTier: "พาร์ทเนอร์ย่อย (Level 2)",
    level: 2,
    phone: "084-567-8901",
    email: "kittipong@metrooffice.co.th",
    joinedAt: new Date("2025-04-12"),
    parentPartnerId: partnerA.id,
  });

  // Level 3 Partner (under Partner A01)
  const partnerA0101 = await createPartner({
    username: "partner_a0101",
    partnerCode: "CPE-P004",
    fullName: "ธนพล เกียรติเจริญ",
    company: "อีสเทิร์น พาร์ค อินดัสเทรียล",
    position: "วิศวกรซ่อมบำรุงอาวุโส",
    partnerTier: "พาร์ทเนอร์ย่อย (Level 3)",
    level: 3,
    phone: "086-789-0123",
    email: "thanapol@easternpark.co.th",
    joinedAt: new Date("2025-05-20"),
    parentPartnerId: partnerA01.id,
  });

  // Access Permissions (Partner A can view A01 locations/projects, not financials)
  await prisma.partnerAccessPermission.create({
    data: {
      viewerPartnerId: partnerA.id,
      targetPartnerId: partnerA01.id,
      canViewLocations: true,
      canViewProjects: true,
      canViewFinancials: false,
    },
  });

  // Locations & Areas
  // 1. โรงพยาบาล A (Exact example from requirements!)
  const locHospitalA = await prisma.location.create({
    data: {
      name: "โรงพยาบาล A",
      type: "HOSPITAL",
      address: "123 ถนนพระราม 4 แขวงปทุมวัน เขตปทุมวัน",
      province: "กรุงเทพมหานคร",
      contactName: "คุณประเสริฐ (ฝ่ายอาคาร)",
      contactPhone: "02-111-2233",
      referredByPartnerId: partnerA.id,
      areas: {
        create: [
          { building: "อาคารหลัก", floor: "ชั้น 1", zone: "แผนกต้อนรับ", label: "ชั้น 1" },
          { building: "อาคารหลัก", floor: "ชั้น 2", zone: "แผนกผู้ป่วยนอก (OPD)", label: "ชั้น 2 — แผนกผู้ป่วยนอก" },
          { building: "อาคาร B", floor: "ชั้น 3", zone: "ห้องผ่าตัด", label: "อาคาร B — ชั้น 3" },
        ],
      },
    },
    include: { areas: true },
  });

  const locCondo = await prisma.location.create({
    data: {
      name: "คอนโดมิเนียม เดอะ ไพรม์ สุขุมวิท",
      type: "CONDOMINIUM",
      address: "88 ซอยสุขุมวิท 24 แขวงคลองตัน เขตคลองเตย",
      province: "กรุงเทพมหานคร",
      contactName: "คุณวิภาดา ศรีสุข",
      contactPhone: "082-345-6789",
      referredByPartnerId: partnerA01.id,
      areas: {
        create: [
          { building: "อาคาร A", floor: "ชั้น 1-5", zone: "พื้นที่ส่วนกลาง", label: "อาคาร A — ชั้น 1-5" },
          { building: "อาคาร B", floor: "ชั้น 1", zone: "ล็อบบี้และฟิตเนส", label: "อาคาร B — ล็อบบี้" },
        ],
      },
    },
    include: { areas: true },
  });

  const locOffice = await prisma.location.create({
    data: {
      name: "อาคารสำนักงาน เมโทร ทาวเวอร์",
      type: "OFFICE_BUILDING",
      address: "55 ถนนรัชดาภิเษก เขตห้วยขวาง",
      province: "กรุงเทพมหานคร",
      contactName: "คุณกิตติพงษ์ รุ่งเรือง",
      contactPhone: "084-567-8901",
      referredByPartnerId: partnerA02.id,
      areas: {
        create: [
          { building: "ทาวเวอร์ 1", floor: "ชั้น 12", zone: "ห้องเครื่องปรับอากาศ", label: "ทาวเวอร์ 1 — ชั้น 12" },
        ],
      },
    },
    include: { areas: true },
  });

  const locHotel = await prisma.location.create({
    data: {
      name: "โรงแรม รอยัล แกรนด์ พลาซ่า",
      type: "HOTEL",
      address: "99 ถนนวิทยุ แขวงลุมพินี เขตปทุมวัน",
      province: "กรุงเทพมหานคร",
      contactName: "คุณณัฐธิดา ปิยะวัฒน์",
      contactPhone: "089-876-5432",
      referredByPartnerId: partnerB.id,
      areas: {
        create: [
          { building: "อาคารหลัก", floor: "ชั้น 1-10", zone: "ห้องพักแขก", label: "อาคารหลัก — ชั้น 1-10" },
          { building: "อาคารจัดเลี้ยง", floor: "ชั้น 2", zone: "Grand Ballroom", label: "ห้องจัดเลี้ยง — ชั้น 2" },
        ],
      },
    },
    include: { areas: true },
  });

  const locFactory = await prisma.location.create({
    data: {
      name: "โรงงาน อีสเทิร์น พาร์ค อินดัสเทรียล",
      type: "FACTORY",
      address: "นิคมอุตสาหกรรมอีสเทิร์นซีบอร์ด",
      province: "ระยอง",
      contactName: "คุณธนพล เกียรติเจริญ",
      contactPhone: "086-789-0123",
      referredByPartnerId: partnerA0101.id,
      areas: {
        create: [
          { building: "โรงงาน 1", floor: "ชั้น 1", zone: "ไลน์ผลิต A", label: "โรงงาน 1 — ไลน์ผลิต A" },
        ],
      },
    },
    include: { areas: true },
  });

  const hospFloor1 = locHospitalA.areas[0];
  const hospFloor2 = locHospitalA.areas[1];
  const condoAreaA = locCondo.areas[0];
  const officeArea1 = locOffice.areas[0];
  const hotelBallroom = locHotel.areas[1];
  const factoryLineA = locFactory.areas[0];

  // Projects & Commissions
  // Project 1 & 2: Exact example from prompt (โรงพยาบาล A — ชั้น 1: ล้างแอร์ 10,000/300, ซ่อมเครื่องปรับอากาศ 20,000/600)
  const prj1 = await prisma.project.create({
    data: {
      projectCode: "CPE-PRJ-2026-001",
      title: "ล้างแอร์",
      description: "ล้างทำความสะอาดเครื่องปรับอากาศแบบแขวนและฝังฝ้า ชั้น 1 จำนวน 12 เครื่อง",
      locationId: locHospitalA.id,
      locationAreaId: hospFloor1.id,
      referredByPartnerId: partnerA.id,
      projectValue: new Prisma.Decimal(10000),
      startDate: new Date("2026-01-10"),
      endDate: new Date("2026-01-12"),
      status: "COMPLETED",
      notes: "ส่งมอบงานเรียบร้อย ลูกค้าพึงพอใจ",
    },
  });

  const comm1 = await prisma.projectCommission.create({
    data: {
      projectId: prj1.id,
      partnerId: partnerA.id,
      commissionType: "DIRECT",
      calcMethod: "PERCENTAGE",
      ratePercent: new Prisma.Decimal(3),
      amount: new Prisma.Decimal(300),
      paidAmount: new Prisma.Decimal(300),
      status: "PAID",
      notes: "ส่วนแบ่ง 3% จากงานล้างแอร์",
    },
  });

  const prj2 = await prisma.project.create({
    data: {
      projectCode: "CPE-PRJ-2026-002",
      title: "ซ่อมเครื่องปรับอากาศ",
      description: "เปลี่ยนคอมเพรสเซอร์และเติมน้ำยาแอร์ ระบบ VRV ชั้น 1",
      locationId: locHospitalA.id,
      locationAreaId: hospFloor1.id,
      referredByPartnerId: partnerA.id,
      projectValue: new Prisma.Decimal(20000),
      startDate: new Date("2026-01-18"),
      endDate: new Date("2026-01-22"),
      status: "COMPLETED",
      notes: "รับประกันอะไหล่ 1 ปี",
    },
  });

  const comm2 = await prisma.projectCommission.create({
    data: {
      projectId: prj2.id,
      partnerId: partnerA.id,
      commissionType: "DIRECT",
      calcMethod: "PERCENTAGE",
      ratePercent: new Prisma.Decimal(3),
      amount: new Prisma.Decimal(600),
      paidAmount: new Prisma.Decimal(600),
      status: "PAID",
      notes: "ส่วนแบ่ง 3% จากงานซ่อมเครื่องปรับอากาศ",
    },
  });

  // Project 3: Hospital A Floor 2 (In Progress)
  const prj3 = await prisma.project.create({
    data: {
      projectCode: "CPE-PRJ-2026-003",
      title: "ปรับปรุงระบบท่อส่งลมเย็น (Ductwork) แผนก OPD",
      description: "เปลี่ยนฉนวนหุ้มท่อลมและติดตั้งหัวจ่ายลมใหม่",
      locationId: locHospitalA.id,
      locationAreaId: hospFloor2.id,
      referredByPartnerId: partnerA.id,
      projectValue: new Prisma.Decimal(185000),
      startDate: new Date("2026-02-05"),
      endDate: new Date("2026-03-15"),
      status: "IN_PROGRESS",
    },
  });

  await prisma.projectCommission.create({
    data: {
      projectId: prj3.id,
      partnerId: partnerA.id,
      commissionType: "DIRECT",
      calcMethod: "FIXED",
      amount: new Prisma.Decimal(7500),
      paidAmount: new Prisma.Decimal(0),
      status: "UNPAID",
      notes: "รอจ่ายเมื่อส่งมอบงาน",
    },
  });

  // Project 4: Condo (referred by Partner A01 -> multi-recipient: A01 DIRECT + A NETWORK)
  const prj4 = await prisma.project.create({
    data: {
      projectCode: "CPE-PRJ-2026-004",
      title: "บำรุงรักษาระบบปรับอากาศส่วนกลางรายปี (PM Contract)",
      description: "สัญญาบำรุงรักษารายปี อาคาร A ชั้น 1-5",
      locationId: locCondo.id,
      locationAreaId: condoAreaA.id,
      referredByPartnerId: partnerA01.id,
      projectValue: new Prisma.Decimal(320000),
      startDate: new Date("2026-02-01"),
      endDate: new Date("2026-02-28"),
      status: "COMPLETED",
    },
  });

  const comm4Direct = await prisma.projectCommission.create({
    data: {
      projectId: prj4.id,
      partnerId: partnerA01.id,
      commissionType: "DIRECT",
      calcMethod: "PERCENTAGE",
      ratePercent: new Prisma.Decimal(4),
      amount: new Prisma.Decimal(12800),
      paidAmount: new Prisma.Decimal(6400),
      status: "PARTIALLY_PAID",
      notes: "จ่ายงวดแรก 50% แล้ว",
    },
  });

  const comm4Network = await prisma.projectCommission.create({
    data: {
      projectId: prj4.id,
      partnerId: partnerA.id,
      commissionType: "NETWORK",
      calcMethod: "FIXED",
      amount: new Prisma.Decimal(3200),
      paidAmount: new Prisma.Decimal(0),
      status: "UNPAID",
      notes: "ส่วนแบ่งเครือข่ายจาก Partner A01",
    },
  });

  // Project 5: Office Building (Quoted)
  const prj5 = await prisma.project.create({
    data: {
      projectCode: "CPE-PRJ-2026-005",
      title: "ติดตั้งระบบ Chiller และปั๊มน้ำเย็นสำรอง",
      locationId: locOffice.id,
      locationAreaId: officeArea1.id,
      referredByPartnerId: partnerA02.id,
      projectValue: new Prisma.Decimal(650000),
      startDate: new Date("2026-03-01"),
      status: "QUOTED",
    },
  });

  await prisma.projectCommission.create({
    data: {
      projectId: prj5.id,
      partnerId: partnerA02.id,
      commissionType: "DIRECT",
      calcMethod: "PERCENTAGE",
      ratePercent: new Prisma.Decimal(3),
      amount: new Prisma.Decimal(19500),
      paidAmount: new Prisma.Decimal(0),
      status: "PENDING_APPROVAL",
    },
  });

  // Project 6: Hotel (Completed, Paid)
  const prj6 = await prisma.project.create({
    data: {
      projectCode: "CPE-PRJ-2026-006",
      title: "ติดตั้งระบบปรับอากาศและระบายอากาศห้อง Grand Ballroom",
      locationId: locHotel.id,
      locationAreaId: hotelBallroom.id,
      referredByPartnerId: partnerB.id,
      projectValue: new Prisma.Decimal(850000),
      startDate: new Date("2025-11-10"),
      endDate: new Date("2026-01-20"),
      status: "COMPLETED",
    },
  });

  const comm6 = await prisma.projectCommission.create({
    data: {
      projectId: prj6.id,
      partnerId: partnerB.id,
      commissionType: "DIRECT",
      calcMethod: "PERCENTAGE",
      ratePercent: new Prisma.Decimal(5),
      amount: new Prisma.Decimal(42500),
      paidAmount: new Prisma.Decimal(42500),
      status: "PAID",
    },
  });

  // Project 7: Factory (referred by Level 3 Partner A0101 -> multi-recipient)
  const prj7 = await prisma.project.create({
    data: {
      projectCode: "CPE-PRJ-2026-007",
      title: "ติดตั้งระบบระบายอากาศอุตสาหกรรมและดักฝุ่น ไลน์ผลิต A",
      locationId: locFactory.id,
      locationAreaId: factoryLineA.id,
      referredByPartnerId: partnerA0101.id,
      projectValue: new Prisma.Decimal(480000),
      startDate: new Date("2026-03-10"),
      status: "PENDING_APPROVAL",
    },
  });

  await prisma.projectCommission.createMany({
    data: [
      {
        projectId: prj7.id,
        partnerId: partnerA0101.id,
        commissionType: "DIRECT",
        calcMethod: "PERCENTAGE",
        ratePercent: new Prisma.Decimal(3.5),
        amount: new Prisma.Decimal(16800),
        paidAmount: new Prisma.Decimal(0),
        status: "PENDING_APPROVAL",
      },
      {
        projectId: prj7.id,
        partnerId: partnerA01.id,
        commissionType: "NETWORK",
        calcMethod: "FIXED",
        amount: new Prisma.Decimal(4000),
        paidAmount: new Prisma.Decimal(0),
        status: "PENDING_APPROVAL",
      },
      {
        projectId: prj7.id,
        partnerId: partnerA.id,
        commissionType: "NETWORK",
        calcMethod: "FIXED",
        amount: new Prisma.Decimal(2000),
        paidAmount: new Prisma.Decimal(0),
        status: "PENDING_APPROVAL",
      },
    ],
  });

  // Payments & Allocations
  await prisma.payment.create({
    data: {
      paymentCode: "CPE-PAY-2026-001",
      partnerId: partnerA.id,
      totalAmount: new Prisma.Decimal(900),
      paidAt: new Date("2026-01-31"),
      method: "BANK_TRANSFER",
      referenceNo: "KBANK-20260131-001",
      notes: "จ่ายส่วนแบ่งโครงการโรงพยาบาล A ชั้น 1 (2 รายการ)",
      recordedByUserId: adminUserId,
      allocations: {
        create: [
          { commissionId: comm1.id, amount: new Prisma.Decimal(300) },
          { commissionId: comm2.id, amount: new Prisma.Decimal(600) },
        ],
      },
    },
  });

  await prisma.payment.create({
    data: {
      paymentCode: "CPE-PAY-2026-002",
      partnerId: partnerA01.id,
      totalAmount: new Prisma.Decimal(6400),
      paidAt: new Date("2026-02-28"),
      method: "BANK_TRANSFER",
      referenceNo: "SCB-20260228-042",
      notes: "จ่ายส่วนแบ่งงวดที่ 1 (50%) โครงการ PM คอนโด เดอะ ไพรม์",
      recordedByUserId: adminUserId,
      allocations: {
        create: [
          { commissionId: comm4Direct.id, amount: new Prisma.Decimal(6400) },
        ],
      },
    },
  });

  await prisma.payment.create({
    data: {
      paymentCode: "CPE-PAY-2026-003",
      partnerId: partnerB.id,
      totalAmount: new Prisma.Decimal(42500),
      paidAt: new Date("2026-01-25"),
      method: "BANK_TRANSFER",
      referenceNo: "BBL-20260125-099",
      notes: "จ่ายครบส่วนแบ่งโครงการโรงแรม รอยัล แกรนด์ พลาซ่า",
      recordedByUserId: adminUserId,
      allocations: {
        create: [{ commissionId: comm6.id, amount: new Prisma.Decimal(42500) }],
      },
    },
  });

  // Initial Audit Log
  await prisma.auditLog.create({
    data: {
      actorUserId: adminUserId,
      actorName: "ระบบ (Seed Demo)",
      action: "SEED_DEMO_DATA",
      entityType: "SYSTEM",
      summary: "สร้างข้อมูลจำลอง (Demo Data) สำหรับทดสอบระบบ Chang Pround Engineering",
      afterData: {
        partners: 5,
        locations: 5,
        projects: 7,
        payments: 3,
      },
    },
  });

  console.log("Demo data seeded successfully!");
  console.log("Demo Partner Credentials (Password for all demo partners: Partner1234!):");
  console.log("  - partner_a     (CPE-P001 - Level 1)");
  console.log("  - partner_a01   (CPE-P002 - Level 2 under A)");
  console.log("  - partner_a02   (CPE-P003 - Level 2 under A)");
  console.log("  - partner_a0101 (CPE-P004 - Level 3 under A01)");
  console.log("  - partner_b     (CPE-P005 - Level 1)");
  void comm4Network;
}

async function main() {
  const admin = await seedProductionEssentials();

  if (process.env.SEED_DEMO === "true") {
    await seedDemoData(admin.id);
  } else {
    console.log("SEED_DEMO is not 'true'. Only production essentials were ensured.");
  }
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
