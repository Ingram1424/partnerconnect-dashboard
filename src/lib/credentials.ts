import { prisma } from "./prisma";

/**
 * Finds the next sequential username in the format cpe01, cpe02, ...
 */
export async function getNextCpeUsername(): Promise<string> {
  const users = await prisma.user.findMany({
    where: { username: { startsWith: "cpe" } },
    select: { username: true },
  });

  let maxNum = 0;
  for (const u of users) {
    const m = /^cpe(\d+)$/i.exec(u.username);
    if (m) {
      const n = Number(m[1]);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }

  return `cpe${String(maxNum + 1).padStart(2, "0")}`;
}
