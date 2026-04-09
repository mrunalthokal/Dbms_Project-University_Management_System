// db.js — Auto-creates the 'university' database and all tables
require("dotenv").config();
const mysql = require("mysql2/promise");

async function setupDatabase() {
  // First connect WITHOUT a database to create it if needed
  const rootConn = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
  });

  console.log("✅ Connected to MySQL server");

  await rootConn.query(
    `CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  console.log(`✅ Database '${process.env.DB_NAME}' ready`);
  await rootConn.end();

  // Now connect to the university database
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
  });

  // ── 1. Departments ──────────────────────────────────────────────────────────
  await conn.query(`
    CREATE TABLE IF NOT EXISTS departments (
      id          INT AUTO_INCREMENT PRIMARY KEY,
      name        VARCHAR(100) NOT NULL UNIQUE,
      code        VARCHAR(20)  NOT NULL UNIQUE,
      description TEXT,
      created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log("✅ Table: departments");

  // ── 2. Faculty ───────────────────────────────────────────────────────────────
  await conn.query(`
    CREATE TABLE IF NOT EXISTS faculty (
      id            INT AUTO_INCREMENT PRIMARY KEY,
      name          VARCHAR(100) NOT NULL,
      email         VARCHAR(150) NOT NULL UNIQUE,
      phone         VARCHAR(20),
      designation   VARCHAR(100),
      department_id INT,
      joining_date  DATE,
      created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
    )
  `);
  console.log("✅ Table: faculty");

  // ── 3. Students ──────────────────────────────────────────────────────────────
  await conn.query(`
    CREATE TABLE IF NOT EXISTS students (
      id            INT AUTO_INCREMENT PRIMARY KEY,
      name          VARCHAR(100) NOT NULL,
      email         VARCHAR(150) NOT NULL UNIQUE,
      phone         VARCHAR(20),
      dob           DATE,
      gender        ENUM('Male','Female','Other'),
      address       TEXT,
      department_id INT,
      admission_year YEAR,
      created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
    )
  `);
  console.log("✅ Table: students");

  // ── 4. Courses ───────────────────────────────────────────────────────────────
  await conn.query(`
    CREATE TABLE IF NOT EXISTS courses (
      id            INT AUTO_INCREMENT PRIMARY KEY,
      name          VARCHAR(150) NOT NULL,
      code          VARCHAR(30)  NOT NULL UNIQUE,
      credits       INT DEFAULT 3,
      department_id INT,
      faculty_id    INT,
      semester      INT,
      created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
      FOREIGN KEY (faculty_id)    REFERENCES faculty(id)    ON DELETE SET NULL
    )
  `);
  console.log("✅ Table: courses");

  // ── 5. Enrollments ───────────────────────────────────────────────────────────
  await conn.query(`
    CREATE TABLE IF NOT EXISTS enrollments (
      id          INT AUTO_INCREMENT PRIMARY KEY,
      student_id  INT NOT NULL,
      course_id   INT NOT NULL,
      enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      status      ENUM('Active','Dropped','Completed') DEFAULT 'Active',
      UNIQUE KEY uq_enroll (student_id, course_id),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id)  REFERENCES courses(id)  ON DELETE CASCADE
    )
  `);
  console.log("✅ Table: enrollments");

  // ── 6. Marks ─────────────────────────────────────────────────────────────────
  await conn.query(`
    CREATE TABLE IF NOT EXISTS marks (
      id            INT AUTO_INCREMENT PRIMARY KEY,
      student_id    INT NOT NULL,
      course_id     INT NOT NULL,
      internal      DECIMAL(5,2) DEFAULT 0,
      external      DECIMAL(5,2) DEFAULT 0,
      total         DECIMAL(5,2) GENERATED ALWAYS AS (internal + external) STORED,
      max_marks     DECIMAL(5,2) DEFAULT 100,
      percentage    DECIMAL(5,2) GENERATED ALWAYS AS ((internal + external) / max_marks * 100) STORED,
      grade         VARCHAR(5),
      exam_year     YEAR,
      semester      INT,
      created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_marks (student_id, course_id, exam_year, semester),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id)  REFERENCES courses(id)  ON DELETE CASCADE
    )
  `);
  console.log("✅ Table: marks");

  console.log("\n🎓 University database schema created successfully!\n");
  await conn.end();
}

setupDatabase().catch((err) => {
  console.error("❌ Database setup failed:", err.message);
  process.exit(1);
});

module.exports = setupDatabase;