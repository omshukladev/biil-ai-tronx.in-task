import mongoose from "mongoose";

const billItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    category: { type: String, required: true },
    qty: { type: Number, required: true },
    unitPrice: { type: Number, required: true },
    total: { type: Number, required: true }
  },
  { _id: false }
);

const billSchema = new mongoose.Schema({
  billId: { type: String, required: true, unique: true },
  timestamp: { type: Date, required: true, index: true },
  items: [billItemSchema],
  total: { type: Number, required: true },
  paymentMethod: { type: String, required: true }
});

billSchema.index({ "items.name": 1 });
billSchema.index({ "items.category": 1 });

export default mongoose.model("Bill", billSchema);
