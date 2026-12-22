import type { UserRole } from "@prisma/client";
import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface User {
    id: string;
    username: string;
    fullName: string;
    role: UserRole;
    partnerId: string | null;
    partnerCode: string | null;
    tokenVersion: number;
  }

  interface Session {
    user: {
      id: string;
      username: string;
      fullName: string;
      email?: string | null;
      role: UserRole;
      partnerId: string | null;
      partnerCode: string | null;
      tokenVersion: number;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    username: string;
    fullName: string;
    role: UserRole;
    partnerId: string | null;
    partnerCode: string | null;
    tokenVersion: number;
  }
}
