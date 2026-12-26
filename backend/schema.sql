-- Schéma PostgreSQL 17 officiel — SenÉcole CSU V2 (senecole-csu_db / postgres)
-- Gestion complète Élémentaire, Moyen (Collège), Lycée & Daaras Modernes
-- Interconnecté Carte CMU-Élèves (2 000 FCFA) & SenMutuelles (CDP Loi 2008-12)

CREATE TABLE IF NOT EXISTS schools (
  id VARCHAR(64) PRIMARY KEY,
  code VARCHAR(32) UNIQUE NOT NULL,
  name VARCHAR(180) NOT NULL,
  cycle VARCHAR(24) NOT NULL DEFAULT 'ELEMENTAIRE', -- ELEMENTAIRE, COLLEGE, LYCEE, DAARA
  school_type VARCHAR(40) NOT NULL DEFAULT 'École publique',
  commune VARCHAR(80) NOT NULL,
  director_name VARCHAR(120),
  phone VARCHAR(40),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS teachers (
  id VARCHAR(64) PRIMARY KEY,
  school_id VARCHAR(64) NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  full_name VARCHAR(120) NOT NULL,
  subject VARCHAR(80) NOT NULL,
  phone VARCHAR(40),
  email VARCHAR(120),
  status VARCHAR(24) NOT NULL DEFAULT 'Actif',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS classes (
  id VARCHAR(64) PRIMARY KEY,
  school_id VARCHAR(64) NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name VARCHAR(60) NOT NULL,
  cycle VARCHAR(24) NOT NULL DEFAULT 'ELEMENTAIRE', -- ELEMENTAIRE, COLLEGE, LYCEE, DAARA
  level VARCHAR(40) NOT NULL, -- CI..CM2, 6e..3e, 2nde..Tle
  series VARCHAR(24) DEFAULT '', -- L1, L2, S1, S2, G
  room VARCHAR(40) DEFAULT 'Salle 1',
  main_teacher_id VARCHAR(64) REFERENCES teachers(id) ON DELETE SET NULL,
  capacity INT NOT NULL DEFAULT 45,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS students (
  csu_code VARCHAR(40) PRIMARY KEY, -- Pivot unique partagé avec SenMutuelles (ex: DKR-ELV-2026-0001)
  school_id VARCHAR(64) NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  class_id VARCHAR(64) REFERENCES classes(id) ON DELETE SET NULL,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(80) NOT NULL,
  birth_date DATE,
  class_name VARCHAR(40) NOT NULL,
  parent_name VARCHAR(120) NOT NULL,
  parent_phone VARCHAR(40) NOT NULL,
  card_fee_fcfa INT NOT NULL DEFAULT 2000,
  csu_status VARCHAR(24) NOT NULL DEFAULT 'Actif',
  -- Données d'urgence vitale uniquement (secret médical cloisonné dans SenMutuelles)
  blood_group VARCHAR(10),
  emergency_alert TEXT,
  nearest_facility VARCHAR(160),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS timetable_slots (
  id VARCHAR(64) PRIMARY KEY,
  school_id VARCHAR(64) NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  class_id VARCHAR(64) NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  teacher_id VARCHAR(64) REFERENCES teachers(id) ON DELETE SET NULL,
  day_of_week VARCHAR(20) NOT NULL, -- Lundi, Mardi, Mercredi, Jeudi, Vendredi, Samedi
  start_time VARCHAR(10) NOT NULL, -- ex: 08:00
  end_time VARCHAR(10) NOT NULL,   -- ex: 10:00
  subject VARCHAR(80) NOT NULL,
  room VARCHAR(40) NOT NULL DEFAULT 'Salle 1',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS grades (
  id VARCHAR(64) PRIMARY KEY,
  student_csu_code VARCHAR(40) NOT NULL REFERENCES students(csu_code) ON DELETE CASCADE,
  class_id VARCHAR(64) REFERENCES classes(id) ON DELETE SET NULL,
  teacher_id VARCHAR(64) REFERENCES teachers(id) ON DELETE SET NULL,
  subject VARCHAR(80) NOT NULL,
  coefficient NUMERIC(4,1) NOT NULL DEFAULT 1,
  eval_type VARCHAR(24) NOT NULL DEFAULT 'COMPOSITION', -- DEVOIR_1, DEVOIR_2, COMPOSITION
  score NUMERIC(5,2) NOT NULL,
  max_score NUMERIC(5,2) NOT NULL DEFAULT 20,
  period VARCHAR(30) NOT NULL DEFAULT 'Trimestre 1', -- Trimestre 1..3 / Semestre 1..2
  teacher_comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS attendance_logs (
  id VARCHAR(64) PRIMARY KEY,
  student_csu_code VARCHAR(40) NOT NULL REFERENCES students(csu_code) ON DELETE CASCADE,
  class_id VARCHAR(64) REFERENCES classes(id) ON DELETE SET NULL,
  course_subject VARCHAR(80),
  event_type VARCHAR(30) NOT NULL, -- PRESENT, ABSENT, RETARD, ENTREE, SORTIE, ABSENCE, ABSENCE_JUSTIFIEE_CSU
  event_time TIMESTAMPTZ DEFAULT NOW(),
  scanned_by VARCHAR(100),
  justified BOOLEAN DEFAULT FALSE,
  parent_notified BOOLEAN DEFAULT TRUE,
  note TEXT
);

CREATE TABLE IF NOT EXISTS teacher_attendance (
  id VARCHAR(64) PRIMARY KEY,
  school_id VARCHAR(64) NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  teacher_id VARCHAR(64) NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  class_id VARCHAR(64) REFERENCES classes(id) ON DELETE SET NULL,
  event_date DATE NOT NULL DEFAULT CURRENT_DATE,
  slot_label VARCHAR(40),
  status VARCHAR(20) NOT NULL, -- ABSENT, RETARD
  minutes_late INT DEFAULT 0,
  justified BOOLEAN DEFAULT FALSE,
  reason TEXT,
  recorded_by VARCHAR(100) DEFAULT 'Administration',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS homework_logs (
  id VARCHAR(64) PRIMARY KEY,
  school_id VARCHAR(64) NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  class_id VARCHAR(64) NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  teacher_id VARCHAR(64) REFERENCES teachers(id) ON DELETE SET NULL,
  subject VARCHAR(80) NOT NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT,
  due_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS medical_excuses (
  id VARCHAR(64) PRIMARY KEY,
  certificate_ref VARCHAR(60) UNIQUE NOT NULL,
  student_csu_code VARCHAR(40) NOT NULL REFERENCES students(csu_code) ON DELETE CASCADE,
  facility_name VARCHAR(140) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  verified_via_csu BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_students_school ON students(school_id);
CREATE INDEX IF NOT EXISTS idx_students_class ON students(class_id);
CREATE INDEX IF NOT EXISTS idx_timetable_class ON timetable_slots(class_id);
CREATE INDEX IF NOT EXISTS idx_timetable_teacher ON timetable_slots(teacher_id);
CREATE INDEX IF NOT EXISTS idx_grades_student_period ON grades(student_csu_code, period);
CREATE INDEX IF NOT EXISTS idx_attendance_student ON attendance_logs(student_csu_code);
CREATE INDEX IF NOT EXISTS idx_teacher_attendance_school ON teacher_attendance(school_id, event_date);

CREATE TABLE IF NOT EXISTS user_accounts (
  id VARCHAR(64) PRIMARY KEY,
  username VARCHAR(80) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  initial_password VARCHAR(60), -- Pour remise initiale imprimée à l'élève/parent/prof
  role VARCHAR(24) NOT NULL, -- SUPER_ADMIN, SCHOOL_ADMIN, TEACHER, STUDENT, PARENT
  full_name VARCHAR(120) NOT NULL,
  school_id VARCHAR(64) REFERENCES schools(id) ON DELETE CASCADE,
  teacher_id VARCHAR(64) REFERENCES teachers(id) ON DELETE CASCADE,
  student_csu_code VARCHAR(40) REFERENCES students(csu_code) ON DELETE CASCADE,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_school ON user_accounts(school_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON user_accounts(role);
