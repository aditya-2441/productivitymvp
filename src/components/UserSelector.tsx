"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { DeveloperOption } from "@/lib/metricsService";

type UserSelectorProps = {
  developers: DeveloperOption[];
  currentDev: string;
  currentMonth: string;
};

const MONTH_OPTIONS = ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05"] as const;

export default function UserSelector({
  developers,
  currentDev,
  currentMonth,
}: UserSelectorProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const updateParams = (key: "dev" | "month", value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set(key, value);

    if (key === "dev" && !params.get("month")) {
      params.set("month", currentMonth);
    }

    if (key === "month" && !params.get("dev")) {
      params.set("dev", currentDev);
    }

    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <div className="grid gap-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm md:grid-cols-2">
      <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
        Developer
        <select
          value={currentDev}
          onChange={(event) => updateParams("dev", event.target.value)}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none ring-0 transition focus:border-zinc-500"
        >
          {developers.map((developer) => (
            <option key={developer.developer_id} value={developer.developer_id}>
              {developer.developer_name} ({developer.team_name})
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
        Month
        <select
          value={currentMonth}
          onChange={(event) => updateParams("month", event.target.value)}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none ring-0 transition focus:border-zinc-500"
        >
          {MONTH_OPTIONS.map((month) => (
            <option key={month} value={month}>
              {month}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
