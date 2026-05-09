import DeepInsights from "@/components/DeepInsights";
import ExecutiveSummary from "@/components/ExecutiveSummary";
import UserSelector from "@/components/UserSelector";
import {
  generateInsights,
  getAllDevelopers,
  getICMetrics,
  type ICMetrics,
} from "@/lib/metricsService";
import { Info } from "lucide-react";

type HomePageProps = {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
};

const DEFAULT_DEVELOPER_ID = "DEV-002";
const DEFAULT_MONTH = "2026-04";

function getParamValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function hasAnyMetricData(metrics: ICMetrics): boolean {
  return (
    metrics.leadTimeForChanges !== null ||
    metrics.cycleTime !== null ||
    metrics.prThroughput > 0 ||
    metrics.deploymentFrequency > 0 ||
    (metrics.bugRate !== null && metrics.bugRate > 0) ||
    metrics.totalCompletedIssues > 0
  );
}

export default async function Home({ searchParams }: HomePageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;

  const dev = getParamValue(resolvedSearchParams?.dev) ?? DEFAULT_DEVELOPER_ID;
  const month = getParamValue(resolvedSearchParams?.month) ?? DEFAULT_MONTH;

  const developers = await getAllDevelopers();
  const selectedDev = developers.some((developer) => developer.developer_id === dev)
    ? dev
    : (developers[0]?.developer_id ?? DEFAULT_DEVELOPER_ID);

  const metrics = await getICMetrics(selectedDev, month);
  const insights = await generateInsights(metrics);
  const showData = hasAnyMetricData(metrics);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl space-y-10">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            IC Productivity Dashboard
          </h1>
          <p className="text-sm text-slate-600">Monthly delivery metrics for individual contributors.</p>
        </header>

        <div className="sticky top-14 z-20 -mx-4 border-b border-slate-200 bg-slate-50/95 px-4 py-3 backdrop-blur-sm sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <UserSelector developers={developers} currentDev={selectedDev} currentMonth={month} />
        </div>

        {!showData ? (
          <section className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
            <h2 className="text-lg font-medium text-slate-900">No data for this month</h2>
            <p className="mt-2 text-sm text-slate-600">
              Try another month or developer to view metrics.
            </p>
          </section>
        ) : (
          <>
            <section
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
              aria-labelledby="story-heading"
            >
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <Info className="h-5 w-5" strokeWidth={2} aria-hidden />
                </span>
                <div className="min-w-0 flex-1 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 id="story-heading" className="text-base font-semibold tracking-tight text-slate-900">
                      Story
                    </h2>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium uppercase tracking-wide text-slate-600">
                      Insights
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-700">{insights.story}</p>
                  <ul className="space-y-2 text-sm text-slate-600">
                    {insights.nextSteps.map((step) => (
                      <li key={step} className="flex items-start gap-2">
                        <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400" aria-hidden />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            <ExecutiveSummary metrics={metrics} />

            <div className="relative py-1">
              <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-slate-200" />
              <h2 className="relative mx-auto w-max bg-slate-50 px-4 text-center text-xs font-semibold uppercase tracking-widest text-slate-500">
                Diagnostic breakdown
              </h2>
            </div>

            <DeepInsights advancedMetrics={metrics.advancedMetrics} />
          </>
        )}
      </div>
    </main>
  );
}
