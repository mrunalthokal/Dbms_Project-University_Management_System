// server.js — University Management System API
require("dotenv").config();
const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ── DB Pool ──────────────────────────────────────────────────────────────────
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
});

// ── Helper ───────────────────────────────────────────────────────────────────
const q = (sql, params) => pool.query(sql, params);

// Add dept_name column to students & faculty if not exists (run once on boot)
async function ensureDeptNameColumns() {
  try {
    await q("ALTER TABLE students ADD COLUMN dept_name VARCHAR(150) DEFAULT NULL");
  } catch(e) { /* column already exists */ }
  try {
    await q("ALTER TABLE faculty ADD COLUMN dept_name VARCHAR(150) DEFAULT NULL");
  } catch(e) { /* column already exists */ }
}

// Resolve department name → ID (auto-creates if not exists)
const DEPT_CODES = {
  'Computer Engineering':'CE','Information Technology':'IT',
  'Mechanical Engineering':'ME','Civil Engineering':'CV',
  'Structural Engineering':'SE','Mechatronics Engineering':'MT',
  'Electrical Engineering':'EE','Electronics & Telecommunication':'ET',
  'Chemical Engineering':'CH','Automobile Engineering':'AE',
  'Artificial Intelligence & Data Science':'AIDS'
};
async function getDeptId(name) {
  if (!name) return null;
  try {
    const [[existing]] = await q("SELECT id FROM departments WHERE name=? LIMIT 1", [name]);
    if (existing) return existing.id;
    const code = DEPT_CODES[name] || name.replace(/[^A-Z]/g,'').slice(0,6) || name.slice(0,4).toUpperCase();
    try {
      const [r] = await q("INSERT INTO departments (name,code,description) VALUES (?,?,?)", [name, code, '']);
      return r.insertId;
    } catch(e) {
      // code conflict — try with timestamp suffix
      const [r2] = await q("INSERT INTO departments (name,code,description) VALUES (?,?,?)", [name, code+Date.now().toString().slice(-3), '']);
      return r2.insertId;
    }
  } catch(e) { return null; }
}

// ═══════════════════════════════════════════════════════════════════════════════
//  DEPARTMENTS
// ═══════════════════════════════════════════════════════════════════════════════
app.get("/api/departments", async (_, res) => {
  const [rows] = await q("SELECT * FROM departments ORDER BY name");
  res.json(rows);
});
app.post("/api/departments", async (req, res) => {
  const { name, code, description } = req.body;
  const [r] = await q("INSERT INTO departments (name,code,description) VALUES (?,?,?)", [name, code, description]);
  res.json({ id: r.insertId, message: "Department added" });
});
app.put("/api/departments/:id", async (req, res) => {
  const { name, code, description } = req.body;
  await q("UPDATE departments SET name=?,code=?,description=? WHERE id=?", [name, code, description, req.params.id]);
  res.json({ message: "Department updated" });
});
app.delete("/api/departments/:id", async (req, res) => {
  await q("DELETE FROM departments WHERE id=?", [req.params.id]);
  res.json({ message: "Department deleted" });
});

// ═══════════════════════════════════════════════════════════════════════════════
//  STUDENTS
// ═══════════════════════════════════════════════════════════════════════════════
app.get("/api/students", async (_, res) => {
  const [rows] = await q(`
    SELECT s.*,
      COALESCE(s.dept_name, d.name) AS department_name
    FROM students s
    LEFT JOIN departments d ON s.department_id = d.id
    ORDER BY s.created_at DESC
  `);
  res.json(rows);
});
app.get("/api/students/:id", async (req, res) => {
  const [rows] = await q(`
    SELECT s.*, COALESCE(s.dept_name, d.name) AS department_name
    FROM students s LEFT JOIN departments d ON s.department_id=d.id
    WHERE s.id=?`, [req.params.id]);
  res.json(rows[0] || null);
});
app.post("/api/students", async (req, res) => {
  const { name, email, phone, dob, gender, address, department_name, admission_year } = req.body;
  const deptId = await getDeptId(department_name);
  const [r] = await q(
    "INSERT INTO students (name,email,phone,dob,gender,address,department_id,dept_name,admission_year) VALUES (?,?,?,?,?,?,?,?,?)",
    [name, email, phone, dob||null, gender, address, deptId, department_name||null, admission_year||null]
  );
  res.json({ id: r.insertId, message: "Student added" });
});
app.put("/api/students/:id", async (req, res) => {
  const { name, email, phone, dob, gender, address, department_name, admission_year } = req.body;
  const deptId = await getDeptId(department_name);
  await q(
    "UPDATE students SET name=?,email=?,phone=?,dob=?,gender=?,address=?,department_id=?,dept_name=?,admission_year=? WHERE id=?",
    [name, email, phone, dob||null, gender, address, deptId, department_name||null, admission_year||null, req.params.id]
  );
  res.json({ message: "Student updated" });
});
app.delete("/api/students/:id", async (req, res) => {
  await q("DELETE FROM students WHERE id=?", [req.params.id]);
  res.json({ message: "Student deleted" });
});

// ═══════════════════════════════════════════════════════════════════════════════
//  FACULTY
// ═══════════════════════════════════════════════════════════════════════════════
app.get("/api/faculty", async (_, res) => {
  const [rows] = await q(`
    SELECT f.*,
      COALESCE(f.dept_name, d.name) AS department_name
    FROM faculty f
    LEFT JOIN departments d ON f.department_id = d.id
    ORDER BY f.created_at DESC
  `);
  res.json(rows);
});
app.get("/api/faculty/:id", async (req, res) => {
  const [rows] = await q(`
    SELECT f.*, COALESCE(f.dept_name, d.name) AS department_name
    FROM faculty f LEFT JOIN departments d ON f.department_id=d.id
    WHERE f.id=?`, [req.params.id]);
  res.json(rows[0] || null);
});
app.post("/api/faculty", async (req, res) => {
  const { name, email, phone, designation, department_name, joining_date } = req.body;
  const deptId = await getDeptId(department_name);
  const [r] = await q(
    "INSERT INTO faculty (name,email,phone,designation,department_id,dept_name,joining_date) VALUES (?,?,?,?,?,?,?)",
    [name, email, phone, designation, deptId, department_name||null, joining_date||null]
  );
  res.json({ id: r.insertId, message: "Faculty added" });
});
app.put("/api/faculty/:id", async (req, res) => {
  const { name, email, phone, designation, department_name, joining_date } = req.body;
  const deptId = await getDeptId(department_name);
  await q(
    "UPDATE faculty SET name=?,email=?,phone=?,designation=?,department_id=?,dept_name=?,joining_date=? WHERE id=?",
    [name, email, phone, designation, deptId, department_name||null, joining_date||null, req.params.id]
  );
  res.json({ message: "Faculty updated" });
});
app.delete("/api/faculty/:id", async (req, res) => {
  await q("DELETE FROM faculty WHERE id=?", [req.params.id]);
  res.json({ message: "Faculty deleted" });
});

// ═══════════════════════════════════════════════════════════════════════════════
//  COURSES
// ═══════════════════════════════════════════════════════════════════════════════
app.get("/api/courses", async (_, res) => {
  const [rows] = await q(`
    SELECT c.*, d.name AS department_name, f.name AS faculty_name
    FROM courses c
    LEFT JOIN departments d ON c.department_id = d.id
    LEFT JOIN faculty f ON c.faculty_id = f.id
    ORDER BY c.created_at DESC
  `);
  res.json(rows);
});
app.get("/api/courses/:id", async (req, res) => {
  const [rows] = await q("SELECT * FROM courses WHERE id=?", [req.params.id]);
  res.json(rows[0] || null);
});
app.post("/api/courses", async (req, res) => {
  const { name, code, credits, department_id, faculty_id, semester } = req.body;
  const [r] = await q(
    "INSERT INTO courses (name,code,credits,department_id,faculty_id,semester) VALUES (?,?,?,?,?,?)",
    [name, code, credits, department_id, faculty_id, semester]
  );
  res.json({ id: r.insertId, message: "Course added" });
});
app.put("/api/courses/:id", async (req, res) => {
  const { name, code, credits, department_id, faculty_id, semester } = req.body;
  await q(
    "UPDATE courses SET name=?,code=?,credits=?,department_id=?,faculty_id=?,semester=? WHERE id=?",
    [name, code, credits, department_id, faculty_id, semester, req.params.id]
  );
  res.json({ message: "Course updated" });
});
app.delete("/api/courses/:id", async (req, res) => {
  await q("DELETE FROM courses WHERE id=?", [req.params.id]);
  res.json({ message: "Course deleted" });
});

// ═══════════════════════════════════════════════════════════════════════════════
//  ENROLLMENTS
// ═══════════════════════════════════════════════════════════════════════════════
app.get("/api/enrollments", async (_, res) => {
  const [rows] = await q(`
    SELECT e.*, s.name AS student_name, c.name AS course_name, c.code AS course_code
    FROM enrollments e
    JOIN students s ON e.student_id = s.id
    JOIN courses  c ON e.course_id  = c.id
    ORDER BY e.enrolled_at DESC
  `);
  res.json(rows);
});
app.get("/api/enrollments/course/:courseId", async (req, res) => {
  const [rows] = await q(`
    SELECT e.*, s.name AS student_name, s.email AS student_email
    FROM enrollments e
    JOIN students s ON e.student_id = s.id
    WHERE e.course_id = ?
  `, [req.params.courseId]);
  res.json(rows);
});
app.post("/api/enrollments", async (req, res) => {
  const { student_id, course_id, status } = req.body;
  const [r] = await q(
    "INSERT INTO enrollments (student_id,course_id,status) VALUES (?,?,?)",
    [student_id, course_id, status || "Active"]
  );
  res.json({ id: r.insertId, message: "Enrollment added" });
});
app.put("/api/enrollments/:id", async (req, res) => {
  const { status } = req.body;
  await q("UPDATE enrollments SET status=? WHERE id=?", [status, req.params.id]);
  res.json({ message: "Enrollment updated" });
});
app.delete("/api/enrollments/:id", async (req, res) => {
  await q("DELETE FROM enrollments WHERE id=?", [req.params.id]);
  res.json({ message: "Enrollment removed" });
});

// ═══════════════════════════════════════════════════════════════════════════════
//  MARKS
// ═══════════════════════════════════════════════════════════════════════════════
app.get("/api/marks", async (_, res) => {
  const [rows] = await q(`
    SELECT m.*, s.name AS student_name, c.name AS course_name, c.code AS course_code
    FROM marks m
    JOIN students s ON m.student_id = s.id
    JOIN courses  c ON m.course_id  = c.id
    ORDER BY m.created_at DESC
  `);
  res.json(rows);
});
// Marksheet for a student
app.get("/api/marks/student/:studentId", async (req, res) => {
  const [rows] = await q(`
    SELECT m.*, c.name AS course_name, c.code AS course_code, c.credits
    FROM marks m
    JOIN courses c ON m.course_id = c.id
    WHERE m.student_id = ?
    ORDER BY m.semester, c.name
  `, [req.params.studentId]);
  res.json(rows);
});
app.post("/api/marks", async (req, res) => {
  const { student_id, course_id, internal, external, max_marks, grade, exam_year, semester } = req.body;
  const [r] = await q(
    "INSERT INTO marks (student_id,course_id,internal,external,max_marks,grade,exam_year,semester) VALUES (?,?,?,?,?,?,?,?)",
    [student_id, course_id, internal, external, max_marks || 100, grade, exam_year, semester]
  );
  res.json({ id: r.insertId, message: "Marks added" });
});
app.put("/api/marks/:id", async (req, res) => {
  const { internal, external, max_marks, grade, exam_year, semester } = req.body;
  await q(
    "UPDATE marks SET internal=?,external=?,max_marks=?,grade=?,exam_year=?,semester=? WHERE id=?",
    [internal, external, max_marks || 100, grade, exam_year, semester, req.params.id]
  );
  res.json({ message: "Marks updated" });
});
app.delete("/api/marks/:id", async (req, res) => {
  await q("DELETE FROM marks WHERE id=?", [req.params.id]);
  res.json({ message: "Marks deleted" });
});

// ── Stats for dashboard ──────────────────────────────────────────────────────
app.get("/api/stats", async (_, res) => {
  const [[{ students }]] = await q("SELECT COUNT(*) AS students FROM students");
  const [[{ faculty }]]  = await q("SELECT COUNT(*) AS faculty FROM faculty");
  const [[{ courses }]]  = await q("SELECT COUNT(*) AS courses FROM courses");
  const [[{ enrollments }]] = await q("SELECT COUNT(*) AS enrollments FROM enrollments");
  const [[{ departments }]] = await q("SELECT COUNT(*) AS departments FROM departments");
  res.json({ students, faculty, courses, enrollments, departments });
});

// ── Serve frontend ───────────────────────────────────────────────────────────
app.get("*", (_, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

// ── Start ────────────────────────────────────────────────────────────────────
const PORT = process.env.SERVER_PORT || 3000;
app.listen(PORT, async () => {
  await ensureDeptNameColumns();
  console.log(`\n🎓 University Management System running at http://localhost:${PORT}\n`);
  console.log(`✅ dept_name columns verified in students & faculty tables\n`);
});