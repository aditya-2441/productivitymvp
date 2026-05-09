"use client";

import { useState } from "react";
import { Info, Sparkles, Loader2 } from "lucide-react";
import { generateInsights, type ICMetrics, type Insights } from "@/lib/metricsService";

type AiInsightsProps = {
  metrics: ICMetrics;
};

export default function AiInsightGenerator({ metrics }: AiInsightsProps) {
  const [insights, setInsights] = useState<Insights | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleGenerateClick = async () => {
    setIsLoading(true);
    try {
      const result = await generateInsights(metrics);
      setInsights(result);
    } catch (error) {
      console.error("Failed to generate insights:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // State 1: Before clicking the button (or while loading)
  if (!insights) {
    return (
      <div className="flex w-full items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8">
        <button
          onClick={handleGenerateClick}
          disabled={isLoading}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-70 shadow-sm"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing performance data (this takes ~15s)...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Generate AI Manager Insights
            </>
          )}
        </button>
      </div>
    );
  }

  // State 2: After the AI finishes (keeping your exact styling!)
  return (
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
  );
}