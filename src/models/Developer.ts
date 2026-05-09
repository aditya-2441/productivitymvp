import mongoose, { Schema } from "mongoose";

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
  {
    timestamps: true,
    collection: "developers",
  }
);

export default mongoose.models.Developer ||
  mongoose.model("Developer", DeveloperSchema);
