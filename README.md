# 🎓 EduSentinel — AI-Powered Academic Monitoring System

A production-quality SaaS platform for colleges to monitor students at risk using Machine Learning.

---

## 🗂 Folder Structure

```
edusentinel/
├── backend/
│   ├── main.py              # FastAPI app + all API routes
│   ├── init_db.py           # DB schema + seed data
│   ├── requirements.txt
│   ├── edusentinel.db       # SQLite database (auto-created)
│   └── ml/
│       ├── predictor.py     # Random Forest ML model
│       └── risk_model.pkl   # Trained model (auto-created)
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── package.json
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── context/
        │   └── AuthContext.jsx
        ├── utils/
        │   └── api.js
        ├── components/
        │   ├── Sidebar.jsx
        │   ├── RiskBadge.jsx
        │   └── StatCard.jsx
        └── pages/
            ├── LoginPage.jsx
            ├── ProfessorDashboard.jsx
            └── StudentDashboard.jsx
```

---

## 🚀 How to Run (VS Code)

### Prerequisites
- Python 3.9+
- Node.js 18+
- VS Code

---

### Step 1 — Backend Setup

Open a terminal in VS Code:

```bash
cd edusentinel/backend

# Install Python dependencies
pip install -r requirements.txt

# Train ML model + create database with sample data
python init_db.py

# Start FastAPI server
uvicorn main:app --reload --port 8000
```

Backend runs at: http://localhost:8000
API Docs: http://localhost:8000/docs

---

### Step 2 — Frontend Setup

Open a NEW terminal in VS Code:

```bash
cd edusentinel/frontend

# Install Node dependencies
npm install

# Start Vite dev server
npm run dev
```

Frontend runs at: http://localhost:5173

---

## 🔐 Login Credentials

| Role      | Email                  | Password    |
|-----------|------------------------|-------------|
| Professor | professor@edu.com      | prof123     |
| Student   | student1@edu.com       | student123  |

---

## 🧠 ML Model

- Algorithm: **Random Forest Classifier** (scikit-learn)
- Features: `attendance`, `assignment_score`, `exam_score`
- Output: `Safe` / `Medium Risk` / `High Risk`
- Auto-trains on first run if model file not found

---

## 📡 API Endpoints

| Method | Endpoint                        | Description              |
|--------|---------------------------------|--------------------------|
| POST   | /login                          | JWT authentication       |
| GET    | /classes                        | Get professor's classes  |
| GET    | /classes/{id}/students          | Students in a class      |
| GET    | /classes/{id}/stats             | Class statistics         |
| GET    | /classes/{id}/flagged           | At-risk students         |
| POST   | /upload_data                    | Upload + recalculate     |
| POST   | /predict_risk                   | ML risk prediction       |
| POST   | /send_notification              | Send student alert       |
| GET    | /notifications                  | Student notifications    |
| GET    | /student/performance            | Student's performance    |
| GET    | /student/attendance             | Attendance detail        |
| POST   | /student/engagement             | Log activity             |
| GET    | /student/engagement             | Get activity logs        |
| GET    | /student/career_insights        | AI career insights       |
| POST   | /interventions                  | Record professor action  |

---

## 🌟 Features

### Professor Dashboard
- 📊 Class overview with performance charts
- 🔍 Student monitoring table with risk indicators
- 🚨 Flagged students (High Risk / Medium Risk zones)
- 📤 Upload student data → AI recalculates risk
- 🤝 Intervention: send warnings, assign mentors, schedule meetings
- 🔔 Bulk notification to all at-risk students

### Student Dashboard
- 📈 Performance overview across all subjects
- 📅 Attendance tracker with 75% margin indicator
- ⚡ Personal engagement / productivity tracker
- 💼 AI-powered career insights
- 🔔 Notification center for professor alerts

---

## 🛠 Tech Stack

| Layer     | Technology               |
|-----------|--------------------------|
| Frontend  | React 18 + Vite          |
| Styling   | Tailwind CSS             |
| Charts    | Recharts                 |
| Backend   | FastAPI (Python)         |
| Database  | SQLite                   |
| ML Model  | scikit-learn Random Forest |
| Auth      | JWT (PyJWT)              |
