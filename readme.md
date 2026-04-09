# 🎓 University Management System

A full-stack web application for managing a university — built with **Node.js + Express + MySQL**.

---

## 📁 Project Structure

```
university-mgmt/
├── .env              ← Database credentials (do not share)
├── package.json
├── db.js             ← Auto-creates the 'university' DB + all tables
├── server.js         ← Express API (all CRUD routes)
└── public/
    └── index.html    ← Admin Dashboard UI
```

---

## ⚙️ Setup Instructions

### Step 1 — Install dependencies
```bash
cd university-mgmt
npm install
```

### Step 2 — Setup the database (run once)
This will:
- Create the `university` database
- Create all 6 tables automatically

```bash
node db.js
```

### Step 3 — Start the server
```bash
npm start
```

### Step 4 — Open in browser
```
http://localhost:3000
```

---

## 🗄️ Database Schema

| Table         | Description                         |
|---------------|-------------------------------------|
| `departments` | University departments              |
| `students`    | Student records                     |
| `faculty`     | Faculty/teacher records             |
| `courses`     | Course catalog with faculty assign  |
| `enrollments` | Student ↔ Course relationships      |
| `marks`       | Marks with auto-calculated total/%  |

---

## 🔌 API Endpoints

| Method | Endpoint                       | Description              |
|--------|-------------------------------|--------------------------|
| GET    | /api/stats                    | Dashboard counts         |
| GET/POST | /api/departments            | List / Add department    |
| PUT/DELETE | /api/departments/:id      | Update / Delete          |
| GET/POST | /api/students               | List / Add student       |
| PUT/DELETE | /api/students/:id         | Update / Delete          |
| GET/POST | /api/faculty                | List / Add faculty       |
| PUT/DELETE | /api/faculty/:id          | Update / Delete          |
| GET/POST | /api/courses                | List / Add course        |
| PUT/DELETE | /api/courses/:id          | Update / Delete          |
| GET/POST | /api/enrollments            | List / Enroll student    |
| PUT/DELETE | /api/enrollments/:id      | Update / Remove          |
| GET/POST | /api/marks                  | List / Add marks         |
| GET    | /api/marks/student/:id        | Marksheet for a student  |
| PUT/DELETE | /api/marks/:id            | Update / Delete marks    |

---

## 🛠️ Tech Stack
- **Backend**: Node.js, Express.js
- **Database**: MySQL 8+ (mysql2 driver)
- **Frontend**: Vanilla HTML/CSS/JS (no framework)
- **Config**: dotenv (.env file)