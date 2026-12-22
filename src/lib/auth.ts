import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "./prisma";
import { checkRateLimit, resetRateLimit } from "./rate-limit";
import { recordAuditLog } from "./audit";

class RateLimitedError extends CredentialsSignin {
  code = "rate_limited";
}

class AccountSuspendedError extends CredentialsSignin {
  code = "account_suspended";
}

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
      async authorize(credentials, request) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { username, password } = parsed.data;
        const clientIp =
          request?.headers?.get("x-forwarded-for")?.split(",")[0]?.trim() ||
          request?.headers?.get("x-real-ip") ||
          "unknown";

        const rateKey = `login:user:${username.toLowerCase()}`;
        const ipRateKey = `login:ip:${clientIp}`;
        const userRate = checkRateLimit(rateKey, 10, 15 * 60 * 1000);
        const ipRate =
          clientIp !== "unknown"
            ? checkRateLimit(ipRateKey, 30, 15 * 60 * 1000)
            : { allowed: true, remaining: 30, retryAfterSeconds: 0 };

        if (!userRate.allowed || !ipRate.allowed) {
          throw new RateLimitedError();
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
            ipAddress: clientIp !== "unknown" ? clientIp : undefined,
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
            ipAddress: clientIp !== "unknown" ? clientIp : undefined,
            summary: `บัญชี ${user.username} ถูกระงับการใช้งาน`,
          });
          throw new AccountSuspendedError();
        }

        if (user.role === "PARTNER" && user.partner?.status === "SUSPENDED") {
          throw new AccountSuspendedError();
        }

        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) {
          await recordAuditLog({
            actorUserId: user.id,
            actorName: user.fullName,
            action: "LOGIN_FAILED",
            entityType: "AUTH",
            entityId: user.id,
            ipAddress: clientIp !== "unknown" ? clientIp : undefined,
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
          ipAddress: clientIp !== "unknown" ? clientIp : undefined,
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
          tokenVersion: user.tokenVersion,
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
        token.tokenVersion = user.tokenVersion ?? 0;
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
        tokenVersion: token.tokenVersion ?? 0,
      };
      return session;
    },
  },
});
