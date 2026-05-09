"use client";

import { useState, useTransition, useEffect } from "react";
import { generateInsightsAction } from "@/app/actions/insights";
import type { ICMetrics, Insights } from "@/lib/metricsService";

type AiInsightGeneratorProps = {
  metrics: ICMetrics;
};

export default function AiInsightGenerator({ metrics }: AiInsightGeneratorProps) {
  const [insights, setInsights] = useState<Insights | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // RESET LOGIC: 
  // Whenever the metrics object changes (new dev or new month), 
  // we clear out the old AI story and errors to show the button again.
  useEffect(() => {
    setInsights(null);
    setError(null);
  }, [metrics]); 

  const handleGenerate = () => {
    setError(null);
    startTransition(async () => {
      try {
        const result = await generateInsightsAction(metrics);
        setInsights(result);
      } catch (err) {
        setError("Could not generate insights right now. Please try again.");
      }
    });
  };

  if (insights) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm" aria-labelledby="story-heading">
        <div className="min-w-0 flex-1 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="story-heading" className="text-base font-semibold tracking-tight text-slate-900">
              Story
            </h2>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium uppercase tracking-wide text-slate-600">
              AI Insights
            </span>
          </div>
          <p className="text-sm leading-relaxed text-slate-700">{insights.story}</p>
          <ul className="space-y-2 text-sm text-slate-600">
            {insights.nextSteps.map((step, index) => (
              // Using index as part of key just in case steps aren't unique strings
              <li key={`${step}-${index}`} className="flex items-start gap-2">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400" aria-hidden />
                <span>{step}</span>
              </li>
            ))}
          </ul>
          {/* Optional: Add a 'Clear' button here if you want to allow manual reset */}
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-3">
      {!isPending && (
        <button
          type="button"
          onClick={handleGenerate}
          disabled={isPending}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
        >
          Generate AI Insights
        </button>
      )}

      {isPending ? (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 shadow-sm animate-pulse">
          <p className="font-semibold text-blue-600">🤖 Analyzing performance data...</p>
          <p className="text-xs text-blue-500 mt-1">This typically takes 15-20 seconds.</p>
        </div>
      ) : null}

      {error ? <p className="text-sm text-rose-600 font-medium">{error}</p> : null}
    </section>
  );
}