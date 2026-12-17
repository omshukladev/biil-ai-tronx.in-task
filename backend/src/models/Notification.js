import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
  targetDate: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  body: { type: String, required: true },
  facts: { type: mongoose.Schema.Types.Mixed, default: {} },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("Notification", notificationSchema);
