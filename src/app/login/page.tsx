import { redirect } from "next/navigation";
import { Network } from "lucide-react";
import { getSessionOrNull } from "@/lib/auth-guard";
import { getCompanySettings } from "@/lib/settings";
import { LoginForm } from "@/components/auth/login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const user = await getSessionOrNull();
  if (user) {
    redirect(user.role === "ADMIN" ? "/admin" : "/partner");
  }

  const params = await searchParams;
  const settings = await getCompanySettings();
  const portalName = settings.portalName || "PartnerConnect";

  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-[#0B1E38] via-[#12325B] to-[#0b1f38] px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 text-center">
          {settings.portalLogoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={settings.portalLogoUrl}
              alt={portalName}
              className="mx-auto mb-3 h-14 w-auto max-w-[280px] object-contain"
            />
          ) : (
            <div className="mx-auto mb-4 flex items-center justify-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-lg shadow-blue-900/40 ring-1 ring-white/20">
                <Network className="h-6 w-6" />
              </div>
              <div className="text-left">
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  {portalName}
                </h1>
                <p className="text-[11px] font-medium tracking-wider text-blue-200 uppercase">
                  Business Partner Dashboard
                </p>
              </div>
            </div>
          )}
          <p className="mt-2 text-sm text-slate-300">
            ระบบบริหารแผนธุรกิจ โครงการ และเครือข่ายพาร์ทเนอร์
          </p>
        </div>

        <LoginForm callbackUrl={params.callbackUrl} />

        <p className="mt-6 text-center text-xs text-slate-400">
          ไม่มีระบบสมัครสมาชิกด้วยตนเอง หากต้องการบัญชีเข้าใช้งาน กรุณาติดต่อผู้ดูแลระบบ {portalName}
        </p>
      </div>
    </div>
  );
}
