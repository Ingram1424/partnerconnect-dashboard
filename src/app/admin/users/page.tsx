import { prisma } from "@/lib/prisma";
import { UsersClient } from "@/components/admin/users-client";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      username: true,
      fullName: true,
      email: true,
      role: true,
      status: true,
      lastLoginAt: true,
      createdAt: true,
      partner: { select: { partnerCode: true } },
    },
    orderBy: [{ role: "asc" }, { createdAt: "desc" }],
  });

  return (
    <UsersClient
      initialUsers={users.map((u) => ({
        ...u,
        lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
        createdAt: u.createdAt.toISOString(),
        partnerCode: u.partner?.partnerCode ?? null,
      }))}
    />
  );
}
