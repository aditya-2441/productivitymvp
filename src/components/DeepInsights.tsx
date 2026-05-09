"use client";

import {
  Activity,
  AlertTriangle,
  GitPullRequest,
  Info,
  Timer,
} from "lucide-react";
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
import type { AdvancedMetrics } from "@/lib/metricsService";
import InfoTooltip from "@/components/InfoTooltip";

type DeepInsightsProps = {
  advancedMetrics: AdvancedMetrics;
};

const DONUT_COLORS = [
  "#6366f1",
  "#0ea5e9",
  "#8b5cf6",
  "#10b981",
  "#f43f5e",
  "#f59e0b",
  "#64748b",
];

function severityBadgeStyles(label: string): string {
  const s = label.toLowerCase();
  if (s.includes("sev-1") || s.includes("sev1") || s.includes("p0") || s.includes("critical")) {
    return "border-rose-200 bg-rose-50 text-rose-900";
  }
  if (s.includes("sev-2") || s.includes("sev2") || s.includes("p1")) {
    return "border-amber-200 bg-amber-50 text-amber-900";
  }
  if (s.includes("sev-3") || s.includes("sev3") || s.includes("p2")) {
    return "border-sky-200 bg-sky-50 text-sky-900";
  }
  return "border-slate-200 bg-slate-50 text-slate-800";
}

function CIFailureRing({ pct }: { pct: number | null }) {
  const display = pct ?? 0;
  const r = 52;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, display)) / 100) * c;
  const strokeColor =
    pct === null
      ? "#94a3b8"
      : display > 20
        ? "#f43f5e"
        : display < 10
          ? "#10b981"
          : "#f59e0b";

  return (
    <div className="flex flex-col items-center justify-center">
      <svg width={140} height={140} viewBox="0 0 140 140" className="-rotate-90" aria-hidden>
        <circle cx={70} cy={70} r={r} fill="none" className="stroke-slate-200" strokeWidth={10} />
        <circle
          cx={70}
          cy={70}
          r={r}
          fill="none"
          stroke={strokeColor}
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <p className="-mt-2 text-3xl font-semibold tabular-nums text-slate-900">
        {pct === null ? "—" : `${display.toFixed(1)}%`}
      </p>
    </div>
  );
}

type PieTooltipEntry = {
  name?: string;
  value?: number;
  payload?: { name?: string; value?: number };
};

function IssueTypeTooltip({ active, payload }: any) {
  if (!active || !payload || !payload.length) {
    return null;
  }
  
  // Recharts hides the actual category name one level deeper inside the payload
  const categoryName = payload[0].payload.name;
  const points = payload[0].value;

  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 shadow-md">
      <span className="font-semibold text-slate-900">{categoryName}</span>
      <span className="text-slate-600"> : {points} Points</span>
    </div>
  );
}

type BarTooltipEntry = {
  dataKey?: string | number;
  value?: number;
  name?: string;
};

function LastMileTooltip({ active, payload }: any) {
  if (!active || !payload || !payload.length) {
    return null;
  }

  // Instead of only grabbing payload[0], we loop over all items in the payload
  // so that both "Coding" and "Shipping" show up in the tooltip at the same time.
  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-md space-y-1">
      {payload.map((entry: any, index: number) => (
        <div key={index} className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5">
            {/* Adds a tiny colored dot matching the bar segment */}
            <div 
              className="w-2 h-2 rounded-full" 
              style={{ backgroundColor: entry.color }} 
            />
            <span className="font-medium text-slate-700">{entry.name}:</span>
          </div>
          <span className="text-slate-900 font-semibold">
            {Number(entry.value).toFixed(1)} hours
          </span>
        </div>
      ))}
    </div>
  );
}

const panelClass = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm";

export default function DeepInsights({ advancedMetrics }: DeepInsightsProps) {
  const {
    ciFailureRate,
    issueTypeBreakdown,
    prSizeVsReviewTime,
    bugSeverityIndex,
    bugRootCause,
    lastMileRatio,
    wipThrashing,
    reviewChurnRate,
  } = advancedMetrics;

  const donutData = issueTypeBreakdown.map((row) => ({
    name: row.issueType,
    value: row.storyPoints,
  }));

  const barData = prSizeVsReviewTime.map((row) => ({
    name: row.category,
    hours: row.avgReviewWaitHours === null ? 0 : Number(row.avgReviewWaitHours.toFixed(2)),
    hasData: row.avgReviewWaitHours !== null,
  }));

  const topRoot = bugRootCause[0] ?? null;

  const coding = lastMileRatio.avgCodingHours ?? 0;
  const shipping = lastMileRatio.avgShippingHours ?? 0;
  const totalLastMile = coding + shipping;
  const lastMileChartData =
    totalLastMile > 0
      ? [{ name: "lastMile", coding, shipping }]
      : [{ name: "lastMile", coding: 0, shipping: 0 }];

  const chartTooltipStyle = {
    backgroundColor: "rgba(15, 23, 42, 0.95)",
    border: "1px solid rgba(51, 65, 85, 0.6)",
    borderRadius: "8px",
    fontSize: "12px",
  };

  return (
    <div className="grid gap-6 xl:grid-cols-12">
      <div className={`${panelClass} xl:col-span-4`}>
        <h3 className="text-sm font-semibold text-slate-900">
          <InfoTooltip content="Share of CI deployments that failed versus succeeded this month (only Success and Failed statuses are counted).">
            <span className="inline-flex cursor-help items-center gap-1">
              CI Failure Rate
              <Info className="h-3.5 w-3.5 text-slate-400" strokeWidth={2} aria-hidden />
            </span>
          </InfoTooltip>
        </h3>
        <div className="mt-6 flex justify-center">
          <CIFailureRing pct={ciFailureRate} />
        </div>
      </div>

      <div className={`${panelClass} xl:col-span-4`}>
        <h3 className="text-sm font-semibold text-slate-900">
          <InfoTooltip content="Story points completed this month, grouped by issue type.">
            <span className="inline-flex cursor-help items-center gap-1">
              Issue Type Breakdown
              <Info className="h-3.5 w-3.5 text-slate-400" strokeWidth={2} aria-hidden />
            </span>
          </InfoTooltip>
        </h3>
        <div className="mt-4 h-72 w-full">
          {donutData.length === 0 ? (
            <p className="flex h-full items-center justify-center text-sm text-slate-500">No data</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
              <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={76}
                  paddingAngle={2}
                  strokeWidth={0}
                >
                  {donutData.map((_, i) => (
                    <Cell key={`cell-${i}`} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<IssueTypeTooltip />} />
                <Legend
  verticalAlign="bottom"
  align="center"
  iconType="circle"
  wrapperStyle={{ fontSize: "12px", paddingTop: "12px" }}
  formatter={(value) => <span className="ml-1 font-medium text-slate-700">{value}</span>}
/>
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className={`${panelClass} xl:col-span-4`}>
        <h3 className="text-sm font-semibold text-slate-900">
          <InfoTooltip content="Average review wait hours for merged PRs, grouped by change size (Small &lt;200 lines, Medium 200–500, Large &gt;500).">
            <span className="inline-flex cursor-help items-center gap-1">
              PR Size vs Review Time
              <Info className="h-3.5 w-3.5 text-slate-400" strokeWidth={2} aria-hidden />
            </span>
          </InfoTooltip>
        </h3>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
            <BarChart data={barData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: "#64748b", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "#64748b", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={36}
                label={{
                  value: "Hours",
                  angle: -90,
                  position: "insideLeft",
                  fill: "#64748b",
                  fontSize: 10,
                }}
              />
              <Tooltip
                contentStyle={chartTooltipStyle}
                labelStyle={{ color: "#e2e8f0" }}
                formatter={(value, _name, item) => {
                  const payload = item.payload as { hasData?: boolean } | undefined;
                  if (payload && !payload.hasData) {
                    return ["No data", "Avg wait"];
                  }
                  return [`${Number(value ?? 0)} h`, "Avg review wait"];
                }}
              />
              <Bar dataKey="hours" radius={[6, 6, 0, 0]} fill="#6366f1" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className={`${panelClass} xl:col-span-6`}>
        <h3 className="text-sm font-semibold text-slate-900">
          <InfoTooltip content="Escaped production bugs by severity and the most common root-cause bucket.">
            <span className="inline-flex cursor-help items-center gap-1">
              Quality & Bugs
              <Info className="h-3.5 w-3.5 text-slate-400" strokeWidth={2} aria-hidden />
            </span>
          </InfoTooltip>
        </h3>
        <div className="mt-6 flex flex-col gap-8 lg:flex-row lg:items-start">
          <div className="min-w-0 flex-1">
            <InfoTooltip content="Count of escaped defects by severity label.">
              <p className="mb-3 inline-flex cursor-help items-center gap-1 text-xs font-medium uppercase tracking-wide text-slate-600">
                SEVERITY
                <Info className="h-3 w-3 text-slate-400" strokeWidth={2} aria-hidden />
              </p>
            </InfoTooltip>
            <div className="flex flex-wrap gap-2">
              {bugSeverityIndex.length === 0 ? (
                <span className="text-sm text-slate-500">—</span>
              ) : (
                bugSeverityIndex.map((row) => (
                  <span
                    key={row.label}
                    className={[
                      "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold",
                      severityBadgeStyles(row.label),
                    ].join(" ")}
                  >
                    {row.label}
                    <span className="ml-2 tabular-nums opacity-90">{row.count}</span>
                  </span>
                ))
              )}
            </div>
          </div>
          <div className="flex min-w-0 flex-1 items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" strokeWidth={2} aria-hidden />
            <div className="min-w-0">
              <InfoTooltip content="Root-cause bucket with the highest count of escaped bugs this month.">
                <p className="inline-flex cursor-help items-center gap-1 text-xs font-medium uppercase tracking-wide text-slate-600">
                  TOP ROOT CAUSE
                  <Info className="h-3 w-3 text-slate-400" strokeWidth={2} aria-hidden />
                </p>
              </InfoTooltip>
              {topRoot ? (
                <p className="mt-2 truncate text-lg font-semibold text-slate-900" title={topRoot.label}>
                  {topRoot.label}
                  <span className="ml-2 tabular-nums text-slate-600">({topRoot.count})</span>
                </p>
              ) : (
                <p className="mt-2 text-sm text-slate-500">—</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className={`${panelClass} xl:col-span-6`}>
        <h3 className="mb-6 text-sm font-semibold text-slate-900">
          <InfoTooltip content="Last-mile time split, average review rounds per merged PR, and days with heavy concurrent WIP.">
            <span className="inline-flex cursor-help items-center gap-1">
              Process Friction
              <Info className="h-3.5 w-3.5 text-slate-400" strokeWidth={2} aria-hidden />
            </span>
          </InfoTooltip>
        </h3>

        <div className="space-y-8">
          <div>
            <InfoTooltip content="Average hours from In Progress to Code Complete (blue) versus Code Complete to Done (purple). Ratio is coding ÷ shipping when both are available.">
              <div className="mb-3 inline-flex cursor-help items-center gap-2 text-slate-800">
                <Timer className="h-4 w-4 text-sky-600" aria-hidden />
                <span className="text-sm font-semibold">Last Mile</span>
                <Info className="h-3.5 w-3.5 text-slate-400" strokeWidth={2} aria-hidden />
              </div>
            </InfoTooltip>
            {totalLastMile > 0 ? (
              <div className="h-14 w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                  <BarChart
                    data={lastMileChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 8, left: 8, bottom: 4 }}
                  >
                    <XAxis type="number" hide domain={[0, totalLastMile]} />
                    <YAxis type="category" dataKey="name" hide width={0} />
                    <Tooltip content={<LastMileTooltip />} cursor={{ fill: "rgba(148, 163, 184, 0.15)" }} />
                    <Bar dataKey="coding" stackId="mile" fill="#0ea5e9" name="Coding" radius={[6, 0, 0, 6]} />
                    <Bar dataKey="shipping" stackId="mile" fill="#8b5cf6" name="Shipping" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-14 items-center justify-center rounded-lg bg-slate-50 text-sm text-slate-500">
                —
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-4">
              <InfoTooltip content="Average number of review rounds per merged pull request this month.">
                <div className="inline-flex cursor-help items-center gap-2 text-violet-700">
                  <GitPullRequest className="h-5 w-5" aria-hidden />
                  <span className="text-sm font-semibold">Review Churn</span>
                  <Info className="h-3.5 w-3.5 text-slate-400" strokeWidth={2} aria-hidden />
                </div>
              </InfoTooltip>
              <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900">
                {reviewChurnRate === null ? "—" : reviewChurnRate.toFixed(2)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-4">
              <InfoTooltip content="Days in this month with three or more concurrent open PRs or in-progress issues.">
                <div className="inline-flex cursor-help items-center gap-2 text-emerald-700">
                  <Activity className="h-5 w-5" aria-hidden />
                  <span className="text-sm font-semibold">WIP Thrashing</span>
                  <Info className="h-3.5 w-3.5 text-slate-400" strokeWidth={2} aria-hidden />
                </div>
              </InfoTooltip>
              <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900">{wipThrashing}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
