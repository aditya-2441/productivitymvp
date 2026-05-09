import mongoose, { Schema } from "mongoose";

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
  {
    timestamps: true,
    collection: "pull_requests",
  }
);

export default mongoose.models.PullRequest ||
  mongoose.model("PullRequest", PullRequestSchema);
