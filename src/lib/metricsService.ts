"use server";
import dbConnect from "@/lib/mongodb";
import Developer from "@/models/Developer";
import JiraIssue from "@/models/JiraIssue";
import PullRequest from "@/models/PullRequest";
import CIDeployment from "@/models/CIDeployment";
import BugReport from "@/models/BugReport";
import { GoogleGenAI, Schema, Type } from "@google/genai";

export type DeveloperOption = {
  developer_id: string;
  developer_name: string;
  team_name: string;
};

export type ICMetrics = {
  leadTimeForChanges: number | null;
  cycleTime: number | null;
  prThroughput: number;
  deploymentFrequency: number;
  bugRate: number | null;
  totalCompletedIssues: number;
};

export type PrSizeCategory = "Small" | "Medium" | "Large";

export type PrSizeReviewRow = {
  category: PrSizeCategory;
  avgReviewWaitHours: number | null;
};

export type IssueTypePointRow = {
  issueType: string;
  storyPoints: number;
};

export type BugCountRow = {
  label: string;
  count: number;
};

export type AdvancedMetrics = {
  prSizeVsReviewTime: PrSizeReviewRow[];
  reviewChurnRate: number | null;
  lastMileRatio: {
    avgCodingHours: number | null;
    avgShippingHours: number | null;
    ratio: number | null;
  };
  wipThrashing: number;
  issueTypeBreakdown: IssueTypePointRow[];
  bugRootCause: BugCountRow[];
  bugSeverityIndex: BugCountRow[];
  /** Percentage of terminal deployments (Success + Failed) that failed */
  ciFailureRate: number | null;
};

export type ICMetricsWithAdvanced = ICMetrics & {
  advancedMetrics: AdvancedMetrics;
};

export type TeamMetrics = DeveloperOption & ICMetricsWithAdvanced;

export type Insights = {
  story: string;
  nextSteps: string[];
};

type GenericRecord = Record<string, unknown>;

const INSIGHTS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    story: {
      type: Type.STRING,
      description: "2-3 sentence monthly evaluation for the IC.",
    },
    nextSteps: {
      type: Type.ARRAY,
      description: "2-3 specific recommendations based on the metrics.",
      items: {
        type: Type.STRING,
      },
    },
  },
  required: ["story", "nextSteps"],
};

const DEFAULT_INSIGHTS: Insights = {
  story:
    "Delivery and quality are in a healthy range. Keep current flow and watch trends over the next month.",
  nextSteps: [
    "Track this baseline for two more sprints before changing process.",
    "Keep review quality high while gradually increasing deployment cadence.",
    "Revisit these metrics monthly with team and manager to validate improvements.",
  ],
};

function toNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function average(values: Array<number | null>): number | null {
  const validValues = values.filter((value): value is number => value !== null);

  if (validValues.length === 0) {
    return null;
  }

  const total = validValues.reduce((sum, value) => sum + value, 0);
  return total / validValues.length;
}

function monthBounds(month: string): { start: Date; end: Date } {
  const [yStr, mStr] = month.split("-");
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1;
  const start = new Date(year, monthIndex, 1, 0, 0, 0, 0);
  const end = new Date(year, monthIndex + 1, 0, 23, 59, 59, 999);
  return { start, end };
}

/** Parse workbook / Mongo date fields (ISO strings, Date, Excel serials). */
function parseDate(value: unknown): Date | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    if (value > 20_000 && value < 100_000) {
      const utcDays = Math.floor(value - 25_569);
      const ms = utcDays * 86_400_000;
      const d = new Date(ms);
      return Number.isNaN(d.getTime()) ? null : d;
    }
    if (value > 1e11) {
      const d = new Date(value);
      return Number.isNaN(d.getTime()) ? null : d;
    }
  }

  if (typeof value === "string" && value.trim() !== "") {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  return null;
}

function normalizeStatus(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function prSizeBucket(lines: number | null): PrSizeCategory | null {
  if (lines === null) {
    return null;
  }
  if (lines < 200) {
    return "Small";
  }
  if (lines <= 500) {
    return "Medium";
  }
  return "Large";
}

function buildPrSizeReviewAverages(
  mergedPullRequests: GenericRecord[]
): PrSizeReviewRow[] {
  const buckets: Record<PrSizeCategory, number[]> = {
    Small: [],
    Medium: [],
    Large: [],
  };

  for (const pr of mergedPullRequests) {
    const lines = toNumber(pr.lines_changed);
    const wait = toNumber(pr.review_wait_hours);
    const cat = prSizeBucket(lines);
    if (cat !== null && wait !== null) {
      buckets[cat].push(wait);
    }
  }

  const order: PrSizeCategory[] = ["Small", "Medium", "Large"];
  return order.map((category) => ({
    category,
    avgReviewWaitHours:
      buckets[category].length === 0
        ? null
        : buckets[category].reduce((a, b) => a + b, 0) / buckets[category].length,
  }));
}

function countWipThrashingDays(
  month: string,
  pullRequests: GenericRecord[],
  issues: GenericRecord[]
): number {
  const { start, end } = monthBounds(month);
  let thrashingDays = 0;

  for (
    let cursor = new Date(start.getTime());
    cursor <= end;
    cursor.setDate(cursor.getDate() + 1)
  ) {
    const dayEnd = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate(), 23, 59, 59, 999);

    let activePrs = 0;
    for (const pr of pullRequests) {
      const opened = parseDate(pr.opened_at);
      const merged = parseDate(pr.merged_at);
      if (!opened || opened > dayEnd) {
        continue;
      }
      if (merged !== null && merged <= dayEnd) {
        continue;
      }
      activePrs += 1;
    }

    let activeIssues = 0;
    for (const issue of issues) {
      const inProgressAt = parseDate(issue.in_progress_at);
      const doneAt = parseDate(issue.done_at);
      if (!inProgressAt || inProgressAt > dayEnd) {
        continue;
      }
      if (doneAt !== null && doneAt <= dayEnd) {
        continue;
      }
      activeIssues += 1;
    }

    if (activePrs + activeIssues >= 3) {
      thrashingDays += 1;
    }
  }

  return thrashingDays;
}

function aggregateBugCounts(
  bugs: GenericRecord[],
  key: "root_cause_bucket" | "severity"
): BugCountRow[] {
  const map = new Map<string, number>();
  for (const bug of bugs) {
    const raw = bug[key];
    const label = raw === null || raw === undefined || String(raw).trim() === ""
      ? "Unknown"
      : String(raw).trim();
    map.set(label, (map.get(label) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

export async function getAllDevelopers(): Promise<DeveloperOption[]> {
  await dbConnect();

  const developers = (await Developer.find(
    {},
    {
      _id: 0,
      developer_id: 1,
      developer_name: 1,
      team_name: 1,
    }
  )
    .sort({ developer_name: 1 })
    .lean()) as GenericRecord[];

  return developers.map((dev) => ({
    developer_id: String(dev.developer_id ?? ""),
    developer_name: String(dev.developer_name ?? "Unknown"),
    team_name: String(dev.team_name ?? "Unknown"),
  }));
}

export async function getICMetrics(developerId: string, month: string): Promise<ICMetricsWithAdvanced> {
  await dbConnect();

  const [
    successfulDeployments,
    doneIssues,
    mergedPullRequests,
    escapedProdBugs,
    monthCiDeployments,
    developerPullRequests,
    developerIssues,
  ] = await Promise.all([
    CIDeployment.find({
      developer_id: developerId,
      month_deployed: month,
      status: "success",
    }).lean(),
    JiraIssue.find({
      developer_id: developerId,
      month_done: month,
      status: "Done",
    }).lean(),
    PullRequest.find({
      developer_id: developerId,
      month_merged: month,
      status: "merged",
    }).lean(),
    BugReport.find({
      developer_id: developerId,
      month_found: month,
      escaped_to_prod: "Yes",
    }).lean(),
    CIDeployment.find({
      developer_id: developerId,
      month_deployed: month,
    }).lean(),
    PullRequest.find({ developer_id: developerId }).lean(),
    JiraIssue.find({ developer_id: developerId }).lean(),
  ]);

  const doneRecords = doneIssues as GenericRecord[];
  const mergedRecords = mergedPullRequests as GenericRecord[];

  const leadTimeForChanges = average(
    successfulDeployments.map((item) => toNumber((item as GenericRecord).lead_time_days))
  );
  const cycleTime = average(doneRecords.map((item) => toNumber(item.cycle_time_days)));

  const prThroughput = mergedPullRequests.length;
  const deploymentFrequency = successfulDeployments.length;
  const totalCompletedIssues = doneIssues.length;

  const bugRate =
    totalCompletedIssues === 0
      ? null
      : (escapedProdBugs.length / totalCompletedIssues) * 100;

  const prSizeVsReviewTime = buildPrSizeReviewAverages(mergedRecords);

  const reviewChurnRate = average(
    mergedRecords.map((pr) => toNumber(pr.review_rounds))
  );

  const codingHourSamples: number[] = [];
  const shippingHourSamples: number[] = [];
  for (const issue of doneRecords) {
    const ip = parseDate(issue.in_progress_at);
    const cc = parseDate(issue.code_complete_at);
    const done = parseDate(issue.done_at);
    if (ip && cc && cc.getTime() >= ip.getTime()) {
      codingHourSamples.push((cc.getTime() - ip.getTime()) / (1000 * 60 * 60));
    }
    if (cc && done && done.getTime() >= cc.getTime()) {
      shippingHourSamples.push((done.getTime() - cc.getTime()) / (1000 * 60 * 60));
    }
  }

  const avgCodingHours =
    codingHourSamples.length === 0
      ? null
      : codingHourSamples.reduce((s, v) => s + v, 0) / codingHourSamples.length;
  const avgShippingHours =
    shippingHourSamples.length === 0
      ? null
      : shippingHourSamples.reduce((s, v) => s + v, 0) / shippingHourSamples.length;

  let ratio: number | null = null;
  if (
    avgCodingHours !== null &&
    avgShippingHours !== null &&
    avgShippingHours > 0
  ) {
    ratio = avgCodingHours / avgShippingHours;
  }

  const wipThrashing = countWipThrashingDays(
    month,
    developerPullRequests as GenericRecord[],
    developerIssues as GenericRecord[]
  );

  const issueTypeTotals = new Map<string, number>();
  for (const issue of doneRecords) {
    const typeLabel =
      issue.issue_type === null || issue.issue_type === undefined || String(issue.issue_type).trim() === ""
        ? "Unknown"
        : String(issue.issue_type).trim();
    const pts = toNumber(issue.story_points) ?? 0;
    issueTypeTotals.set(typeLabel, (issueTypeTotals.get(typeLabel) ?? 0) + pts);
  }
  const issueTypeBreakdown: IssueTypePointRow[] = [...issueTypeTotals.entries()]
    .map(([issueType, storyPoints]) => ({ issueType, storyPoints }))
    .sort((a, b) => b.storyPoints - a.storyPoints);

  const bugRecords = escapedProdBugs as GenericRecord[];
  const bugRootCause = aggregateBugCounts(bugRecords, "root_cause_bucket");
  const bugSeverityIndex = aggregateBugCounts(bugRecords, "severity");

  let ciFailureRate: number | null = null;
  const ciRecords = monthCiDeployments as GenericRecord[];
  let failed = 0;
  let succeeded = 0;
  for (const dep of ciRecords) {
    const s = normalizeStatus(dep.status);
    if (s === "failed") {
      failed += 1;
    } else if (s === "success") {
      succeeded += 1;
    }
  }
  const terminal = failed + succeeded;
  if (terminal > 0) {
    ciFailureRate = (failed / terminal) * 100;
  }

  const advancedMetrics: AdvancedMetrics = {
    prSizeVsReviewTime,
    reviewChurnRate,
    lastMileRatio: {
      avgCodingHours,
      avgShippingHours,
      ratio,
    },
    wipThrashing,
    issueTypeBreakdown,
    bugRootCause,
    bugSeverityIndex,
    ciFailureRate,
  };

  return {
    leadTimeForChanges,
    cycleTime,
    prThroughput,
    deploymentFrequency,
    bugRate,
    totalCompletedIssues,
    advancedMetrics,
  };
}

export async function getTeamMetrics(month: string): Promise<TeamMetrics[]> {
  const developers = await getAllDevelopers();
  const teamMetrics: TeamMetrics[] = [];

  for (const dev of developers) {
    const metrics = await getICMetrics(dev.developer_id, month);
    teamMetrics.push({
      ...dev,
      ...metrics,
    });
  }

  return teamMetrics;
}

export async function generateInsights(metrics: ICMetrics): Promise<Insights> {
  // Initialize AI client inside the function so Next.js can load .env.local first
  const ai = new GoogleGenAI({
    vertexai: true,
    project: process.env.GCP_PROJECT_ID as string,
    location: process.env.GCP_LOCATION as string,
  });

 const prompt = [
    "You are a senior engineering manager evaluating an individual contributor's monthly performance.",
    "Use the metrics JSON as the only source of truth.",
    "Return only valid JSON that matches the required schema.",
    "Requirements:",
    "- `story`: 2-3 sentences with specific evaluation grounded in the provided numbers.",
    "- `nextSteps`: 2-3 actionable, concrete recommendations tied directly to observed metrics.",
    "- Avoid generic advice and avoid markdown.",
    "Engineering Benchmarks to enforce:",
    "- `reviewChurnRate`: 1.0 to 1.5 is the ideal target (indicates healthy collaboration). 0 is a red flag (rubber stamping), and 3+ is a bottleneck.",
    "",
    "Metrics JSON:",
    JSON.stringify(metrics, null, 2),
  ].join("\n");

  try {
    const generationPromise = ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: INSIGHTS_SCHEMA,
      },
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error("Insights generation timed out")), 30000);
    });

    const response = await Promise.race([generationPromise, timeoutPromise]);
    const text = String(response.text ?? "");
    const parsed = JSON.parse(text) as Partial<Insights>;

    const validStory = typeof parsed.story === "string" ? parsed.story.trim() : "";
    const validNextSteps = Array.isArray(parsed.nextSteps)
      ? parsed.nextSteps.filter((step): step is string => typeof step === "string" && step.trim().length > 0)
      : [];

    if (!validStory || validNextSteps.length < 2) {
      return DEFAULT_INSIGHTS;
    }

    return {
      story: validStory,
      nextSteps: validNextSteps.slice(0, 3),
    };
  } catch (error) {
    console.error("\n=== GEMINI API ERROR ===");
    console.error(error);
    return DEFAULT_INSIGHTS;
  }
}