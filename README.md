# Chang Pround Engineering — Partner Management Dashboard

ระบบบริหารเครือข่ายพาร์ทเนอร์ทางธุรกิจสำหรับบริษัท **Chang Pround Engineering (CPE)** ใช้ติดตามพาร์ทเนอร์หลายระดับ สถานที่ที่ได้รับการแนะนำ อาคาร/ชั้น/พื้นที่ โครงการ มูลค่างาน ส่วนแบ่งการตลาด และประวัติการจ่ายเงิน

---

## เทคโนโลยีหลัก (Technology Stack)

- **Frontend / Backend**: Next.js 15 (App Router + Route Handlers) + TypeScript
- **UI**: Tailwind CSS v4 + Corporate UI Components + Lucide Icons
- **Charts**: Recharts
- **Interactive Network Tree**: React Flow (`@xyflow/react`)
- **Database**: PostgreSQL + Prisma ORM (ใช้ `Decimal(14,2)` และ `$transaction` สำหรับรายการทางการเงิน)
- **Authentication**: Auth.js v5 (Credentials + `bcryptjs` + Secure HTTP-only Cookie + Rate Limiting)
- **Export**: ExcelJS (`.xlsx`) + Print-ready PDF
- **Deployment**: Docker + Coolify (ไม่ใช้ Vercel / Supabase Cloud / Firebase)

---

## โครงสร้างฐานข้อมูล (12 ตารางหลัก)

`users`, `partners`, `locations`, `location_areas`, `projects`, `project_commissions`, `payments`, `payment_allocations`, `partner_access_permissions`, `attachments`, `audit_logs`, `company_settings`

---

## การรันทดสอบในเครื่อง (Local Development)

1. คัดลอกไฟล์สภาพแวดล้อม:
   ```bash
   cp .env.example .env
   ```
   แก้ไข `DATABASE_URL` และ `AUTH_SECRET` (สร้าง secret ด้วย `openssl rand -base64 32`)

2. ติดตั้งแพ็กเกจและสร้าง Prisma Client:
   ```bash
   npm install --legacy-peer-deps
   npm run db:generate
   ```

3. รัน Migration และ Seed ข้อมูล:
   - **Production (สร้างเฉพาะ Admin เริ่มต้นและ Company Settings):**
     ```bash
     npm run db:migrate
     npm run db:seed
     ```
   - **Staging / ทดสอบ (เพิ่ม Demo Data แยกจาก Production):**
     ```bash
     npm run db:migrate
     npm run db:seed:demo
     ```

4. เปิดเซิร์ฟเวอร์พัฒนา:
   ```bash
   npm run dev
   ```

### บัญชีทดสอบ (เมื่อรัน `db:seed:demo`)

| บทบาท | Username | Password | หมายเหตุ |
|---|---|---|---|
| Admin | `admin` | `ChangeMe@CPE2026!` | (หรือตามค่าใน `.env`) |
| Partner A (Level 1) | `partner_a` | `Partner1234!` | `CPE-P001` — มีโรงพยาบาล A ชั้น 1 และเครือข่ายย่อย |
| Partner A01 (Level 2) | `partner_a01` | `Partner1234!` | `CPE-P002` — ภายใต้ Partner A |
| Partner A02 (Level 2) | `partner_a02` | `Partner1234!` | `CPE-P003` — ภายใต้ Partner A |
| Partner A0101 (Level 3) | `partner_a0101` | `Partner1234!` | `CPE-P004` — ภายใต้ Partner A01 |
| Partner B (Level 1) | `partner_b` | `Partner1234!` | `CPE-P005` — กลุ่มโรงแรม |

---

## ขั้นตอนการ Deploy บน Coolify ผ่าน GitHub

### 1. สร้างฐานข้อมูล PostgreSQL แยกเฉพาะระบบนี้บน Coolify
1. ไปที่โปรเจกต์ใหม่บน Coolify → **Add Resource** → **Database** → **PostgreSQL 16**
2. ตั้งชื่อ เช่น `cpe-partner-db` และชื่อฐานข้อมูล `cpe_partner_db`
3. **ห้ามเปิด Public Port** ของ PostgreSQL — ใช้ **Internal URL** เชื่อมต่อผ่าน Private Network ของ Coolify เท่านั้น
4. **ห้ามใช้ฐานข้อมูลร่วมกับโปรเจกต์อื่นของบริษัท** และ **ห้าม Reset ฐานข้อมูล**

### 2. สร้าง Application จาก GitHub Repository
1. Push โค้ดนี้ขึ้น GitHub Repository ของบริษัท
2. บน Coolify → **Add Resource** → **Application** → เลือก **GitHub Repository**
3. Build Pack เลือก **Dockerfile** (ระบบจะใช้ `Dockerfile` ที่เตรียมไว้ให้)
4. ตั้ง Domain เช่น `https://partner.changpround.com` (Coolify จะออกใบรับรอง SSL/HTTPS ให้อัตโนมัติผ่าน Let's Encrypt)
5. ตั้งค่า **Health Check**:
   - Path: `/api/health`
   - Port: `3000`

### 3. ตั้งค่า Persistent Storage (สำหรับเอกสารแนบและสลิปโอนเงิน)
1. ไปที่แท็บ **Storages** ของ Application บน Coolify
2. เพิ่ม Persistent Volume:
   - **Mount Path**: `/app/uploads`
   - วิธีนี้ทำให้ไฟล์เอกสารแนบและสลิปไม่สูญหายเมื่อ Redeploy

### 4. ตั้งค่า Environment Variables บน Coolify
กำหนดตัวแปรตาม `.env.example`:
- `DATABASE_URL` = Internal PostgreSQL URL จาก Coolify
- `AUTH_SECRET` = ค่าสุ่มอย่างน้อย 32 ตัวอักษร (`openssl rand -base64 32`)
- `AUTH_TRUST_HOST` = `true`
- `NEXTAUTH_URL` = `https://partner.changpround.com`
- `NEXT_PUBLIC_APP_URL` = `https://partner.changpround.com`
- `UPLOAD_DIR` = `/app/uploads`
- `ADMIN_DEFAULT_USERNAME` = `admin`
- `ADMIN_DEFAULT_PASSWORD` = (ตั้งรหัสผ่านที่ปลอดภัยสำหรับ Production)
- `SEED_DEMO` = `false` (**สำคัญ: ต้องเป็น `false` บน Production**)

### 5. การ Deploy และการป้องกันข้อมูลสูญหาย
- เมื่อ Deploy ทุกครั้ง `docker-entrypoint.sh` จะรัน `npx prisma migrate deploy` เท่านั้น (ปลอดภัย ไม่ลบหรือรีเซ็ตข้อมูลเดิม)
- `prisma/seed.ts` ใช้ `upsert` / `findUnique` แบบ non-destructive จะไม่เขียนทับข้อมูลหรือรหัสผ่านที่มีอยู่แล้ว

---

## การ Backup และ Restore ฐานข้อมูล PostgreSQL

### Backup (ตั้ง Schedule บน Coolify หรือรันคำสั่ง)
```bash
docker exec -t <postgres-container-name> pg_dump -U cpe_partner_user -d cpe_partner_db -F c > cpe_partner_backup_$(date +%Y%m%d_%H%M%S).dump
```

### Restore
```bash
cat cpe_partner_backup_YYYYMMDD_HHMMSS.dump | docker exec -i <postgres-container-name> pg_restore -U cpe_partner_user -d cpe_partner_db --clean --if-exists
```
