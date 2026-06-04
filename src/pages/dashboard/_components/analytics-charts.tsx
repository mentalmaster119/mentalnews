import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { TrendingUp, BarChart2, PieChartIcon, Mail } from "lucide-react";

type ChartData = {
  contentsByStatus: { name: string; value: number; color: string }[];
  sourceByType: { name: string; value: number }[];
  snsByPlatform: { name: string; value: number }[];
  newsletter: { draft: number; ready: number; sent: number; total: number };
  dailyTrend: { date: string; count: number }[];
  totalContents: number;
  totalSnsPosts: number;
};

const PLATFORM_COLORS = [
  "var(--color-chart-5)",
  "var(--color-chart-1)",
  "var(--color-chart-3)",
  "var(--color-chart-2)",
];

const SOURCE_COLORS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
];

type TooltipPayload = {
  name?: string;
  value?: number;
  color?: string;
};

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-lg px-3 py-2 shadow-md text-sm">
      {label && <p className="text-muted-foreground text-xs mb-1">{label}</p>}
      {payload.map((p, i) => (
        <p key={i} className="font-medium text-foreground">
          {p.name ? `${p.name}: ` : ""}{p.value}
        </p>
      ))}
    </div>
  );
}

export function AnalyticsChartsSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-52 w-full" />
      ))}
    </div>
  );
}

export default function AnalyticsCharts({ data }: { data: ChartData | null | undefined }) {
  if (data === undefined) return <AnalyticsChartsSkeleton />;
  if (!data || data.totalContents === 0) return null;

  const hasSnsPosts = data.totalSnsPosts > 0;
  const hasTrend = data.dailyTrend.some((d) => d.count > 0);

  // 최근 14일만 표시 (너무 좁으면 읽기 어려움)
  const trendSlice = data.dailyTrend.slice(-14);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* 콘텐츠 상태별 도넛 차트 */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2 text-muted-foreground">
            <PieChartIcon className="w-4 h-4" />
            콘텐츠 파이프라인
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex items-center gap-4">
            <ResponsiveContainer width="50%" height={140}>
              <PieChart>
                <Pie
                  data={data.contentsByStatus}
                  cx="50%"
                  cy="50%"
                  innerRadius={38}
                  outerRadius={58}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {data.contentsByStatus.map((entry, index) => (
                    <Cell key={index} fill={entry.color} stroke="transparent" />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-col gap-2 flex-1">
              {data.contentsByStatus.map((item, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ background: item.color }}
                    />
                    <span className="text-xs text-muted-foreground">{item.name}</span>
                  </div>
                  <span className="text-xs font-bold text-foreground">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 소스 타입별 막대 차트 */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2 text-muted-foreground">
            <BarChart2 className="w-4 h-4" />
            소스 유형별 분포
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={data.sourceByType} barSize={20}>
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis hide allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "var(--color-muted)", opacity: 0.4 }} />
              <Bar dataKey="value" name="콘텐츠" radius={[4, 4, 0, 0]}>
                {data.sourceByType.map((_, index) => (
                  <Cell key={index} fill={SOURCE_COLORS[index % SOURCE_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* SNS 플랫폼별 */}
      {hasSnsPosts && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2 text-muted-foreground">
              <BarChart2 className="w-4 h-4" />
              SNS 플랫폼별 게시물
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <ResponsiveContainer width="100%" height={140}>
              <BarChart data={data.snsByPlatform} barSize={20}>
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis hide allowDecimals={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: "var(--color-muted)", opacity: 0.4 }} />
                <Bar dataKey="value" name="게시물" radius={[4, 4, 0, 0]}>
                  {data.snsByPlatform.map((_, index) => (
                    <Cell key={index} fill={PLATFORM_COLORS[index % PLATFORM_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* 뉴스레터 현황 */}
      {data.newsletter.total > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2 text-muted-foreground">
              <Mail className="w-4 h-4" />
              뉴스레터 현황
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex items-center gap-3 h-[140px]">
              <ResponsiveContainer width="50%" height={140}>
                <PieChart>
                  <Pie
                    data={[
                      { name: "초안", value: data.newsletter.draft },
                      { name: "발송 준비", value: data.newsletter.ready },
                      { name: "발송 완료", value: data.newsletter.sent },
                    ]}
                    cx="50%"
                    cy="50%"
                    innerRadius={38}
                    outerRadius={58}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    <Cell fill="var(--color-muted-foreground)" stroke="transparent" />
                    <Cell fill="var(--color-chart-2)" stroke="transparent" />
                    <Cell fill="var(--color-chart-1)" stroke="transparent" />
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-col gap-2 flex-1">
                {[
                  { label: "초안", value: data.newsletter.draft, color: "var(--color-muted-foreground)" },
                  { label: "발송 준비", value: data.newsletter.ready, color: "var(--color-chart-2)" },
                  { label: "발송 완료", value: data.newsletter.sent, color: "var(--color-chart-1)" },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: item.color }} />
                      <span className="text-xs text-muted-foreground">{item.label}</span>
                    </div>
                    <span className="text-xs font-bold text-foreground">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 최근 14일 수집 추이 — 전체 너비 */}
      {hasTrend && (
        <Card className={data.newsletter.total > 0 && hasSnsPosts ? "md:col-span-2" : ""}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2 text-muted-foreground">
              <TrendingUp className="w-4 h-4" />
              최근 14일 콘텐츠 수집 추이
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <ResponsiveContainer width="100%" height={120}>
              <LineChart data={trendSlice}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                  interval={2}
                />
                <YAxis hide allowDecimals={false} />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey="count"
                  name="수집"
                  stroke="var(--color-primary)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: "var(--color-primary)" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
