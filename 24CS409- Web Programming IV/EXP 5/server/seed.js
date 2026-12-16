require("dotenv").config();
const mongoose = require("mongoose"), bcrypt = require("bcryptjs");
const { User, Category, Complaint } = require("./models");
(async () => {
  await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/campus_complaints");
  await Promise.all([User.deleteMany(), Category.deleteMany(), Complaint.deleteMany()]);
  const h = (p) => bcrypt.hashSync(p, 10);
  const [s1, s2] = await User.create([
    { name: "Student", email: "student@campus.edu", password: h("student123"), role: "student" },
    { name: "Other Student", email: "student2@campus.edu", password: h("student123"), role: "student" },
    { name: "Admin", email: "admin@campus.edu", password: h("admin123"), role: "admin" },
  ]);
  const cats = { Hostel: "Hostel Office", Academics: "Academic Affairs", Canteen: "Facilities", Transport: "Transport Cell", Library: "Library", Harassment: "Student Welfare", Infrastructure: "Facilities" };
  await Category.create(Object.entries(cats).map(([name, department]) => ({ name, department })));
  const d = [["Water leakage in Block B corridor", "Hostel", "Pending", s1], ["Wi-Fi drops in the central library", "Library", "Progress", s1],
    ["Unfair internal marks deduction", "Academics", "Pending", s2], ["Late bus on route 4 every morning", "Transport", "Resolved", s1],
    ["Stale food served in the canteen", "Canteen", "Progress", s2], ["Broken lights near the sports ground", "Infrastructure", "Resolved", s1]];
  for (const [i, [title, category, status, o]] of d.entries())
    await Complaint.create({ cid: "CMP-" + (1001 + i), title, description: "Sample complaint.", category, department: cats[category], status, owner: o._id });
  console.log("Seeded. Admin: admin@campus.edu / admin123 | Student: student@campus.edu / student123");
  process.exit(0);
})();
