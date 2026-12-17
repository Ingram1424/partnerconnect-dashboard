import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "./prisma";
import { checkRateLimit, resetRateLimit } from "./rate-limit";
import { recordAuditLog } from "./audit";

const loginSchema = z.object({
  username: z.string().trim().min(1, "กรุณากรอกชื่อผู้ใช้งาน"),
  password: z.string().min(1, "กรุณากรอกรหัสผ่าน"),
});

const useSecureCookie = (process.env.NEXTAUTH_URL || "").startsWith("https://");

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 12 * 60 * 60, // 12 hours
  },
  pages: {
    signIn: "/login",
  },
  cookies: {
    sessionToken: {
      name: useSecureCookie
        ? "__Secure-cpe.session-token"
        : "cpe.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: useSecureCookie,
      },
    },
  },
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        username: { label: "ชื่อผู้ใช้งาน", type: "text" },
        password: { label: "รหัสผ่าน", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { username, password } = parsed.data;
        const rateKey = `login:${username.toLowerCase()}`;
        const rate = checkRateLimit(rateKey, 10, 15 * 60 * 1000);
        if (!rate.allowed) {
          throw new Error("RATE_LIMITED");
        }

        const user = await prisma.user.findUnique({
          where: { username },
          include: {
            partner: {
              select: { id: true, partnerCode: true, status: true },
            },
          },
        });

        if (!user) {
          await recordAuditLog({
            actorName: username,
            action: "LOGIN_FAILED",
            entityType: "AUTH",
            summary: `เข้าสู่ระบบไม่สำเร็จ (ไม่พบผู้ใช้: ${username})`,
          });
          return null;
        }

        if (user.status !== "ACTIVE") {
          await recordAuditLog({
            actorUserId: user.id,
            actorName: user.fullName,
            action: "LOGIN_BLOCKED",
            entityType: "AUTH",
            entityId: user.id,
            summary: `บัญชี ${user.username} ถูกระงับการใช้งาน`,
          });
          throw new Error("ACCOUNT_SUSPENDED");
        }

        if (user.role === "PARTNER" && user.partner?.status === "SUSPENDED") {
          throw new Error("ACCOUNT_SUSPENDED");
        }

        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) {
          await recordAuditLog({
            actorUserId: user.id,
            actorName: user.fullName,
            action: "LOGIN_FAILED",
            entityType: "AUTH",
            entityId: user.id,
            summary: `รหัสผ่านไม่ถูกต้องสำหรับผู้ใช้ ${user.username}`,
          });
          return null;
        }

        resetRateLimit(rateKey);

        await prisma.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        });

        await recordAuditLog({
          actorUserId: user.id,
          actorName: user.fullName,
          action: "LOGIN_SUCCESS",
          entityType: "AUTH",
          entityId: user.id,
          summary: `เข้าสู่ระบบสำเร็จ (${user.role})`,
        });

        return {
          id: user.id,
          username: user.username,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          partnerId: user.partner?.id ?? null,
          partnerCode: user.partner?.partnerCode ?? null,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id ?? "";
        token.username = user.username;
        token.fullName = user.fullName;
        token.role = user.role;
        token.partnerId = user.partnerId;
        token.partnerCode = user.partnerCode;
      }
      return token;
    },
    async session({ session, token }) {
      session.user = {
        ...session.user,
        id: token.id,
        username: token.username,
        fullName: token.fullName,
        role: token.role,
        partnerId: token.partnerId,
        partnerCode: token.partnerCode,
      };
      return session;
    },
  },
});
