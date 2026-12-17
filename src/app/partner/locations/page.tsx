import Link from "next/link";
import { Building2, ChevronRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePartnerPage } from "@/lib/auth-guard";
import { getAuthorizedPartnerScope } from "@/lib/partner-tree";
import { LOCATION_TYPE_LABELS } from "@/lib/constants";
import { formatCurrency, toNumber } from "@/lib/format";
import { PartnerShell } from "@/components/partner/partner-shell";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function PartnerLocationsPage({
  searchParams,
}: {
  searchParams: Promise<{ previewPartnerId?: string }>;
}) {
  const sp = await searchParams;
  const { partner, isPreview } = await requirePartnerPage(sp.previewPartnerId);
  const qs = isPreview ? `?previewPartnerId=${partner.id}` : "";
  const scope = await getAuthorizedPartnerScope(partner.id);

  const locations = await prisma.location.findMany({
    where: { referredByPartnerId: { in: scope.locationPartnerIds } },
    include: {
      referredByPartner: { select: { id: true, partnerCode: true, fullName: true } },
      areas: { select: { id: true } },
      projects: {
        where: { status: { not: "CANCELLED" } },
        select: {
          id: true,
          projectValue: true,
          commissions: {
            where: { partnerId: partner.id },
            select: { amount: true },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <PartnerShell previewPartnerId={sp.previewPartnerId}>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">สถานที่ของฉัน</h1>
          <p className="mt-1 text-sm text-slate-500">
            คลิกชื่อสถานที่เพื่อดูรายการงานทั้งหมดแยกตามอาคาร ชั้น หรือพื้นที่ พร้อมยอดรวมอัตโนมัติ
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {locations.length === 0 ? (
            <Card className="md:col-span-2 p-8 text-center text-sm text-slate-400">
              ยังไม่มีสถานที่ที่แนะนำในระบบ
            </Card>
          ) : (
            locations.map((loc) => {
              const totalVal = loc.projects.reduce(
                (s, p) => s + toNumber(p.projectValue),
                0
              );
              const myComm = loc.projects.reduce(
                (s, p) =>
                  s + p.commissions.reduce((cs, c) => cs + toNumber(c.amount), 0),
                0
              );
              const isOwn = loc.referredByPartnerId === partner.id;
              return (
                <Link
                  key={loc.id}
                  href={`/partner/locations/${loc.id}${qs}`}
                  className="block"
                >
                  <Card className="h-full transition-all hover:border-blue-300 hover:shadow-md">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0F294A]/10 text-[#0F294A]">
                            <Building2 className="h-5 w-5" />
                          </div>
                          <div>
                            <h3 className="font-bold text-slate-900">
                              {loc.name}
                            </h3>
                            <p className="text-xs text-slate-500">
                              {LOCATION_TYPE_LABELS[loc.type]}
                              {loc.province ? ` • ${loc.province}` : ""}
                              {!isOwn
                                ? ` • เครือข่าย (${loc.referredByPartner.fullName})`
                                : ""}
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-slate-400" />
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-xs">
                        <div>
                          <p className="text-slate-400">พื้นที่ / งาน</p>
                          <p className="font-semibold text-slate-800">
                            {loc.areas.length} พื้นที่ / {loc.projects.length} งาน
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400">มูลค่างานรวม</p>
                          <p className="font-semibold text-[#0F294A]">
                            {formatCurrency(totalVal, { withSymbol: true })}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-slate-400">ส่วนแบ่งของฉัน</p>
                          <p className="font-semibold text-blue-700">
                            {formatCurrency(myComm, { withSymbol: true })}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </PartnerShell>
  );
}
