const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
require('dotenv').config();

const app = express();
const PORT = Number(process.env.PORT || 4100);
const SENMUTUELLES_BASE = (process.env.SENMUTUELLES_URL || 'https://senmutuelles.cloud').replace(/\/+$/, '');

app.use(cors());
app.use(express.json({ limit: '5mb' }));

const DATA_DIR = path.join(__dirname, 'data');
const STORE_FILE = path.join(DATA_DIR, 'school_store.json');

function buildInitialStore() {
  const today = new Date().toISOString().slice(0, 10);
  return {
    schools: [
      {
        id: 'sch-plateau-01',
        code: 'DKR-PLT-01',
        name: 'École Élémentaire Cheikh Anta Diop',
        schoolType: 'École publique',
        commune: 'Dakar Plateau',
        directorName: 'Mme Marième Diop',
        phone: '+221 33 821 44 10',
      },
      {
        id: 'sch-gy-02',
        code: 'DKR-GYF-02',
        name: 'École Grand Yoff 2 (Pilote CMU-Élèves)',
        schoolType: 'École publique',
        commune: 'Grand Yoff',
        directorName: 'M. Ibrahima Fall',
        phone: '+221 33 827 18 55',
      },
      {
        id: 'sch-pa-03',
        code: 'DKR-PAS-03',
        name: 'CEM Parcelles Assainies Unité 17',
        schoolType: 'Collège public',
        commune: 'Parcelles Assainies',
        directorName: 'M. Ousmane Ndiaye',
        phone: '+221 33 835 29 04',
      },
      {
        id: 'sch-med-04',
        code: 'DKR-MED-04',
        name: 'Daara Moderne Serigne Touba de la Médina',
        schoolType: 'Daara moderne',
        commune: 'Médina',
        directorName: 'Oustaz Abdoulaye Sy',
        phone: '+221 77 542 19 88',
      },
    ],
    students: [
      {
        csuCode: 'DKR-ELV-2026-0001',
        schoolId: 'sch-plateau-01',
        firstName: 'Aminata',
        lastName: 'Diallo',
        birthDate: '2015-04-12',
        className: 'CM2 A',
        parentName: 'Fatou Diallo',
        parentPhone: '77 612 34 56',
        cardFeeFcfa: 2000,
        csuStatus: 'Actif',
        bloodGroup: 'O+',
        emergencyAlert: 'Asthme léger (Ventoline dans le cartable)',
        nearestFacility: 'Hôpital Principal de Dakar (80 % CSU)',
      },
      {
        csuCode: 'DKR-ELV-2026-0002',
        schoolId: 'sch-gy-02',
        firstName: 'Moussa',
        lastName: 'Ndiaye',
        birthDate: '2016-09-03',
        className: 'CM1 B',
        parentName: 'Cheikh Ndiaye',
        parentPhone: '77 458 90 12',
        cardFeeFcfa: 2000,
        csuStatus: 'Actif',
        bloodGroup: 'A+',
        emergencyAlert: 'Aucune allergie connue',
        nearestFacility: 'Hôpital Général Idrissa Pouye (Grand Yoff)',
      },
      {
        csuCode: 'DKR-ELV-2026-0003',
        schoolId: 'sch-pa-03',
        firstName: 'Khady',
        lastName: 'Sarr',
        birthDate: '2012-11-21',
        className: '3e A',
        parentName: 'Awa Sarr',
        parentPhone: '78 301 44 20',
        cardFeeFcfa: 2000,
        csuStatus: 'Actif',
        bloodGroup: 'B+',
        emergencyAlert: 'Allergie connue à la pénicilline',
        nearestFacility: 'Centre de Santé des Parcelles Assainies',
      },
      {
        csuCode: 'DKR-ELV-2026-0004',
        schoolId: 'sch-med-04',
        firstName: 'Modou',
        lastName: 'Gueye',
        birthDate: '2014-02-18',
        className: 'Niveau 4 (Coran & Français)',
        parentName: 'Mamadou Gueye',
        parentPhone: '77 520 11 09',
        cardFeeFcfa: 2000,
        csuStatus: 'Actif',
        bloodGroup: 'AB+',
        emergencyAlert: 'Traitement drépanocytose suivi au CHU Abass Ndao',
        nearestFacility: 'CHU Abass Ndao (Médina)',
      },
      {
        csuCode: 'DKR-ELV-2026-0005',
        schoolId: 'sch-gy-02',
        firstName: 'Ndèye Astou',
        lastName: 'Mbengue',
        birthDate: '2017-06-27',
        className: 'CE2 A',
        parentName: 'Sokhna Mbengue',
        parentPhone: '76 890 15 43',
        cardFeeFcfa: 2000,
        csuStatus: 'Actif',
        bloodGroup: 'O-',
        emergencyAlert: 'Aucune allergie connue',
        nearestFacility: 'Hôpital Général Idrissa Pouye (Grand Yoff)',
      },
    ],
    attendanceLogs: [
      {
        id: 'att-1',
        studentCsuCode: 'DKR-ELV-2026-0001',
        eventType: 'ENTREE',
        eventTime: `${today}T07:56:00.000Z`,
        scannedBy: 'Surveillant portail Plateau',
        parentNotified: true,
        note: 'Arrivée à l’heure',
      },
      {
        id: 'att-2',
        studentCsuCode: 'DKR-ELV-2026-0002',
        eventType: 'ENTREE',
        eventTime: `${today}T07:59:00.000Z`,
        scannedBy: 'Surveillant Grand Yoff 2',
        parentNotified: true,
        note: 'Arrivée à l’heure',
      },
      {
        id: 'att-3',
        studentCsuCode: 'DKR-ELV-2026-0003',
        eventType: 'ABSENCE_JUSTIFIEE_CSU',
        eventTime: `${today}T08:20:00.000Z`,
        scannedBy: 'Pont médical SenMutuelles (QR vérifié)',
        parentNotified: true,
        note: 'Certificat médical vérifié (secret médical préservé)',
      },
    ],
    grades: [
      { id: 'gr-1', studentCsuCode: 'DKR-ELV-2026-0001', subject: 'Mathématiques', score: 16.5, maxScore: 20, trimester: 'Trimestre 1', comment: 'Très bon travail' },
      { id: 'gr-2', studentCsuCode: 'DKR-ELV-2026-0001', subject: 'Français', score: 15, maxScore: 20, trimester: 'Trimestre 1', comment: 'Élève sérieuse et appliquée' },
      { id: 'gr-3', studentCsuCode: 'DKR-ELV-2026-0002', subject: 'Mathématiques', score: 14, maxScore: 20, trimester: 'Trimestre 1', comment: 'En progrès constant' },
      { id: 'gr-4', studentCsuCode: 'DKR-ELV-2026-0002', subject: 'Sciences', score: 17, maxScore: 20, trimester: 'Trimestre 1', comment: 'Excellente participation' },
      { id: 'gr-5', studentCsuCode: 'DKR-ELV-2026-0003', subject: 'Physique-Chimie', score: 15.5, maxScore: 20, trimester: 'Trimestre 1', comment: 'Très bon niveau' },
      { id: 'gr-6', studentCsuCode: 'DKR-ELV-2026-0004', subject: 'Lecture & Récitation', score: 18, maxScore: 20, trimester: 'Trimestre 1', comment: 'Félicitations du daara' },
    ],
    medicalExcuses: [
      {
        id: 'med-1',
        certificateRef: 'CERT-CSU-2026-8841',
        studentCsuCode: 'DKR-ELV-2026-0003',
        facilityName: 'Centre de Santé des Parcelles Assainies',
        startDate: today,
        endDate: today,
        verifiedViaCsu: true,
        createdAt: `${today}T08:19:00.000Z`,
      },
    ],
  };
}

function loadStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(STORE_FILE)) {
      const init = buildInitialStore();
      fs.writeFileSync(STORE_FILE, JSON.stringify(init, null, 2), 'utf8');
      return init;
    }
    return JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
  } catch {
    return buildInitialStore();
  }
}

function saveStore(store) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function buildStudentBundle(store, student) {
  const school = store.schools.find((s) => s.id === student.schoolId) || null;
  const grades = store.grades.filter((g) => g.studentCsuCode === student.csuCode);
  const attendance = store.attendanceLogs
    .filter((a) => a.studentCsuCode === student.csuCode)
    .sort((a, b) => String(b.eventTime).localeCompare(String(a.eventTime)));
  const excuses = store.medicalExcuses.filter((m) => m.studentCsuCode === student.csuCode);
  const avg =
    grades.length > 0
      ? Math.round((grades.reduce((s, g) => s + Number(g.score || 0), 0) / grades.length) * 100) / 100
      : null;

  return {
    student,
    school,
    averageScore: avg,
    grades,
    attendance,
    medicalExcuses: excuses,
    dualQr: {
      csuCode: student.csuCode,
      sanitaryUrl: `${SENMUTUELLES_BASE}/#/verify/${encodeURIComponent(student.csuCode)}`,
      schoolUrl: `/qr/${encodeURIComponent(student.csuCode)}`,
    },
  };
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'SenÉcole CSU Backend', senmutuellesBridge: SENMUTUELLES_BASE });
});

app.get('/api/bootstrap', (_req, res) => {
  const store = loadStore();
  res.json({
    ...store,
    senmutuellesBase: SENMUTUELLES_BASE,
  });
});

// Double Porte QR : Sanitaire (SenMutuelles + SOS Urgence) + Scolaire (Présence, Notes, Absences)
app.get('/api/qr/:csuCode', (req, res) => {
  const store = loadStore();
  const code = String(req.params.csuCode || '').trim().toUpperCase();
  const student = store.students.find((s) => s.csuCode.toUpperCase() === code);
  if (!student) {
    return res.status(404).json({ error: `Aucun élève trouvé pour le code carte ${code}.` });
  }
  return res.json(buildStudentBundle(store, student));
});

// Inscription d'un nouvel élève + génération automatique code CMU-Élèves (2 000 FCFA)
app.post('/api/students', (req, res) => {
  const store = loadStore();
  const {
    schoolId,
    firstName,
    lastName,
    birthDate,
    className,
    parentName,
    parentPhone,
    bloodGroup,
    emergencyAlert,
  } = req.body || {};

  if (!firstName || !lastName || !className || !parentName || !parentPhone) {
    return res.status(400).json({ error: 'Prénom, nom, classe, nom du parent et téléphone sont requis.' });
  }

  const nextNum = store.students.length + 1;
  const csuCode = `DKR-ELV-2026-${String(nextNum).padStart(4, '0')}`;
  const school = store.schools.find((s) => s.id === schoolId) || store.schools[0];

  const student = {
    csuCode,
    schoolId: school.id,
    firstName: String(firstName).trim(),
    lastName: String(lastName).trim(),
    birthDate: birthDate || '2015-01-01',
    className: String(className).trim(),
    parentName: String(parentName).trim(),
    parentPhone: String(parentPhone).trim(),
    cardFeeFcfa: 2000,
    csuStatus: 'Actif',
    bloodGroup: String(bloodGroup || 'Non renseigné').trim(),
    emergencyAlert: String(emergencyAlert || 'Aucune allergie connue').trim(),
    nearestFacility: 'Structure conventionnée MSDD / SenMutuelles',
  };

  store.students.unshift(student);
  saveStore(store);
  res.status(201).json(buildStudentBundle(store, student));
});

// Pointage QR Entrée / Sortie / Absence + génération message alerte WhatsApp parent
app.post('/api/attendance/scan', (req, res) => {
  const store = loadStore();
  const { csuCode, eventType = 'ENTREE', scannedBy = 'Surveillant portail', note = '' } = req.body || {};
  const student = store.students.find((s) => s.csuCode.toUpperCase() === String(csuCode || '').trim().toUpperCase());
  if (!student) return res.status(404).json({ error: 'Élève introuvable.' });

  const now = new Date();
  const timeStr = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const entry = {
    id: `att-${Date.now()}`,
    studentCsuCode: student.csuCode,
    eventType,
    eventTime: now.toISOString(),
    scannedBy,
    parentNotified: true,
    note: note || (eventType === 'ENTREE' ? 'Scan portail entrée' : eventType === 'SORTIE' ? 'Scan portail sortie' : 'Signalement absence'),
  };
  store.attendanceLogs.unshift(entry);
  saveStore(store);

  const school = store.schools.find((s) => s.id === student.schoolId);
  const waText =
    eventType === 'ENTREE'
      ? `Bonjour ${student.parentName}, votre enfant ${student.firstName} ${student.lastName} (${student.className}) est bien arrivé(e) à ${school?.name || 'l’école'} à ${timeStr}. Carte CMU-Élèves ${student.csuCode} active.`
      : eventType === 'SORTIE'
        ? `Bonjour ${student.parentName}, votre enfant ${student.firstName} ${student.lastName} a quitté ${school?.name || 'l’école'} à ${timeStr}.`
        : `Alerte présence : votre enfant ${student.firstName} ${student.lastName} (${student.className}) n’a pas été pointé(e) à ${school?.name || 'l’école'} à ${timeStr}. Merci de contacter la direction.`;

  const cleanPhone = student.parentPhone.replace(/[^0-9]/g, '');
  const waPhone = cleanPhone.startsWith('221') ? cleanPhone : `221${cleanPhone}`;

  res.status(201).json({
    entry,
    parentAlert: {
      parentName: student.parentName,
      parentPhone: student.parentPhone,
      message: waText,
      whatsappUrl: `https://wa.me/${waPhone}?text=${encodeURIComponent(waText)}`,
    },
  });
});

// Ajout d'une note scolaire
app.post('/api/grades', (req, res) => {
  const store = loadStore();
  const { csuCode, subject, score, maxScore = 20, trimester = 'Trimestre 1', comment = '' } = req.body || {};
  const student = store.students.find((s) => s.csuCode.toUpperCase() === String(csuCode || '').trim().toUpperCase());
  if (!student) return res.status(404).json({ error: 'Élève introuvable.' });
  if (!subject || score === undefined) return res.status(400).json({ error: 'Matière et note requises.' });

  const grade = {
    id: `gr-${Date.now()}`,
    studentCsuCode: student.csuCode,
    subject: String(subject).trim(),
    score: Number(score),
    maxScore: Number(maxScore) || 20,
    trimester: String(trimester).trim(),
    comment: String(comment || '').trim(),
  };
  store.grades.unshift(grade);
  saveStore(store);
  res.status(201).json(grade);
});

// Pont "Soin CSU -> Absence Scolaire Justifiée" (aucune pathologie exposée à l'école)
app.post('/api/medical-excuse', (req, res) => {
  const store = loadStore();
  const { csuCode, facilityName, startDate, endDate } = req.body || {};
  const student = store.students.find((s) => s.csuCode.toUpperCase() === String(csuCode || '').trim().toUpperCase());
  if (!student) return res.status(404).json({ error: 'Élève introuvable.' });

  const today = new Date().toISOString().slice(0, 10);
  const certRef = `CERT-CSU-2026-${crypto.randomInt(1000, 9999)}`;
  const excuse = {
    id: `med-${Date.now()}`,
    certificateRef: certRef,
    studentCsuCode: student.csuCode,
    facilityName: String(facilityName || 'Structure conventionnée SenMutuelles').trim(),
    startDate: startDate || today,
    endDate: endDate || startDate || today,
    verifiedViaCsu: true,
    createdAt: new Date().toISOString(),
  };
  store.medicalExcuses.unshift(excuse);
  store.attendanceLogs.unshift({
    id: `att-med-${Date.now()}`,
    studentCsuCode: student.csuCode,
    eventType: 'ABSENCE_JUSTIFIEE_CSU',
    eventTime: new Date().toISOString(),
    scannedBy: `Pont médical SenMutuelles (${certRef})`,
    parentNotified: true,
    note: `Absence justifiée automatiquement par soin CSU (${excuse.facilityName}, secret médical protégé)`,
  });
  saveStore(store);
  res.status(201).json(excuse);
});

// Tableau de bord consolidé Ville de Dakar (Maire Abass Fall / UDMSDK & MSDD)
app.get('/api/ville-dakar/dashboard', (_req, res) => {
  const store = loadStore();
  const byCommune = {};
  for (const sch of store.schools) {
    if (!byCommune[sch.commune]) {
      byCommune[sch.commune] = { commune: sch.commune, schools: 0, students: 0, activeCsu: 0, daaras: 0 };
    }
    byCommune[sch.commune].schools += 1;
    if (sch.schoolType.toLowerCase().includes('daara')) byCommune[sch.commune].daaras += 1;
  }
  for (const st of store.students) {
    const sch = store.schools.find((s) => s.id === st.schoolId);
    const c = sch?.commune || 'Dakar';
    if (!byCommune[c]) byCommune[c] = { commune: c, schools: 0, students: 0, activeCsu: 0, daaras: 0 };
    byCommune[c].students += 1;
    if (st.csuStatus === 'Actif') byCommune[c].activeCsu += 1;
  }

  const totalStudents = store.students.length;
  const activeCsu = store.students.filter((s) => s.csuStatus === 'Actif').length;
  const totalBudgetCardsFcfa = totalStudents * 2000;

  res.json({
    municipality: 'Ville de Dakar',
    mayor: 'Monsieur Abass Fall, Maire de la Ville de Dakar',
    partners: ['UDMSDK', 'MSDD', 'SenMutuelles / Sen-E-Carte'],
    cardUnitCostFcfa: 2000,
    totalSchools: store.schools.length,
    totalStudents,
    activeCsu,
    coverageRatePct: totalStudents > 0 ? Math.round((activeCsu / totalStudents) * 100) : 0,
    totalBudgetCardsFcfa,
    justifiedMedicalAbsences: store.medicalExcuses.length,
    totalScansToday: store.attendanceLogs.length,
    communes: Object.values(byCommune),
  });
});

// Proxy vocal Wolof de Dakar / Français pour les parents non-lettrés (via SenMutuelles MP3 32 kbps)
app.post('/api/tts', async (req, res) => {
  try {
    const { text, lang = 'wo' } = req.body || {};
    const clean = String(text || '').trim().slice(0, 400);
    if (!clean) return res.status(400).json({ error: 'Texte requis' });

    const upstream = await fetch(
      `${SENMUTUELLES_BASE}/api/tts?lang=${lang === 'fr' ? 'fr' : 'wo'}&text=${encodeURIComponent(clean)}`,
      { signal: AbortSignal.timeout(25000) }
    );
    if (!upstream.ok) return res.status(502).json({ error: `TTS HTTP ${upstream.status}` });
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'audio/mpeg');
    res.send(buf);
  } catch (err) {
    res.status(502).json({ error: 'Synthèse vocale indisponible' });
  }
});

// Servir le build frontend si présent
const FRONTEND_DIST = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(FRONTEND_DIST)) {
  app.use(express.static(FRONTEND_DIST));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(FRONTEND_DIST, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`[SenÉcole CSU] Serveur démarré sur http://localhost:${PORT}`);
});
