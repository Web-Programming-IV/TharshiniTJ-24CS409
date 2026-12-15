const m = require("mongoose");
const User = m.model("User", new m.Schema({ name: String, email: { type: String, unique: true, lowercase: true }, password: String, role: { type: String, enum: ["student", "admin"] } }));
const Category = m.model("Category", new m.Schema({ name: { type: String, unique: true }, department: String }));
const Complaint = m.model("Complaint", new m.Schema({
  cid: { type: String, unique: true }, title: String, description: String, category: String, department: String,
  status: { type: String, enum: ["Pending", "Progress", "Resolved", "Rejected"], default: "Pending" },
  owner: { type: m.Schema.Types.ObjectId, ref: "User" }, rating: Number, comment: String,
}, { timestamps: true }));
module.exports = { User, Category, Complaint };
