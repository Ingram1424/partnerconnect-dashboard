import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionOrNull } from "@/lib/auth-guard";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function SharedPartnerLinkPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const user = await getSessionOrNull();
  if (!user) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/p/${code}`)}`);
  }

  const partner = await prisma.partner.findUnique({
    where: { partnerCode: code },
    select: { id: true, partnerCode: true, fullName: true },
  });

  if (!partner) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <ShieldAlert className="mx-auto h-10 w-10 text-amber-500" />
          <h1 className="mt-3 text-lg font-bold text-slate-900">
            ไม่พบลิงก์พาร์ทเนอร์นี้
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            รหัสพาร์ทเนอร์ {code} ไม่มีอยู่ในระบบ
          </p>
          <Link href="/" className="mt-4 inline-block">
            <Button>กลับหน้าหลัก</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (user.role === "ADMIN") {
    redirect(`/partner?previewPartnerId=${partner.id}`);
  }

  if (user.partnerId === partner.id) {
    redirect("/partner");
  }

  // Partner tried to access another partner's shared link -> strictly blocked!
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="max-w-md rounded-xl border border-rose-200 bg-white p-6 text-center shadow-sm">
        <ShieldAlert className="mx-auto h-10 w-10 text-rose-600" />
        <h1 className="mt-3 text-lg font-bold text-slate-900">
          ไม่มีสิทธิ์เข้าถึงหน้านี้
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          คุณกำลังเข้าสู่ระบบด้วยบัญชีพาร์ทเนอร์อื่น ไม่สามารถดูข้อมูลของรหัส{" "}
          <strong>{code}</strong> ได้
        </p>
        <Link href="/partner" className="mt-5 inline-block">
          <Button>กลับสู่หน้าพอร์ทัลของฉัน</Button>
        </Link>
      </div>
    </div>
  );
}
