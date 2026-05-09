import { getTeamMetrics, type TeamMetrics } from "@/lib/metricsService";

type ManagerPageProps = {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
};

const DEFAULT_MONTH = "2026-04";
const MONTH_OPTIONS = ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05"] as const;

function getParamValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function formatMetric(value: number | null, digits = 2, suffix = ""): string {
  if (value === null || Number.isNaN(value)) {
    return "N/A";
  }

  return `${value.toFixed(digits)}${suffix}`;
}

function TeamMetricsRow({ member }: { member: TeamMetrics }) {
  return (
    <tr className="border-b border-zinc-100 last:border-b-0">
      <td className="px-4 py-3 text-zinc-900">{member.developer_name}</td>
      <td className="px-4 py-3 text-zinc-700">{member.team_name}</td>
      <td className="px-4 py-3 text-zinc-700">{member.prThroughput}</td>
      <td className="px-4 py-3 text-zinc-700">{member.deploymentFrequency}</td>
      <td className="px-4 py-3 text-zinc-700">{formatMetric(member.cycleTime, 2)}</td>
      <td className="px-4 py-3 text-zinc-700">{formatMetric(member.leadTimeForChanges, 2)}</td>
      <td className="px-4 py-3 text-zinc-700">{formatMetric(member.bugRate, 1, "%")}</td>
      <td className="px-4 py-3 text-zinc-700">{formatMetric(member.advancedMetrics.reviewChurnRate, 1)}</td>
      <td className="px-4 py-3 text-zinc-700">{formatMetric(member.advancedMetrics.ciFailureRate, 1, "%")}</td>
    </tr>
  );
}

export default async function ManagerPage({ searchParams }: ManagerPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const month = getParamValue(resolvedSearchParams?.month) ?? DEFAULT_MONTH;
  const teamMetrics = await getTeamMetrics(month);

  return (
    <main className="min-h-screen bg-zinc-50 px-4 py-8 text-zinc-900 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Manager Summary</h1>
          <p className="text-sm text-zinc-600">Team-level monthly delivery and quality overview.</p>
        </header>

        <form method="get" className="flex items-end gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
          <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
            Month
            <select
              name="month"
              defaultValue={month}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none ring-0 transition focus:border-zinc-500"
            >
              {MONTH_OPTIONS.map((monthOption) => (
                <option key={monthOption} value={monthOption}>
                  {monthOption}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
          >
            Apply
          </button>
        </form>

        <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-zinc-100 text-zinc-700">
                <tr>
                  <th className="px-4 py-3 font-semibold">Developer Name</th>
                  <th className="px-4 py-3 font-semibold">Team</th>
                  <th className="px-4 py-3 font-semibold">PR Throughput</th>
                  <th className="px-4 py-3 font-semibold">Deployment Freq</th>
                  <th className="px-4 py-3 font-semibold">Cycle Time (days)</th>
                  <th className="px-4 py-3 font-semibold">Lead Time (days)</th>
                  <th className="px-4 py-3 font-semibold">Bug Rate</th>
                  <th className="px-4 py-3 font-semibold">Review Churn</th>
                  <th className="px-4 py-3 font-semibold">CI Failure Rate</th>
                </tr>
              </thead>
              <tbody>
                {teamMetrics.map((member) => (
                  <TeamMetricsRow key={member.developer_id} member={member} />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
