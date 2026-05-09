"use server";

import {
  generateInsights,
  type ICMetrics,
  type Insights,
} from "@/lib/metricsService";

export async function generateInsightsAction(metrics: ICMetrics): Promise<Insights> {
  return generateInsights(metrics);
}
