from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import sqlite3, jwt, bcrypt
from datetime import datetime, timedelta
from pydantic import BaseModel
from typing import Optional, List

app = FastAPI(title="EduSentinel API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)
SECRET_KEY = "edusentinel_secret_2024"
ALGORITHM = "HS256"
security = HTTPBearer()
DB_PATH = "edusentinel.db"

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def create_token(user_id, role, name):
    payload = {"user_id": user_id, "role": role, "name": name,
               "exp": datetime.utcnow() + timedelta(hours=24)}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        return jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
    except:
        raise HTTPException(status_code=401, detail="Invalid token")

class LoginRequest(BaseModel):
    email: str
    password: str

@app.post("/login")
def login(req: LoginRequest):
    db = get_db()
    user = db.execute("SELECT * FROM users WHERE email=?", (req.email,)).fetchone()
    if not user or not bcrypt.checkpw(req.password.encode(), user["password_hash"].encode()):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_token(user["id"], user["role"], user["name"])
    return {"token": token, "role": user["role"], "name": user["name"], "user_id": user["id"]}

@app.get("/classes")
def get_classes(user=Depends(verify_token)):
    db = get_db()
    if user["role"] == "professor":
        rows = db.execute("""SELECT c.*, COUNT(e.student_id) as student_count
            FROM classes c LEFT JOIN enrollments e ON c.id=e.class_id
            WHERE c.professor_id=? GROUP BY c.id""", (user["user_id"],)).fetchall()
    else:
        rows = db.execute("""SELECT c.*, COUNT(e2.student_id) as student_count
            FROM classes c JOIN enrollments e ON c.id=e.class_id
            LEFT JOIN enrollments e2 ON c.id=e2.class_id
            WHERE e.student_id=? GROUP BY c.id""", (user["user_id"],)).fetchall()
    return [dict(r) for r in rows]

@app.get("/classes/{class_id}/students")
def get_students(class_id: int, user=Depends(verify_token)):
    db = get_db()
    rows = db.execute("""SELECT u.id,u.name,u.email,
        sp.attendance,sp.assignment_score,sp.exam_score,sp.risk_level,sp.risk_reason
        FROM users u JOIN enrollments e ON u.id=e.student_id
        LEFT JOIN student_performance sp ON u.id=sp.student_id AND sp.class_id=e.class_id
        WHERE e.class_id=?""", (class_id,)).fetchall()
    return [dict(r) for r in rows]

@app.get("/classes/{class_id}/stats")
def get_class_stats(class_id: int, user=Depends(verify_token)):
    db = get_db()
    s = db.execute("""SELECT COUNT(*) as total_students,
        ROUND(AVG(attendance),1) as avg_attendance,
        ROUND(AVG(assignment_score),1) as avg_assignment,
        ROUND(AVG(exam_score),1) as avg_exam,
        SUM(CASE WHEN risk_level='Safe' THEN 1 ELSE 0 END) as safe_count,
        SUM(CASE WHEN risk_level='Medium Risk' THEN 1 ELSE 0 END) as medium_count,
        SUM(CASE WHEN risk_level='High Risk' THEN 1 ELSE 0 END) as high_count
        FROM student_performance WHERE class_id=?""", (class_id,)).fetchone()
    return dict(s)

@app.get("/classes/{class_id}/flagged")
def get_flagged(class_id: int, user=Depends(verify_token)):
    db = get_db()
    rows = db.execute("""SELECT u.id,u.name,u.email,
        sp.attendance,sp.assignment_score,sp.exam_score,sp.risk_level,sp.risk_reason
        FROM users u JOIN enrollments e ON u.id=e.student_id
        JOIN student_performance sp ON u.id=sp.student_id AND sp.class_id=e.class_id
        WHERE e.class_id=? AND sp.risk_level!='Safe'
        ORDER BY CASE sp.risk_level WHEN 'High Risk' THEN 1 WHEN 'Medium Risk' THEN 2 ELSE 3 END""",
        (class_id,)).fetchall()
    return [dict(r) for r in rows]

class StudentData(BaseModel):
    student_id: int
    class_id: int
    attendance: float
    assignment_score: float
    exam_score: float

@app.post("/upload_data")
def upload_data(data: List[StudentData], user=Depends(verify_token)):
    from ml.predictor import predict_risk
    db = get_db()
    for s in data:
        risk_level, risk_reason = predict_risk(s.attendance, s.assignment_score, s.exam_score)
        db.execute("""INSERT INTO student_performance
            (student_id,class_id,attendance,assignment_score,exam_score,risk_level,risk_reason)
            VALUES (?,?,?,?,?,?,?)
            ON CONFLICT(student_id,class_id) DO UPDATE SET
            attendance=excluded.attendance, assignment_score=excluded.assignment_score,
            exam_score=excluded.exam_score, risk_level=excluded.risk_level, risk_reason=excluded.risk_reason""",
            (s.student_id,s.class_id,s.attendance,s.assignment_score,s.exam_score,risk_level,risk_reason))
    db.commit()
    return {"message": f"Updated {len(data)} records"}

class PredictRequest(BaseModel):
    attendance: float
    assignment_score: float
    exam_score: float

@app.post("/predict_risk")
def predict_risk_endpoint(req: PredictRequest, user=Depends(verify_token)):
    from ml.predictor import predict_risk
    risk_level, risk_reason = predict_risk(req.attendance, req.assignment_score, req.exam_score)
    return {"risk_level": risk_level, "risk_reason": risk_reason}

class NotificationRequest(BaseModel):
    student_id: int
    message: str
    type: str = "warning"

@app.post("/send_notification")
def send_notification(req: NotificationRequest, user=Depends(verify_token)):
    db = get_db()
    db.execute("INSERT INTO notifications (student_id,from_name,message,type,created_at) VALUES (?,?,?,?,?)",
               (req.student_id, user["name"], req.message, req.type, datetime.utcnow().isoformat()))
    db.commit()
    return {"message": "Sent"}

@app.get("/notifications")
def get_notifications(user=Depends(verify_token)):
    db = get_db()
    rows = db.execute("SELECT * FROM notifications WHERE student_id=? ORDER BY created_at DESC LIMIT 20",
                      (user["user_id"],)).fetchall()
    return [dict(r) for r in rows]

@app.get("/student/performance")
def get_student_performance(user=Depends(verify_token)):
    db = get_db()
    rows = db.execute("""SELECT sp.*,c.name as class_name,c.subject
        FROM student_performance sp JOIN classes c ON sp.class_id=c.id
        WHERE sp.student_id=?""", (user["user_id"],)).fetchall()
    return [dict(r) for r in rows]

@app.get("/student/attendance")
def get_student_attendance(user=Depends(verify_token)):
    db = get_db()
    rows = db.execute("""SELECT sa.*,c.name as class_name
        FROM student_attendance sa JOIN classes c ON sa.class_id=c.id
        WHERE sa.student_id=?""", (user["user_id"],)).fetchall()
    return [dict(r) for r in rows]

class EngagementLog(BaseModel):
    activity: str
    category: str = "Technical"
    hours: float
    tasks_completed: int
    difficulty: str = "Medium"
    notes: str = ""
    date: Optional[str] = None

@app.post("/student/engagement")
def log_engagement(log: EngagementLog, user=Depends(verify_token)):
    db = get_db()
    date = log.date or datetime.utcnow().strftime("%Y-%m-%d")
    db.execute("INSERT INTO engagement_logs (student_id,activity,category,hours,tasks_completed,difficulty,notes,date) VALUES (?,?,?,?,?,?,?,?)",
               (user["user_id"],log.activity,log.category,log.hours,log.tasks_completed,log.difficulty,log.notes,date))
    db.commit()
    return {"message": "Logged"}

@app.get("/student/engagement")
def get_engagement(user=Depends(verify_token)):
    db = get_db()
    rows = db.execute("SELECT * FROM engagement_logs WHERE student_id=? ORDER BY date DESC LIMIT 60",
                      (user["user_id"],)).fetchall()
    return [dict(r) for r in rows]

@app.delete("/student/engagement/{log_id}")
def delete_engagement(log_id: int, user=Depends(verify_token)):
    db = get_db()
    db.execute("DELETE FROM engagement_logs WHERE id=? AND student_id=?", (log_id, user["user_id"]))
    db.commit()
    return {"message": "Deleted"}

@app.get("/student/career_insights")
def get_career_insights(user=Depends(verify_token)):
    db = get_db()
    perfs = db.execute("""SELECT sp.*,c.name as class_name FROM student_performance sp
        JOIN classes c ON sp.class_id=c.id WHERE sp.student_id=?""", (user["user_id"],)).fetchall()
    logs = db.execute("SELECT * FROM engagement_logs WHERE student_id=?", (user["user_id"],)).fetchall()

    academic_insights = []
    subject_tips = []
    if perfs:
        for p in perfs:
            tips = []
            if p["attendance"] < 75:
                tips.append(f"Attendance in {p['class_name']} is {p['attendance']}% — below 75% threshold. Attend more classes urgently.")
            if p["exam_score"] < 50:
                tips.append(f"Exam score in {p['class_name']} is {p['exam_score']}% — focus on core concepts and past papers.")
            if p["assignment_score"] < 55:
                tips.append(f"Assignment score in {p['class_name']} is {p['assignment_score']}% — submit pending work immediately.")
            if p["exam_score"] >= 80 and p["attendance"] >= 85:
                tips.append(f"Excellent performance in {p['class_name']}! Keep it up.")
            subject_tips.extend(tips)

        avg_att = sum(p["attendance"] for p in perfs) / len(perfs)
        avg_exam = sum(p["exam_score"] for p in perfs) / len(perfs)
        if avg_att >= 85 and avg_exam >= 75:
            academic_insights.append("Overall academic performance is strong. You are on track for excellent grades.")
        elif avg_att < 75:
            academic_insights.append("Overall attendance is critically low. This may lead to academic penalties.")
        if avg_exam < 50:
            academic_insights.append("Average exam score is below passing threshold. Seek help from professors immediately.")

    career_insights = []
    if logs:
        cats = [l["category"] for l in logs]
        activities = [l["activity"].lower() for l in logs]
        total_hrs = sum(l["hours"] for l in logs)
        dsa_hrs = sum(l["hours"] for l in logs if l["category"] == "DSA")
        ml_hrs = sum(l["hours"] for l in logs if l["category"] == "AI/ML")
        web_hrs = sum(l["hours"] for l in logs if l["category"] == "Web Dev")

        if dsa_hrs > 5:
            career_insights.append(f"You've logged {dsa_hrs:.1f} hrs in DSA/Competitive Programming. You're well-suited for SDE roles at top tech companies like Google, Amazon, Microsoft.")
        if ml_hrs > 3:
            career_insights.append(f"Strong AI/ML engagement ({ml_hrs:.1f} hrs). Consider internships in Data Science, ML Engineering, or AI Research.")
        if web_hrs > 3:
            career_insights.append(f"Solid Web Development activity ({web_hrs:.1f} hrs). Explore Full-Stack or Frontend Engineer roles. Build portfolio projects.")
        if total_hrs > 20:
            career_insights.append(f"Impressive total of {total_hrs:.1f} learning hours logged. This dedication sets you apart in placements.")
        if not career_insights:
            career_insights.append("Log more learning activities to unlock personalized career recommendations.")
    else:
        career_insights.append("No engagement data yet. Start logging your learning activities to get career insights.")

    return {
        "academic": academic_insights,
        "subject_tips": subject_tips,
        "career": career_insights
    }

@app.get("/interventions/{student_id}")
def get_interventions(student_id: int, user=Depends(verify_token)):
    db = get_db()
    rows = db.execute("SELECT * FROM interventions WHERE student_id=? ORDER BY created_at DESC",
                      (student_id,)).fetchall()
    return [dict(r) for r in rows]

class InterventionRequest(BaseModel):
    student_id: int
    action_type: str
    notes: str

@app.post("/interventions")
def add_intervention(req: InterventionRequest, user=Depends(verify_token)):
    db = get_db()
    db.execute("INSERT INTO interventions (student_id,professor_name,action_type,notes,created_at) VALUES (?,?,?,?,?)",
               (req.student_id, user["name"], req.action_type, req.notes, datetime.utcnow().isoformat()))
    db.commit()
    return {"message": "Recorded"}

@app.get("/professor/all_students")
def get_all_students(user=Depends(verify_token)):
    db = get_db()
    rows = db.execute("""SELECT DISTINCT u.id,u.name,u.email,
        AVG(sp.attendance) as avg_attendance, AVG(sp.exam_score) as avg_exam,
        AVG(sp.assignment_score) as avg_assignment,
        MAX(CASE sp.risk_level WHEN 'High Risk' THEN 3 WHEN 'Medium Risk' THEN 2 ELSE 1 END) as risk_score
        FROM users u JOIN enrollments e ON u.id=e.student_id
        JOIN classes c ON e.class_id=c.id
        LEFT JOIN student_performance sp ON u.id=sp.student_id AND sp.class_id=c.id
        WHERE c.professor_id=? GROUP BY u.id""", (user["user_id"],)).fetchall()
    result = []
    for r in rows:
        d = dict(r)
        d["risk_level"] = "High Risk" if d["risk_score"]==3 else "Medium Risk" if d["risk_score"]==2 else "Safe"
        result.append(d)
    return result
