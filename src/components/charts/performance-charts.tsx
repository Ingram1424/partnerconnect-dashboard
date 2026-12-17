"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export interface MonthlyMetric {
  month: string;
  projectValue: number;
  commission: number;
}

export interface StatusMetric {
  name: string;
  value: number;
  color: string;
}

export function PerformanceCharts({
  monthlyData,
  statusData,
}: {
  monthlyData: MonthlyMetric[];
  statusData: StatusMetric[];
}) {
  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
      <Card className="xl:col-span-2">
        <CardHeader>
          <CardTitle>สรุปมูลค่าโครงการและส่วนแบ่งการตลาดรายเดือน</CardTitle>
          <CardDescription>
            แสดงมูลค่าโครงการรวม (ไม่นับซ้ำ) เทียบกับยอดส่วนแบ่งการตลาด (บาท)
          </CardDescription>
        </CardHeader>
        <CardContent className="h-[300px]">
          {monthlyData.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              ยังไม่มีข้อมูลโครงการสำหรับแสดงกราฟ
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyData}
                margin={{ top: 10, right: 12, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis
                  tick={{ fontSize: 11, fill: "#475569" }}
                  tickFormatter={(v) =>
                    v >= 1000000
                      ? `${(v / 1000000).toFixed(1)}M`
                      : v >= 1000
                      ? `${Math.round(v / 1000)}k`
                      : String(v)
                  }
                />
                <Tooltip
                  formatter={(value: number) =>
                    `฿${new Intl.NumberFormat("th-TH").format(value)}`
                  }
                  contentStyle={{
                    borderRadius: "8px",
                    borderColor: "#e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar
                  dataKey="projectValue"
                  name="มูลค่าโครงการ"
                  fill="#0F294A"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="commission"
                  name="ส่วนแบ่งการตลาด"
                  fill="#2563EB"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>สัดส่วนสถานะโครงการ</CardTitle>
          <CardDescription>จำนวนโครงการแยกตามขั้นตอนการทำงาน</CardDescription>
        </CardHeader>
        <CardContent className="h-[300px]">
          {statusData.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              ยังไม่มีข้อมูลโครงการ
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={52}
                  outerRadius={86}
                  paddingAngle={3}
                >
                  {statusData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: number) => `${val} โครงการ`}
                  contentStyle={{
                    borderRadius: "8px",
                    borderColor: "#e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
