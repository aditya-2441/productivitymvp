import mongoose, { Schema } from "mongoose";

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
  {
    timestamps: true,
    collection: "ci_deployments",
  }
);

export default mongoose.models.CIDeployment ||
  mongoose.model("CIDeployment", CIDeploymentSchema);
