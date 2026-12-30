const mongoose = require("mongoose");

const User = mongoose.model(
  "User",
  new mongoose.Schema({
    name: String,
    email: { type: String, unique: true, lowercase: true },
    password: String,
    role: { type: String, enum: ["student", "admin"] },
  })
);

const Category = mongoose.model(
  "Category",
  new mongoose.Schema({
    name: { type: String, unique: true },
    department: String,
  })
);

const Complaint = mongoose.model(
  "Complaint",
  new mongoose.Schema(
    {
      cid: { type: String, unique: true },
      title: String,
      description: String,
      category: String,
      department: String,
      status: {
        type: String,
        enum: ["Pending", "Progress", "Resolved", "Rejected"],
        default: "Pending",
      },
      owner: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      rating: Number,
      comment: String,
    },
    { timestamps: true }
  )
);

module.exports = { User, Category, Complaint };
