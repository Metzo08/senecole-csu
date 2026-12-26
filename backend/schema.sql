-- Schéma PostgreSQL officiel — SenÉcole CSU (Carte CMU-Élèves 2 000 FCFA)
-- Convention Ville de Dakar / UDMSDK & MSDD · Interconnecté avec SenMutuelles (CDP Loi 2008-12)

CREATE TABLE IF NOT EXISTS schools (
  id SERIAL PRIMARY KEY,
  code VARCHAR(32) UNIQUE NOT NULL,
  name VARCHAR(180) NOT NULL,
  school_type VARCHAR(40) NOT NULL DEFAULT 'École publique', -- École publique, École privée, Daara moderne
  commune VARCHAR(80) NOT NULL,
  director_name VARCHAR(120),
  phone VARCHAR(40),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS students (
  id SERIAL PRIMARY KEY,
  csu_code VARCHAR(40) UNIQUE NOT NULL, -- Pivot unique partagé avec SenMutuelles (ex: DKR-ELV-2026-0001)
  school_id INT REFERENCES schools(id) ON DELETE CASCADE,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(80) NOT NULL,
  birth_date DATE,
  class_name VARCHAR(40) NOT NULL,
  parent_name VARCHAR(120) NOT NULL,
  parent_phone VARCHAR(40) NOT NULL,
  card_fee_fcfa INT NOT NULL DEFAULT 2000,
  csu_status VARCHAR(24) NOT NULL DEFAULT 'Actif', -- Actif, En attente, Suspendu
  -- Données d'urgence vitale uniquement (secret médical strictement cloisonné dans SenMutuelles)
  blood_group VARCHAR(10),
  emergency_alert TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS attendance_logs (
  id SERIAL PRIMARY KEY,
  student_csu_code VARCHAR(40) NOT NULL REFERENCES students(csu_code) ON DELETE CASCADE,
  event_type VARCHAR(20) NOT NULL, -- ENTREE, SORTIE, ABSENCE, ABSENCE_JUSTIFIEE_CSU
  event_time TIMESTAMPTZ DEFAULT NOW(),
  scanned_by VARCHAR(100),
  parent_notified BOOLEAN DEFAULT TRUE,
  note TEXT
);

CREATE TABLE IF NOT EXISTS grades (
  id SERIAL PRIMARY KEY,
  student_csu_code VARCHAR(40) NOT NULL REFERENCES students(csu_code) ON DELETE CASCADE,
  subject VARCHAR(80) NOT NULL,
  score NUMERIC(5,2) NOT NULL,
  max_score NUMERIC(5,2) NOT NULL DEFAULT 20,
  trimester VARCHAR(30) NOT NULL DEFAULT 'Trimestre 1',
  teacher_comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS medical_excuses (
  id SERIAL PRIMARY KEY,
  certificate_ref VARCHAR(60) UNIQUE NOT NULL,
  student_csu_code VARCHAR(40) NOT NULL REFERENCES students(csu_code) ON DELETE CASCADE,
  facility_name VARCHAR(140) NOT NULL, -- Nom structure agréée SenMutuelles (aucune pathologie stockée)
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  verified_via_csu BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
