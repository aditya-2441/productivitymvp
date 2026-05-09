import InfoTooltip from "@/components/InfoTooltip";
import type { ICMetrics } from "@/lib/metricsService";
import {
  Bug,
  Clock,
  GitPullRequest,
  Info,
  Layers,
  Rocket,
} from "lucide-react";

type ExecutiveSummaryProps = {
  metrics: ICMetrics;
};

function formatMetric(value: number | null, digits = 2, suffix = ""): string {
  if (value === null || Number.isNaN(value)) {
    return "No data";
  }

  return `${value.toFixed(digits)}${suffix}`;
}

type MetricCardConfig = {
  label: string;
  tooltip: string;
  value: string;
  icon: typeof Rocket;
  accent: string;
};

export default function ExecutiveSummary({ metrics }: ExecutiveSummaryProps) {
  const cards: MetricCardConfig[] = [
    {
      label: "Lead time for changes",
      tooltip:
        "Average days from code commit to a successful production deployment (successful CI deployments in this month).",
      value: formatMetric(metrics.leadTimeForChanges, 2, " days"),
      icon: Clock,
      accent: "border-l-indigo-500",
    },
    {
      label: "Cycle time",
      tooltip: "Average time from issue In Progress to Done for work completed this month.",
      value: formatMetric(metrics.cycleTime, 2, " days"),
      icon: Layers,
      accent: "border-l-sky-500",
    },
    {
      label: "PR throughput",
      tooltip: "Number of pull requests merged in the selected month.",
      value: String(metrics.prThroughput),
      icon: GitPullRequest,
      accent: "border-l-violet-500",
    },
    {
      label: "Deployment frequency",
      tooltip: "Count of successful production deployments in the selected month.",
      value: String(metrics.deploymentFrequency),
      icon: Rocket,
      accent: "border-l-emerald-500",
    },
    {
      label: "Bug rate",
      tooltip:
        "Escaped production defects this month divided by completed issues, expressed as a percentage.",
      value: formatMetric(metrics.bugRate, 1, "%"),
      icon: Bug,
      accent: "border-l-rose-500",
    },
  ];

  return (
    <section aria-label="Executive summary metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <article
            key={card.label}
            className={[
              "rounded-xl border border-slate-200 bg-white p-5 shadow-sm",
              "border-l-4",
              card.accent,
            ].join(" ")}
          >
            <div className="flex items-start justify-between gap-3">
              <InfoTooltip content={card.tooltip}>
                <span className="inline-flex cursor-help items-center gap-1 text-xs font-medium uppercase tracking-wide text-slate-600">
                  {card.label}
                  <Info className="h-3.5 w-3.5 shrink-0 text-slate-400" strokeWidth={2} aria-hidden />
                </span>
              </InfoTooltip>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                <Icon className="h-4 w-4" strokeWidth={2} aria-hidden />
              </span>
            </div>
            <p className="mt-4 text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
              {card.value}
            </p>
          </article>
        );
      })}
    </section>
  );
}
