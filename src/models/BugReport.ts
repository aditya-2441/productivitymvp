import mongoose, { Schema } from "mongoose";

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
  {
    timestamps: true,
    collection: "bug_reports",
  }
);

export default mongoose.models.BugReport ||
  mongoose.model("BugReport", BugReportSchema);
