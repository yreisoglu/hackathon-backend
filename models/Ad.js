//create a mongodb model
const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const adSchema = new Schema({
  title: { type: String },
  tags: { type: [String] },
  post: { type: String },
  budget: { type: Number },
  currency: { type: String },
  platforms: { type: [String] },
  conversionRate: { type: Number },
  ctr: { type: Number },
  targetAudience: {
    gender: { type: [String] },
    age: { type: [Number] },
    income: { type: [Number] },
    interests: { type: [String] },
  },
  impressions: { type: Number },
  engagementRate: { type: Number },
  schedule: {
    year: { type: Number },
    months: { type: [Number] },
    days: { type: [Number] },
  },
});

module.exports = mongoose.model("Ad", adSchema);
