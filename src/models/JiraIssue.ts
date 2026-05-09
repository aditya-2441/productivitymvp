import mongoose, { Schema } from "mongoose";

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
  {
    timestamps: true,
    collection: "jira_issues",
  }
);

export default mongoose.models.JiraIssue ||
  mongoose.model("JiraIssue", JiraIssueSchema);
