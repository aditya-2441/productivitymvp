import path from "node:path";
import process from "node:process";
import dotenv from "dotenv";
import mongoose from "mongoose";
import xlsx from "xlsx";

dotenv.config({ path: ".env.local" });

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error("MONGODB_URI is missing. Add it to .env.local");
}

const workbookPathCandidates = [
  path.resolve(process.cwd(), "intern_assignment_support_pack_dev_only_v3.xlsx"),
  path.resolve(process.cwd(), "..", "intern_assignment_support_pack_dev_only_v3.xlsx"),
];

const workbookPath = workbookPathCandidates.find((candidate) => {
  try {
    xlsx.readFile(candidate, { sheetRows: 1 });
    return true;
  } catch {
    return false;
  }
});

if (!workbookPath) {
  throw new Error("Could not find intern_assignment_support_pack_dev_only_v3.xlsx");
}

const { Schema } = mongoose;

const DeveloperSchema = new Schema(
  {
    developer_id: { type: String, required: true, index: true },
    developer_name: { type: Schema.Types.Mixed },
    manager_id: { type: String },
    manager_name: { type: Schema.Types.Mixed },
    team_name: { type: Schema.Types.Mixed },
    service_type: { type: Schema.Types.Mixed },
    level: { type: Schema.Types.Mixed },
  },
  { collection: "developers" }
);

const JiraIssueSchema = new Schema(
  {
    issue_id: { type: String, required: true, index: true },
    developer_id: { type: String, index: true },
    developer_name: { type: Schema.Types.Mixed },
    manager_id: { type: String },
    team_name: { type: Schema.Types.Mixed },
    service_type: { type: Schema.Types.Mixed },
    issue_type: { type: Schema.Types.Mixed },
    story_points: { type: Schema.Types.Mixed },
    created_at: { type: Schema.Types.Mixed },
    in_progress_at: { type: Schema.Types.Mixed },
    code_complete_at: { type: Schema.Types.Mixed },
    done_at: { type: Schema.Types.Mixed },
    status: { type: Schema.Types.Mixed },
    month_done: { type: Schema.Types.Mixed },
    cycle_time_days: { type: Schema.Types.Mixed },
  },
  { collection: "jira_issues" }
);

const PullRequestSchema = new Schema(
  {
    pr_id: { type: String, required: true, index: true },
    issue_id: { type: String, index: true },
    developer_id: { type: String, index: true },
    developer_name: { type: Schema.Types.Mixed },
    manager_id: { type: String },
    team_name: { type: Schema.Types.Mixed },
    opened_at: { type: Schema.Types.Mixed },
    first_review_at: { type: Schema.Types.Mixed },
    approved_at: { type: Schema.Types.Mixed },
    merged_at: { type: Schema.Types.Mixed },
    status: { type: Schema.Types.Mixed },
    month_merged: { type: Schema.Types.Mixed },
    review_wait_hours: { type: Schema.Types.Mixed },
    merge_time_hours: { type: Schema.Types.Mixed },
    lines_changed: { type: Schema.Types.Mixed },
    review_rounds: { type: Schema.Types.Mixed },
  },
  { collection: "pull_requests" }
);

const CIDeploymentSchema = new Schema(
  {
    deployment_id: { type: String, required: true, index: true },
    pr_id: { type: String, index: true },
    issue_id: { type: String, index: true },
    developer_id: { type: String, index: true },
    developer_name: { type: Schema.Types.Mixed },
    manager_id: { type: String },
    team_name: { type: Schema.Types.Mixed },
    environment: { type: Schema.Types.Mixed },
    started_at: { type: Schema.Types.Mixed },
    completed_at: { type: Schema.Types.Mixed },
    status: { type: Schema.Types.Mixed },
    month_deployed: { type: Schema.Types.Mixed },
    lead_time_days: { type: Schema.Types.Mixed },
    release_type: { type: Schema.Types.Mixed },
  },
  { collection: "ci_deployments" }
);

const BugReportSchema = new Schema(
  {
    bug_id: { type: String, required: true, index: true },
    linked_issue_id: { type: String, index: true },
    developer_id: { type: String, index: true },
    developer_name: { type: Schema.Types.Mixed },
    manager_id: { type: String },
    team_name: { type: Schema.Types.Mixed },
    found_at: { type: Schema.Types.Mixed },
    severity: { type: Schema.Types.Mixed },
    escaped_to_prod: { type: Schema.Types.Mixed },
    status: { type: Schema.Types.Mixed },
    month_found: { type: Schema.Types.Mixed },
    root_cause_bucket: { type: Schema.Types.Mixed },
  },
  { collection: "bug_reports" }
);

const Developer = mongoose.models.Developer || mongoose.model("Developer", DeveloperSchema);
const JiraIssue = mongoose.models.JiraIssue || mongoose.model("JiraIssue", JiraIssueSchema);
const PullRequest =
  mongoose.models.PullRequest || mongoose.model("PullRequest", PullRequestSchema);
const CIDeployment =
  mongoose.models.CIDeployment || mongoose.model("CIDeployment", CIDeploymentSchema);
const BugReport = mongoose.models.BugReport || mongoose.model("BugReport", BugReportSchema);

const sheetModelMap = {
  Dim_Developers: Developer,
  Fact_Jira_Issues: JiraIssue,
  Fact_Pull_Requests: PullRequest,
  Fact_CI_Deployments: CIDeployment,
  Fact_Bug_Reports: BugReport,
};

async function seed() {
  await mongoose.connect(MONGODB_URI);

  try {
    const workbook = xlsx.readFile(workbookPath);

    await Promise.all([
      Developer.deleteMany({}),
      JiraIssue.deleteMany({}),
      PullRequest.deleteMany({}),
      CIDeployment.deleteMany({}),
      BugReport.deleteMany({}),
    ]);

    for (const [sheetName, Model] of Object.entries(sheetModelMap)) {
      const worksheet = workbook.Sheets[sheetName];

      if (!worksheet) {
        throw new Error(`Sheet '${sheetName}' not found in workbook`);
      }

      const rows = xlsx.utils.sheet_to_json(worksheet, { defval: null });

      if (rows.length > 0) {
        await Model.insertMany(rows, { ordered: false });
      }
    }

    console.log("Database seeding completed successfully.");
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((error) => {
  console.error("Seeding failed:", error);
  process.exit(1);
});
