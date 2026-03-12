import sqlite3
import bcrypt
import random
import datetime

DB_PATH = "edusentinel.db"

def init_db():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()

    c.executescript("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL CHECK(role IN ('professor','student'))
        );
        CREATE TABLE IF NOT EXISTS classes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            subject TEXT NOT NULL,
            professor_id INTEGER,
            semester TEXT DEFAULT 'Spring 2024',
            FOREIGN KEY(professor_id) REFERENCES users(id)
        );
        CREATE TABLE IF NOT EXISTS enrollments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER,
            class_id INTEGER,
            UNIQUE(student_id, class_id),
            FOREIGN KEY(student_id) REFERENCES users(id),
            FOREIGN KEY(class_id) REFERENCES classes(id)
        );
        CREATE TABLE IF NOT EXISTS student_performance (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER,
            class_id INTEGER,
            attendance REAL DEFAULT 0,
            assignment_score REAL DEFAULT 0,
            exam_score REAL DEFAULT 0,
            risk_level TEXT DEFAULT 'Safe',
            risk_reason TEXT DEFAULT '',
            UNIQUE(student_id, class_id),
            FOREIGN KEY(student_id) REFERENCES users(id),
            FOREIGN KEY(class_id) REFERENCES classes(id)
        );
        CREATE TABLE IF NOT EXISTS student_attendance (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER,
            class_id INTEGER,
            present_classes INTEGER DEFAULT 0,
            total_classes INTEGER DEFAULT 0,
            FOREIGN KEY(student_id) REFERENCES users(id),
            FOREIGN KEY(class_id) REFERENCES classes(id)
        );
        CREATE TABLE IF NOT EXISTS notifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER,
            from_name TEXT,
            message TEXT,
            type TEXT DEFAULT 'warning',
            is_read INTEGER DEFAULT 0,
            created_at TEXT,
            FOREIGN KEY(student_id) REFERENCES users(id)
        );
        CREATE TABLE IF NOT EXISTS engagement_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER,
            activity TEXT,
            category TEXT DEFAULT 'Technical',
            hours REAL,
            tasks_completed INTEGER,
            difficulty TEXT DEFAULT 'Medium',
            notes TEXT DEFAULT '',
            date TEXT,
            FOREIGN KEY(student_id) REFERENCES users(id)
        );
        CREATE TABLE IF NOT EXISTS interventions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER,
            professor_name TEXT,
            action_type TEXT,
            notes TEXT,
            created_at TEXT,
            FOREIGN KEY(student_id) REFERENCES users(id)
        );
    """)

    def hash_pw(pw):
        return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()

    # Professors
    professors = [
        ("Dr. Sarah Mitchell", "professor@edu.com", hash_pw("prof123"), "professor"),
        ("Dr. Raj Patel", "raj@edu.com", hash_pw("prof123"), "professor"),
        ("Dr. Anita Sharma", "anita@edu.com", hash_pw("prof123"), "professor"),
    ]
    for p in professors:
        try: c.execute("INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?)", p)
        except: pass

    # 25 Students
    student_names = [
        "Arjun Sharma","Priya Patel","Rahul Kumar","Sneha Gupta","Amit Singh",
        "Divya Nair","Karan Mehta","Pooja Verma","Rohit Joshi","Anjali Das",
        "Vikram Reddy","Meera Iyer","Suresh Babu","Kavitha Rajan","Nikhil Kapoor",
        "Riya Desai","Siddharth Roy","Neha Tiwari","Aakash Yadav","Shreya Mishra",
        "Manish Gupta","Tanvi Shah","Deepak Nair","Pallavi Joshi","Harish Kumar"
    ]
    for i, name in enumerate(student_names):
        try: c.execute("INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?)",
                      (name, f"student{i+1}@edu.com", hash_pw("student123"), "student"))
        except: pass

    conn.commit()

    prof1 = c.execute("SELECT id FROM users WHERE email='professor@edu.com'").fetchone()[0]
    prof2 = c.execute("SELECT id FROM users WHERE email='raj@edu.com'").fetchone()[0]
    prof3 = c.execute("SELECT id FROM users WHERE email='anita@edu.com'").fetchone()[0]
    students = [r[0] for r in c.execute("SELECT id FROM users WHERE role='student'").fetchall()]

    # 8 Classes across professors
    classes_data = [
        ("Physics","PHY301", prof1,"Spring 2024"),
        ("Mathematics","MATH302", prof1,"Spring 2024"),
        ("Advanced English","ENG201", prof1,"Spring 2024"),
        ("Principles of Economics","POE401", prof2,"Spring 2024"),
        ("CS50 - Intro to CS","CS50", prof2,"Spring 2024"),
        ("Data Structures","CS301", prof2,"Spring 2024"),
        ("Machine Learning","CS401", prof3,"Spring 2024"),
        ("Web Technologies","CS303", prof3,"Spring 2024"),
    ]
    for cls in classes_data:
        try: c.execute("INSERT INTO classes (name,subject,professor_id,semester) VALUES (?,?,?,?)", cls)
        except: pass

    conn.commit()
    class_ids = [r[0] for r in c.execute("SELECT id FROM classes").fetchall()]

    # Enroll 18-22 students per class
    for cls_id in class_ids:
        enrolled = random.sample(students, random.randint(18, min(22, len(students))))
        for sid in enrolled:
            try: c.execute("INSERT INTO enrollments (student_id,class_id) VALUES (?,?)", (sid, cls_id))
            except: pass

    conn.commit()

    from ml.predictor import predict_risk
    for cls_id in class_ids:
        enrolled = [r[0] for r in c.execute("SELECT student_id FROM enrollments WHERE class_id=?", (cls_id,)).fetchall()]
        for sid in enrolled:
            risk_type = random.choices(["safe","medium","high"], weights=[0.6,0.25,0.15])[0]
            if risk_type == "safe":
                att = round(random.uniform(80,98),1)
                assign = round(random.uniform(70,95),1)
                exam = round(random.uniform(70,95),1)
            elif risk_type == "medium":
                att = round(random.uniform(65,79),1)
                assign = round(random.uniform(50,69),1)
                exam = round(random.uniform(50,69),1)
            else:
                att = round(random.uniform(40,64),1)
                assign = round(random.uniform(30,55),1)
                exam = round(random.uniform(30,55),1)

            risk_level, risk_reason = predict_risk(att, assign, exam)
            try:
                c.execute("""INSERT INTO student_performance
                    (student_id,class_id,attendance,assignment_score,exam_score,risk_level,risk_reason)
                    VALUES (?,?,?,?,?,?,?)
                    ON CONFLICT(student_id,class_id) DO UPDATE SET
                    attendance=excluded.attendance, assignment_score=excluded.assignment_score,
                    exam_score=excluded.exam_score, risk_level=excluded.risk_level, risk_reason=excluded.risk_reason
                """, (sid,cls_id,att,assign,exam,risk_level,risk_reason))
                total = random.randint(35,45)
                present = int(total * att / 100)
                c.execute("INSERT INTO student_attendance (student_id,class_id,present_classes,total_classes) VALUES (?,?,?,?)",
                          (sid,cls_id,present,total))
            except: pass

    # Engagement logs for student1
    sid = students[0]
    activities = [
        ("LeetCode","DSA"),("Competitive Programming","DSA"),
        ("Machine Learning","AI/ML"),("Deep Learning","AI/ML"),
        ("React Development","Web Dev"),("Node.js","Web Dev"),
        ("System Design","Architecture"),("Open Source","Misc"),
        ("Hackathon","Misc"),("Research Paper","Academic")
    ]
    for i in range(21):
        date = (datetime.date.today() - datetime.timedelta(days=i)).isoformat()
        act, cat = random.choice(activities)
        hrs = round(random.uniform(1,5),1)
        tasks = random.randint(1,10)
        diff = random.choice(["Easy","Medium","Hard"])
        c.execute("INSERT INTO engagement_logs (student_id,activity,category,hours,tasks_completed,difficulty,notes,date) VALUES (?,?,?,?,?,?,?,?)",
                  (sid, act, cat, hrs, tasks, diff, "", date))

    # Notifications
    for sid in students[:8]:
        c.execute("""INSERT INTO notifications (student_id,from_name,message,type,created_at)
            VALUES (?,'Dr. Sarah Mitchell','Your attendance is below required threshold. Please improve immediately.','warning',datetime('now'))""", (sid,))

    conn.commit()
    conn.close()
    print("✅ Database initialized!")
    print("\n📋 Login Credentials:")
    print("  Professor: professor@edu.com / prof123")
    print("  Student:   student1@edu.com  / student123")

if __name__ == "__main__":
    import os
    if os.path.exists(DB_PATH):
        os.remove(DB_PATH)
    init_db()
