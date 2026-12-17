import path from "node:path";
import fs from "node:fs/promises";
import crypto from "node:crypto";

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
]);

export function getUploadDir(): string {
  return process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");
}

export function getMaxUploadBytes(): number {
  const mb = Number(process.env.MAX_UPLOAD_SIZE_MB || "10");
  return (Number.isFinite(mb) && mb > 0 ? mb : 10) * 1024 * 1024;
}

export async function saveUploadedFile(file: File): Promise<{
  fileName: string;
  storedName: string;
  mimeType: string;
  fileSize: number;
}> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error(
      "รองรับเฉพาะไฟล์ PDF, รูปภาพ (JPG/PNG/WEBP), Excel, Word หรือ TXT เท่านั้น"
    );
  }

  const maxBytes = getMaxUploadBytes();
  if (file.size > maxBytes) {
    throw new Error(
      `ขนาดไฟล์เกินกำหนด (สูงสุด ${Math.round(maxBytes / 1024 / 1024)} MB)`
    );
  }

  const uploadDir = getUploadDir();
  await fs.mkdir(uploadDir, { recursive: true });

  const ext = path.extname(file.name).replace(/[^a-zA-Z0-9.]/g, "").slice(0, 10);
  const storedName = `${Date.now()}-${crypto.randomBytes(12).toString("hex")}${ext}`;
  const targetPath = path.join(uploadDir, storedName);

  const arrayBuffer = await file.arrayBuffer();
  await fs.writeFile(targetPath, Buffer.from(arrayBuffer));

  return {
    fileName: file.name,
    storedName,
    mimeType: file.type,
    fileSize: file.size,
  };
}

export async function readUploadedFile(storedName: string): Promise<Buffer> {
  const safeName = path.basename(storedName);
  const uploadDir = getUploadDir();
  const fullPath = path.join(uploadDir, safeName);
  return fs.readFile(fullPath);
}

export async function deleteUploadedFile(storedName: string): Promise<void> {
  const safeName = path.basename(storedName);
  const uploadDir = getUploadDir();
  const fullPath = path.join(uploadDir, safeName);
  await fs.unlink(fullPath).catch(() => {});
}
