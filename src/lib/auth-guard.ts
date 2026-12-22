import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { auth } from "./auth";
import { prisma } from "./prisma";

export async function getSessionOrNull() {
  const session = await auth();
  if (!session?.user?.id) return null;

  // Verify user is still active in DB and session tokenVersion has not been revoked
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      username: true,
      fullName: true,
      email: true,
      role: true,
      status: true,
      tokenVersion: true,
      partner: {
        select: { id: true, partnerCode: true, status: true },
      },
    },
  });

  if (!user || user.status !== "ACTIVE") return null;
  if (user.role === "PARTNER" && user.partner?.status === "SUSPENDED") return null;
  if (
    typeof session.user.tokenVersion === "number" &&
    session.user.tokenVersion !== user.tokenVersion
  ) {
    return null;
  }

  return {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    partnerId: user.partner?.id ?? null,
    partnerCode: user.partner?.partnerCode ?? null,
  };
}

export async function requireAdminPage() {
  const user = await getSessionOrNull();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/partner");
  return user;
}

export async function requirePartnerPage(previewPartnerId?: string | null) {
  const user = await getSessionOrNull();
  if (!user) redirect("/login");

  if (user.role === "ADMIN") {
    if (!previewPartnerId) {
      redirect("/admin");
    }
    const partner = await prisma.partner.findUnique({
      where: { id: previewPartnerId },
    });
    if (!partner) {
      redirect("/admin/partners");
    }
    return {
      user,
      partner,
      isPreview: true,
    };
  }

  // Partner role: NEVER allow viewing another partner's portal
  if (!user.partnerId) redirect("/login");
  const partner = await prisma.partner.findUnique({
    where: { id: user.partnerId },
  });
  if (!partner || partner.status !== "ACTIVE") redirect("/login");

  return {
    user,
    partner,
    isPreview: false,
  };
}

export async function requireAdminApi() {
  const user = await getSessionOrNull();
  if (!user) {
    return {
      error: NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 }),
      user: null,
    };
  }
  if (user.role !== "ADMIN") {
    return {
      error: NextResponse.json(
        { error: "คุณไม่มีสิทธิ์ดำเนินการนี้ (เฉพาะผู้ดูแลระบบ)" },
        { status: 403 }
      ),
      user: null,
    };
  }
  return { error: null, user };
}

export async function requireAuthApi() {
  const user = await getSessionOrNull();
  if (!user) {
    return {
      error: NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 }),
      user: null,
    };
  }
  return { error: null, user };
}
