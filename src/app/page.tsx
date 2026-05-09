import AiInsightGenerator from "@/components/AiInsightGenerator";
import DeepInsights from "@/components/DeepInsights";
import ExecutiveSummary from "@/components/ExecutiveSummary";
import UserSelector from "@/components/UserSelector";
import {
  getAllDevelopers,
  getICMetrics,
  type ICMetrics,
} from "@/lib/metricsService";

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
            <AiInsightGenerator metrics={metrics} />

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
