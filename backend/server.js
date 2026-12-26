const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
const PORT = Number(process.env.PORT || 4100);
const SENMUTUELLES_BASE = (process.env.SENMUTUELLES_URL || 'https://senmutuelles.cloud').replace(/\/+$/, '');
const JWT_SECRET = process.env.JWT_SECRET || 'senecole-csu-dakar-secret-2026-v2';

app.use(cors());
app.use(express.json({ limit: '8mb' }));

const DATA_DIR = path.join(__dirname, 'data');
const STORE_FILE = path.join(DATA_DIR, 'school_store.json');
const DAYS_ORDER = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

function slugify(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 18);
}

function generatePassword(prefix) {
  const num = crypto.randomInt(1000, 9999);
  return `${prefix}-${num}`;
}

function buildInitialStore() {
  const today = new Date().toISOString().slice(0, 10);
  const in3Days = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);

  return {
    schools: [
      {
        id: 'sch-plateau-01',
        code: 'DKR-PLT-01',
        name: 'École Élémentaire Cheikh Anta Diop',
        cycle: 'ELEMENTAIRE',
        schoolType: 'École publique',
        commune: 'Dakar Plateau',
        directorName: 'Mme Marième Diop',
        phone: '+221 33 821 44 10',
      },
      {
        id: 'sch-gy-02',
        code: 'DKR-GYF-02',
        name: 'École Grand Yoff 2 (Pilote CMU-Élèves)',
        cycle: 'ELEMENTAIRE',
        schoolType: 'École publique',
        commune: 'Grand Yoff',
        directorName: 'M. Ibrahima Fall',
        phone: '+221 33 827 18 55',
      },
      {
        id: 'sch-pa-03',
        code: 'DKR-PAS-03',
        name: 'CEM Parcelles Assainies Unité 17',
        cycle: 'COLLEGE',
        schoolType: 'Collège public',
        commune: 'Parcelles Assainies',
        directorName: 'M. Ousmane Ndiaye',
        phone: '+221 33 835 29 04',
      },
      {
        id: 'sch-llg-05',
        code: 'DKR-LLG-05',
        name: 'Lycée Lamine Guèye de Dakar',
        cycle: 'LYCEE',
        schoolType: 'Lycée public',
        commune: 'Dakar Plateau',
        directorName: 'M. Cheikh Tidiane Sow (Proviseur)',
        phone: '+221 33 822 14 90',
      },
      {
        id: 'sch-med-04',
        code: 'DKR-MED-04',
        name: 'Daara Moderne Serigne Touba de la Médina',
        cycle: 'DAARA',
        schoolType: 'Daara moderne',
        commune: 'Médina',
        directorName: 'Oustaz Abdoulaye Sy',
        phone: '+221 77 542 19 88',
      },
    ],
    teachers: [
      { id: 'tch-01', schoolId: 'sch-plateau-01', fullName: 'M. Pape Abdou Seck', subject: 'Instituteur Titulaire (CM2)', phone: '77 311 22 40', status: 'Actif' },
      { id: 'tch-02', schoolId: 'sch-gy-02', fullName: 'Mme Khadija Bâ', subject: 'Institutrice Titulaire (CM1)', phone: '77 402 18 90', status: 'Actif' },
      { id: 'tch-03', schoolId: 'sch-pa-03', fullName: 'M. Mamadou Lamine Faye', subject: 'Mathématiques', phone: '77 519 88 12', status: 'Actif' },
      { id: 'tch-04', schoolId: 'sch-pa-03', fullName: 'Mme Awa Ndiaye', subject: 'Physique-Chimie', phone: '78 240 15 61', status: 'Actif' },
      { id: 'tch-05', schoolId: 'sch-pa-03', fullName: 'M. Samba Diouf', subject: 'Français', phone: '77 620 44 19', status: 'Actif' },
      { id: 'tch-06', schoolId: 'sch-llg-05', fullName: 'M. El Hadji Omar Kane', subject: 'Mathématiques', phone: '77 645 10 33', status: 'Actif' },
      { id: 'tch-07', schoolId: 'sch-llg-05', fullName: 'Mme Ndeye Fatou Diagne', subject: 'Sciences Physiques', phone: '77 812 39 04', status: 'Actif' },
      { id: 'tch-08', schoolId: 'sch-llg-05', fullName: 'M. Babacar Thiam', subject: 'SVT', phone: '76 501 77 28', status: 'Actif' },
      { id: 'tch-09', schoolId: 'sch-llg-05', fullName: 'Mme Coumba Cissé', subject: 'Philosophie', phone: '77 930 11 55', status: 'Actif' },
      { id: 'tch-10', schoolId: 'sch-med-04', fullName: 'Oustaz Modou Mbacké', subject: 'Coran & Langue Arabe', phone: '77 540 29 10', status: 'Actif' },
    ],
    classes: [
      { id: 'cls-cm2a', schoolId: 'sch-plateau-01', name: 'CM2 A', cycle: 'ELEMENTAIRE', level: 'CM2', series: '', room: 'Salle 04', mainTeacherId: 'tch-01', capacity: 45 },
      { id: 'cls-cm1b', schoolId: 'sch-gy-02', name: 'CM1 B', cycle: 'ELEMENTAIRE', level: 'CM1', series: '', room: 'Salle 07', mainTeacherId: 'tch-02', capacity: 48 },
      { id: 'cls-ce2a', schoolId: 'sch-gy-02', name: 'CE2 A', cycle: 'ELEMENTAIRE', level: 'CE2', series: '', room: 'Salle 03', mainTeacherId: 'tch-02', capacity: 45 },
      { id: 'cls-3ea', schoolId: 'sch-pa-03', name: '3e A', cycle: 'COLLEGE', level: '3e', series: 'BFEM', room: 'Salle 12', mainTeacherId: 'tch-03', capacity: 50 },
      { id: 'cls-tles2a', schoolId: 'sch-llg-05', name: 'Tle S2 A', cycle: 'LYCEE', level: 'Terminale', series: 'S2', room: 'Salle B-14', mainTeacherId: 'tch-06', capacity: 42 },
      { id: 'cls-daara4', schoolId: 'sch-med-04', name: 'Niveau 4 (Coran & Français)', cycle: 'DAARA', level: 'Niveau 4', series: '', room: 'Salle Al-Azhar', mainTeacherId: 'tch-10', capacity: 35 },
    ],
    students: [
      {
        csuCode: 'DKR-ELV-2026-0001',
        schoolId: 'sch-plateau-01',
        classId: 'cls-cm2a',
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
        classId: 'cls-cm1b',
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
        classId: 'cls-3ea',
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
        classId: 'cls-daara4',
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
        classId: 'cls-ce2a',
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
      {
        csuCode: 'DKR-ELV-2026-0006',
        schoolId: 'sch-llg-05',
        classId: 'cls-tles2a',
        firstName: 'Oumar',
        lastName: 'Bâ',
        birthDate: '2008-03-14',
        className: 'Tle S2 A',
        parentName: 'Alioune Bâ',
        parentPhone: '77 732 41 08',
        cardFeeFcfa: 2000,
        csuStatus: 'Actif',
        bloodGroup: 'O+',
        emergencyAlert: 'Aucune allergie connue',
        nearestFacility: 'Hôpital Principal de Dakar (80 % CSU)',
      },
      {
        csuCode: 'DKR-ELV-2026-0007',
        schoolId: 'sch-llg-05',
        classId: 'cls-tles2a',
        firstName: 'Mariama',
        lastName: 'Diop',
        birthDate: '2008-08-22',
        className: 'Tle S2 A',
        parentName: 'Ndeye Diop',
        parentPhone: '77 514 82 60',
        cardFeeFcfa: 2000,
        csuStatus: 'Actif',
        bloodGroup: 'A+',
        emergencyAlert: 'Port de lunettes correctrices',
        nearestFacility: 'CHU Aristide Le Dantec / Principal',
      },
    ],
    timetableSlots: [
      { id: 'tt-01', schoolId: 'sch-plateau-01', classId: 'cls-cm2a', teacherId: 'tch-01', day: 'Lundi', startTime: '08:00', endTime: '10:00', subject: 'Mathématiques (Calcul & Problèmes)', room: 'Salle 04' },
      { id: 'tt-02', schoolId: 'sch-plateau-01', classId: 'cls-cm2a', teacherId: 'tch-01', day: 'Lundi', startTime: '10:15', endTime: '12:15', subject: 'Français (Dictée & Rédaction)', room: 'Salle 04' },
      { id: 'tt-03', schoolId: 'sch-plateau-01', classId: 'cls-cm2a', teacherId: 'tch-01', day: 'Mardi', startTime: '08:00', endTime: '10:00', subject: 'Éveil & IST (Sciences)', room: 'Salle 04' },
      { id: 'tt-04', schoolId: 'sch-plateau-01', classId: 'cls-cm2a', teacherId: 'tch-01', day: 'Mercredi', startTime: '08:00', endTime: '10:00', subject: 'Histoire-Géographie & Civisme', room: 'Salle 04' },
      { id: 'tt-05', schoolId: 'sch-plateau-01', classId: 'cls-cm2a', teacherId: 'tch-01', day: 'Jeudi', startTime: '08:00', endTime: '10:00', subject: 'Mathématiques (Géométrie)', room: 'Salle 04' },
      { id: 'tt-06', schoolId: 'sch-pa-03', classId: 'cls-3ea', teacherId: 'tch-03', day: 'Lundi', startTime: '08:00', endTime: '10:00', subject: 'Mathématiques', room: 'Salle 12' },
      { id: 'tt-07', schoolId: 'sch-pa-03', classId: 'cls-3ea', teacherId: 'tch-04', day: 'Lundi', startTime: '10:15', endTime: '12:15', subject: 'Physique-Chimie', room: 'Labo PC 1' },
      { id: 'tt-08', schoolId: 'sch-pa-03', classId: 'cls-3ea', teacherId: 'tch-05', day: 'Mardi', startTime: '08:00', endTime: '10:00', subject: 'Français', room: 'Salle 12' },
      { id: 'tt-09', schoolId: 'sch-pa-03', classId: 'cls-3ea', teacherId: 'tch-03', day: 'Jeudi', startTime: '15:00', endTime: '17:00', subject: 'Mathématiques (TD BFEM)', room: 'Salle 12' },
      { id: 'tt-10', schoolId: 'sch-llg-05', classId: 'cls-tles2a', teacherId: 'tch-06', day: 'Lundi', startTime: '08:00', endTime: '10:00', subject: 'Mathématiques', room: 'Salle B-14' },
      { id: 'tt-11', schoolId: 'sch-llg-05', classId: 'cls-tles2a', teacherId: 'tch-07', day: 'Lundi', startTime: '10:15', endTime: '12:15', subject: 'Sciences Physiques', room: 'Labo Physique B' },
      { id: 'tt-12', schoolId: 'sch-llg-05', classId: 'cls-tles2a', teacherId: 'tch-08', day: 'Mardi', startTime: '08:00', endTime: '10:00', subject: 'SVT', room: 'Labo SVT 2' },
      { id: 'tt-13', schoolId: 'sch-llg-05', classId: 'cls-tles2a', teacherId: 'tch-09', day: 'Mercredi', startTime: '10:15', endTime: '12:15', subject: 'Philosophie', room: 'Salle B-14' },
      { id: 'tt-14', schoolId: 'sch-llg-05', classId: 'cls-tles2a', teacherId: 'tch-06', day: 'Vendredi', startTime: '08:00', endTime: '10:00', subject: 'Mathématiques (Annales BAC)', room: 'Salle B-14' },
    ],
    attendanceLogs: [
      { id: 'att-1', studentCsuCode: 'DKR-ELV-2026-0001', classId: 'cls-cm2a', courseSubject: 'Portail École', eventType: 'ENTREE', eventTime: `${today}T07:56:00.000Z`, scannedBy: 'Surveillant portail Plateau', justified: true, parentNotified: true, note: 'Arrivée à l’heure' },
      { id: 'att-2', studentCsuCode: 'DKR-ELV-2026-0002', classId: 'cls-cm1b', courseSubject: 'Portail École', eventType: 'ENTREE', eventTime: `${today}T07:59:00.000Z`, scannedBy: 'Surveillant Grand Yoff 2', justified: true, parentNotified: true, note: 'Arrivée à l’heure' },
      { id: 'att-3', studentCsuCode: 'DKR-ELV-2026-0003', classId: 'cls-3ea', courseSubject: 'Mathématiques', eventType: 'ABSENCE_JUSTIFIEE_CSU', eventTime: `${today}T08:20:00.000Z`, scannedBy: 'Pont médical SenMutuelles (QR vérifié)', justified: true, parentNotified: true, note: 'Certificat médical vérifié (secret médical préservé)' },
      { id: 'att-4', studentCsuCode: 'DKR-ELV-2026-0006', classId: 'cls-tles2a', courseSubject: 'Mathématiques', eventType: 'PRESENT', eventTime: `${today}T08:05:00.000Z`, scannedBy: 'M. El Hadji Omar Kane (Appel mobile)', justified: true, parentNotified: false, note: 'Présent au cours de Mathématiques (Salle B-14)' },
      { id: 'att-5', studentCsuCode: 'DKR-ELV-2026-0007', classId: 'cls-tles2a', courseSubject: 'Mathématiques', eventType: 'RETARD', eventTime: `${today}T08:14:00.000Z`, scannedBy: 'M. El Hadji Omar Kane (Appel mobile)', justified: false, parentNotified: true, note: 'Retard de 14 minutes' },
    ],
    teacherAttendance: [
      { id: 'tatt-01', schoolId: 'sch-llg-05', teacherId: 'tch-09', classId: 'cls-tles2a', date: today, slotLabel: '10:15 - 12:15', status: 'RETARD', minutesLate: 15, justified: true, reason: 'Embouteillage Corniche Ouest (cours rattrapé en fin de séance)', recordedBy: 'Censeur Lycée Lamine Guèye', createdAt: `${today}T10:30:00.000Z` },
      { id: 'tatt-02', schoolId: 'sch-pa-03', teacherId: 'tch-05', classId: 'cls-3ea', date: today, slotLabel: '08:00 - 10:00', status: 'ABSENT', minutesLate: 0, justified: true, reason: 'Mission jury examen blanc IEF Parcelles', recordedBy: 'Surveillant Général CEM U17', createdAt: `${today}T08:15:00.000Z` },
    ],
    homeworkLogs: [
      { id: 'hw-01', schoolId: 'sch-llg-05', classId: 'cls-tles2a', teacherId: 'tch-06', subject: 'Mathématiques', title: 'Étude des fonctions logarithmes et intégrales', description: 'Traiter les exercices 4, 5 et 7 de la fiche BAC S2 2025 pour la séance de vendredi.', dueDate: in3Days, createdAt: `${today}T09:50:00.000Z` },
      { id: 'hw-02', schoolId: 'sch-plateau-01', classId: 'cls-cm2a', teacherId: 'tch-01', subject: 'Français', title: 'Rédaction : Une journée au marché de Sandaga', description: 'Rédiger 15 lignes propres dans le cahier de devoirs avec attention sur l’accord du participe passé.', dueDate: in3Days, createdAt: `${today}T11:45:00.000Z` },
    ],
    grades: [
      { id: 'gr-1', studentCsuCode: 'DKR-ELV-2026-0001', classId: 'cls-cm2a', teacherId: 'tch-01', subject: 'Mathématiques', coefficient: 2, evalType: 'COMPOSITION', score: 16.5, maxScore: 20, period: 'Trimestre 1', comment: 'Très bon raisonnement' },
      { id: 'gr-2', studentCsuCode: 'DKR-ELV-2026-0001', classId: 'cls-cm2a', teacherId: 'tch-01', subject: 'Français', coefficient: 2, evalType: 'COMPOSITION', score: 15, maxScore: 20, period: 'Trimestre 1', comment: 'Élève sérieuse et appliquée' },
      { id: 'gr-2b', studentCsuCode: 'DKR-ELV-2026-0001', classId: 'cls-cm2a', teacherId: 'tch-01', subject: 'Éveil & IST', coefficient: 1, evalType: 'COMPOSITION', score: 17, maxScore: 20, period: 'Trimestre 1', comment: 'Excellente curiosité' },
      { id: 'gr-3', studentCsuCode: 'DKR-ELV-2026-0002', classId: 'cls-cm1b', teacherId: 'tch-02', subject: 'Mathématiques', coefficient: 2, evalType: 'COMPOSITION', score: 14, maxScore: 20, period: 'Trimestre 1', comment: 'En progrès constant' },
      { id: 'gr-4', studentCsuCode: 'DKR-ELV-2026-0002', classId: 'cls-cm1b', teacherId: 'tch-02', subject: 'Sciences', coefficient: 1, evalType: 'COMPOSITION', score: 17, maxScore: 20, period: 'Trimestre 1', comment: 'Excellente participation' },
      { id: 'gr-5', studentCsuCode: 'DKR-ELV-2026-0003', classId: 'cls-3ea', teacherId: 'tch-04', subject: 'Physique-Chimie', coefficient: 2, evalType: 'DEVOIR_1', score: 15, maxScore: 20, period: 'Semestre 1', comment: 'Bon devoir' },
      { id: 'gr-5b', studentCsuCode: 'DKR-ELV-2026-0003', classId: 'cls-3ea', teacherId: 'tch-04', subject: 'Physique-Chimie', coefficient: 2, evalType: 'COMPOSITION', score: 16, maxScore: 20, period: 'Semestre 1', comment: 'Très bon niveau BFEM' },
      { id: 'gr-5c', studentCsuCode: 'DKR-ELV-2026-0003', classId: 'cls-3ea', teacherId: 'tch-03', subject: 'Mathématiques', coefficient: 4, evalType: 'DEVOIR_1', score: 14.5, maxScore: 20, period: 'Semestre 1', comment: 'Solide' },
      { id: 'gr-5d', studentCsuCode: 'DKR-ELV-2026-0003', classId: 'cls-3ea', teacherId: 'tch-03', subject: 'Mathématiques', coefficient: 4, evalType: 'COMPOSITION', score: 15.5, maxScore: 20, period: 'Semestre 1', comment: 'Très bien' },
      { id: 'gr-5e', studentCsuCode: 'DKR-ELV-2026-0003', classId: 'cls-3ea', teacherId: 'tch-05', subject: 'Français', coefficient: 3, evalType: 'COMPOSITION', score: 14, maxScore: 20, period: 'Semestre 1', comment: 'Bonne expression' },
      { id: 'gr-6', studentCsuCode: 'DKR-ELV-2026-0004', classId: 'cls-daara4', teacherId: 'tch-10', subject: 'Lecture & Récitation', coefficient: 2, evalType: 'COMPOSITION', score: 18, maxScore: 20, period: 'Trimestre 1', comment: 'Félicitations du daara' },
      { id: 'gr-7', studentCsuCode: 'DKR-ELV-2026-0006', classId: 'cls-tles2a', teacherId: 'tch-06', subject: 'Mathématiques', coefficient: 5, evalType: 'DEVOIR_1', score: 15, maxScore: 20, period: 'Semestre 1', comment: 'Très rigoureux' },
      { id: 'gr-8', studentCsuCode: 'DKR-ELV-2026-0006', classId: 'cls-tles2a', teacherId: 'tch-06', subject: 'Mathématiques', coefficient: 5, evalType: 'COMPOSITION', score: 16.5, maxScore: 20, period: 'Semestre 1', comment: 'Excellent candidat BAC S2' },
      { id: 'gr-9', studentCsuCode: 'DKR-ELV-2026-0006', classId: 'cls-tles2a', teacherId: 'tch-07', subject: 'Sciences Physiques', coefficient: 6, evalType: 'DEVOIR_1', score: 14.5, maxScore: 20, period: 'Semestre 1', comment: 'Bonne maîtrise des lois' },
      { id: 'gr-10', studentCsuCode: 'DKR-ELV-2026-0006', classId: 'cls-tles2a', teacherId: 'tch-07', subject: 'Sciences Physiques', coefficient: 6, evalType: 'COMPOSITION', score: 15.5, maxScore: 20, period: 'Semestre 1', comment: 'Très bon résultat' },
      { id: 'gr-11', studentCsuCode: 'DKR-ELV-2026-0006', classId: 'cls-tles2a', teacherId: 'tch-08', subject: 'SVT', coefficient: 6, evalType: 'COMPOSITION', score: 16, maxScore: 20, period: 'Semestre 1', comment: 'Analyses précises' },
      { id: 'gr-12', studentCsuCode: 'DKR-ELV-2026-0006', classId: 'cls-tles2a', teacherId: 'tch-09', subject: 'Philosophie', coefficient: 2, evalType: 'COMPOSITION', score: 13.5, maxScore: 20, period: 'Semestre 1', comment: 'Esprit critique prometteur' },
      { id: 'gr-13', studentCsuCode: 'DKR-ELV-2026-0007', classId: 'cls-tles2a', teacherId: 'tch-06', subject: 'Mathématiques', coefficient: 5, evalType: 'COMPOSITION', score: 17, maxScore: 20, period: 'Semestre 1', comment: 'Remarquable' },
      { id: 'gr-14', studentCsuCode: 'DKR-ELV-2026-0007', classId: 'cls-tles2a', teacherId: 'tch-07', subject: 'Sciences Physiques', coefficient: 6, evalType: 'COMPOSITION', score: 16.5, maxScore: 20, period: 'Semestre 1', comment: 'Excellent' },
      { id: 'gr-15', studentCsuCode: 'DKR-ELV-2026-0007', classId: 'cls-tles2a', teacherId: 'tch-08', subject: 'SVT', coefficient: 6, evalType: 'COMPOSITION', score: 15.5, maxScore: 20, period: 'Semestre 1', comment: 'Très sérieux' },
    ],
    medicalExcuses: [
      { id: 'med-1', certificateRef: 'CERT-CSU-2026-8841', studentCsuCode: 'DKR-ELV-2026-0003', facilityName: 'Centre de Santé des Parcelles Assainies', startDate: today, endDate: today, verifiedViaCsu: true, createdAt: `${today}T08:19:00.000Z` },
    ],
    users: [],
  };
}

function ensureUserAccounts(store) {
  let changed = false;
  if (!Array.isArray(store.users)) {
    store.users = [];
    changed = true;
  }

  // 1. Super Admin Ville de Dakar / Sen-E-Carte
  if (!store.users.some((u) => u.role === 'SUPER_ADMIN')) {
    store.users.push({
      id: 'usr-super-dakar',
      username: 'admin.dakar',
      password: 'DAKAR-2026',
      role: 'SUPER_ADMIN',
      fullName: 'Direction Ville de Dakar · Sen-E-Carte',
      schoolId: null,
      teacherId: null,
      studentCsuCode: null,
      active: true,
    });
    changed = true;
  }

  // 2. Compte Directeur / Proviseur pour chaque établissement
  for (const sch of store.schools) {
    if (!store.users.some((u) => u.role === 'SCHOOL_ADMIN' && u.schoolId === sch.id)) {
      const codeSlug = String(sch.code || sch.id).toLowerCase().replace(/[^a-z0-9]/g, '');
      store.users.push({
        id: `usr-dir-${sch.id}`,
        username: `dir.${codeSlug}`,
        password: `DIR-${codeSlug.slice(-4).toUpperCase()}-26`,
        role: 'SCHOOL_ADMIN',
        fullName: sch.directorName || `Direction ${sch.name}`,
        schoolId: sch.id,
        teacherId: null,
        studentCsuCode: null,
        active: true,
      });
      changed = true;
    }
  }

  // 3. Compte Professeur pour chaque enseignant
  for (const tch of store.teachers) {
    if (!store.users.some((u) => u.role === 'TEACHER' && u.teacherId === tch.id)) {
      const lastWord = slugify(tch.fullName.split(' ').slice(-1)[0] || tch.id);
      const baseUser = `prof.${lastWord}`;
      const username = store.users.some((u) => u.username === baseUser) ? `${baseUser}.${tch.id.slice(-2)}` : baseUser;
      store.users.push({
        id: `usr-tch-${tch.id}`,
        username,
        password: `PROF-${tch.id.slice(-2).toUpperCase()}-26`,
        role: 'TEACHER',
        fullName: tch.fullName,
        schoolId: tch.schoolId,
        teacherId: tch.id,
        studentCsuCode: null,
        active: true,
      });
      changed = true;
    }
  }

  // 4. Compte Élève (lecteur) + Compte Parent pour chaque élève
  for (const st of store.students) {
    const suffix = String(st.csuCode).slice(-4);
    if (!store.users.some((u) => u.role === 'STUDENT' && u.studentCsuCode === st.csuCode)) {
      store.users.push({
        id: `usr-elv-${st.csuCode}`,
        username: `elv.${suffix}`,
        password: `ELV-${suffix}`,
        role: 'STUDENT',
        fullName: `${st.firstName} ${st.lastName}`,
        schoolId: st.schoolId,
        teacherId: null,
        studentCsuCode: st.csuCode,
        active: true,
      });
      changed = true;
    }
    if (!store.users.some((u) => u.role === 'PARENT' && u.studentCsuCode === st.csuCode)) {
      store.users.push({
        id: `usr-par-${st.csuCode}`,
        username: `par.${suffix}`,
        password: `PAR-${suffix}`,
        role: 'PARENT',
        fullName: `${st.parentName} (Parent de ${st.firstName})`,
        schoolId: st.schoolId,
        teacherId: null,
        studentCsuCode: st.csuCode,
        active: true,
      });
      changed = true;
    }
  }

  return changed;
}

function migrateStoreIfNeeded(raw) {
  const defaults = buildInitialStore();
  let changed = false;

  if (!Array.isArray(raw.teachers) || raw.teachers.length === 0) {
    raw.teachers = defaults.teachers;
    changed = true;
  }
  if (!Array.isArray(raw.classes) || raw.classes.length === 0) {
    raw.classes = defaults.classes;
    changed = true;
  }
  if (!Array.isArray(raw.timetableSlots) || raw.timetableSlots.length === 0) {
    raw.timetableSlots = defaults.timetableSlots;
    changed = true;
  }
  if (!Array.isArray(raw.teacherAttendance)) {
    raw.teacherAttendance = defaults.teacherAttendance;
    changed = true;
  }
  if (!Array.isArray(raw.homeworkLogs)) {
    raw.homeworkLogs = defaults.homeworkLogs;
    changed = true;
  }
  if (!raw.schools.some((s) => s.id === 'sch-llg-05')) {
    const llg = defaults.schools.find((s) => s.id === 'sch-llg-05');
    if (llg) {
      raw.schools.push(llg);
      changed = true;
    }
  }
  for (const s of raw.schools) {
    if (!s.cycle) {
      s.cycle = s.schoolType.toLowerCase().includes('lyc')
        ? 'LYCEE'
        : s.schoolType.toLowerCase().includes('coll')
          ? 'COLLEGE'
          : s.schoolType.toLowerCase().includes('daara')
            ? 'DAARA'
            : 'ELEMENTAIRE';
      changed = true;
    }
  }
  for (const st of raw.students) {
    if (!st.classId) {
      const matched = raw.classes.find(
        (c) => c.schoolId === st.schoolId && c.name.toLowerCase() === String(st.className || '').toLowerCase()
      );
      st.classId = matched ? matched.id : raw.classes[0]?.id || null;
      changed = true;
    }
  }
  for (const g of raw.grades) {
    if (!g.period) {
      g.period = g.trimester || 'Trimestre 1';
      changed = true;
    }
    if (!g.coefficient) {
      g.coefficient = 1;
      changed = true;
    }
    if (!g.evalType) {
      g.evalType = 'COMPOSITION';
      changed = true;
    }
  }
  if (!raw.students.some((s) => s.schoolId === 'sch-llg-05')) {
    const llgStudents = defaults.students.filter((s) => s.schoolId === 'sch-llg-05');
    raw.students.push(...llgStudents);
    const llgGrades = defaults.grades.filter((g) => llgStudents.some((s) => s.csuCode === g.studentCsuCode));
    raw.grades.push(...llgGrades);
    changed = true;
  }

  if (ensureUserAccounts(raw)) changed = true;

  return { store: raw, changed };
}

function loadStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(STORE_FILE)) {
      const init = buildInitialStore();
      ensureUserAccounts(init);
      fs.writeFileSync(STORE_FILE, JSON.stringify(init, null, 2), 'utf8');
      return init;
    }
    const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
    const { store, changed } = migrateStoreIfNeeded(parsed);
    if (changed) saveStore(store);
    return store;
  } catch {
    const init = buildInitialStore();
    ensureUserAccounts(init);
    return init;
  }
}

function saveStore(store) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function parseAuthUser(req, store) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return null;
  try {
    const decoded = jwt.verify(auth.slice(7), JWT_SECRET);
    return store.users.find((u) => u.id === decoded.id && u.active) || null;
  } catch {
    return null;
  }
}

function sanitizeUser(u, store) {
  const school = u.schoolId ? store.schools.find((s) => s.id === u.schoolId) || null : null;
  return {
    id: u.id,
    username: u.username,
    role: u.role,
    fullName: u.fullName,
    schoolId: u.schoolId,
    schoolName: school?.name || 'Ville de Dakar · Tous les établissements',
    schoolCycle: school?.cycle || 'MULTI',
    teacherId: u.teacherId,
    studentCsuCode: u.studentCsuCode,
  };
}

function getMention(avg) {
  if (avg === null || avg === undefined) return 'En cours';
  if (avg >= 16) return 'Félicitations du Conseil';
  if (avg >= 14) return 'Encouragements';
  if (avg >= 12) return 'Tableau d’honneur';
  if (avg >= 10) return 'Passable';
  return 'Insuffisant — Efforts requis';
}

function computeBulletinForStudent(store, student, requestedPeriod) {
  const school = store.schools.find((s) => s.id === student.schoolId) || null;
  const classInfo = store.classes.find((c) => c.id === student.classId) || null;
  const cycle = classInfo?.cycle || school?.cycle || 'ELEMENTAIRE';
  const defaultPeriod = cycle === 'COLLEGE' || cycle === 'LYCEE' ? 'Semestre 1' : 'Trimestre 1';
  const period = requestedPeriod && requestedPeriod !== 'ALL' ? requestedPeriod : defaultPeriod;

  const allStudentGrades = store.grades.filter((g) => g.studentCsuCode === student.csuCode);
  const filteredGrades =
    requestedPeriod === 'ALL'
      ? allStudentGrades
      : allStudentGrades.filter((g) => (g.period || g.trimester) === period);
  const gradesToUse = filteredGrades.length > 0 ? filteredGrades : allStudentGrades;

  const bySubject = {};
  for (const g of gradesToUse) {
    const subj = g.subject;
    if (!bySubject[subj]) {
      bySubject[subj] = { subject: subj, coefficient: Number(g.coefficient || 1), devoir1: null, devoir2: null, composition: null, scores: [], comment: g.comment || '' };
    }
    const row = bySubject[subj];
    const normalized20 = g.maxScore && Number(g.maxScore) !== 20 ? (Number(g.score) / Number(g.maxScore)) * 20 : Number(g.score);
    row.scores.push(normalized20);
    if (g.evalType === 'DEVOIR_1') row.devoir1 = Number(g.score);
    else if (g.evalType === 'DEVOIR_2') row.devoir2 = Number(g.score);
    else if (g.evalType === 'COMPOSITION') row.composition = Number(g.score);
    if (g.coefficient) row.coefficient = Number(g.coefficient);
    if (g.comment) row.comment = g.comment;
  }

  const subjects = Object.values(bySubject).map((row) => {
    const devScores = [row.devoir1, row.devoir2].filter((v) => v !== null);
    const moyDevoirs = devScores.length > 0 ? devScores.reduce((a, b) => a + b, 0) / devScores.length : null;
    let moyMatiere = 0;
    if (moyDevoirs !== null && row.composition !== null) moyMatiere = (moyDevoirs + row.composition) / 2;
    else if (row.composition !== null) moyMatiere = row.composition;
    else if (moyDevoirs !== null) moyMatiere = moyDevoirs;
    else if (row.scores.length > 0) moyMatiere = row.scores.reduce((a, b) => a + b, 0) / row.scores.length;
    moyMatiere = Math.round(moyMatiere * 100) / 100;
    const points = Math.round(moyMatiere * row.coefficient * 100) / 100;
    return {
      subject: row.subject,
      coefficient: row.coefficient,
      devoir1: row.devoir1,
      devoir2: row.devoir2,
      composition: row.composition,
      moyenne: moyMatiere,
      points,
      comment: row.comment || (moyMatiere >= 14 ? 'Très bien' : moyMatiere >= 10 ? 'Satisfaisant' : 'À renforcer'),
    };
  });

  const totalCoefficients = subjects.reduce((s, r) => s + r.coefficient, 0);
  const totalPoints = Math.round(subjects.reduce((s, r) => s + r.points, 0) * 100) / 100;
  const average = totalCoefficients > 0 ? Math.round((totalPoints / totalCoefficients) * 100) / 100 : null;

  const classmates = store.students.filter((s) => s.classId && s.classId === student.classId);
  const classAverages = classmates
    .map((cm) => {
      const cmGrades = store.grades.filter((g) => g.studentCsuCode === cm.csuCode);
      if (!cmGrades.length) return { code: cm.csuCode, avg: -1 };
      const totC = cmGrades.reduce((s, g) => s + Number(g.coefficient || 1), 0);
      const totP = cmGrades.reduce((s, g) => s + Number(g.score || 0) * Number(g.coefficient || 1), 0);
      return { code: cm.csuCode, avg: totC > 0 ? totP / totC : -1 };
    })
    .sort((a, b) => b.avg - a.avg);
  const rankIdx = classAverages.findIndex((x) => x.code === student.csuCode);

  const attendance = store.attendanceLogs.filter((a) => a.studentCsuCode === student.csuCode);
  const absencesUnjustified = attendance.filter((a) => (a.eventType === 'ABSENT' || a.eventType === 'ABSENCE') && !a.justified).length;
  const absencesJustified = attendance.filter((a) => a.eventType === 'ABSENCE_JUSTIFIEE_CSU' || ((a.eventType === 'ABSENT' || a.eventType === 'ABSENCE') && a.justified)).length;
  const retards = attendance.filter((a) => a.eventType === 'RETARD').length;

  return { period, cycle, subjects, totalCoefficients, totalPoints, average, mention: getMention(average), rank: rankIdx >= 0 ? rankIdx + 1 : 1, classSize: Math.max(classmates.length, 1), absencesUnjustified, absencesJustified, retards };
}

function buildStudentBundle(store, student, requestedPeriod) {
  const school = store.schools.find((s) => s.id === student.schoolId) || null;
  const classInfo = store.classes.find((c) => c.id === student.classId) || null;
  const grades = store.grades.filter((g) => g.studentCsuCode === student.csuCode);
  const attendance = store.attendanceLogs
    .filter((a) => a.studentCsuCode === student.csuCode)
    .sort((a, b) => String(b.eventTime).localeCompare(String(a.eventTime)));
  const excuses = store.medicalExcuses.filter((m) => m.studentCsuCode === student.csuCode);
  const bulletin = computeBulletinForStudent(store, student, requestedPeriod);

  const timetable = store.timetableSlots
    .filter((slot) => slot.classId === student.classId)
    .map((slot) => ({
      ...slot,
      teacherName: store.teachers.find((t) => t.id === slot.teacherId)?.fullName || 'Enseignant non assigné',
    }))
    .sort((a, b) => {
      const d = DAYS_ORDER.indexOf(a.day) - DAYS_ORDER.indexOf(b.day);
      return d !== 0 ? d : String(a.startTime).localeCompare(String(b.startTime));
    });

  const homework = store.homeworkLogs
    .filter((h) => h.classId === student.classId)
    .map((h) => ({
      ...h,
      teacherName: store.teachers.find((t) => t.id === h.teacherId)?.fullName || 'Professeur',
    }))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

  return {
    student,
    school,
    classInfo,
    averageScore: bulletin.average,
    bulletin,
    timetable,
    homework,
    grades,
    attendance,
    medicalExcuses: excuses,
    dualQr: {
      csuCode: student.csuCode,
      sanitaryUrl: `${SENMUTUELLES_BASE}/#/verify/${encodeURIComponent(student.csuCode)}`,
      schoolUrl: `/senecole/?qr=${encodeURIComponent(student.csuCode)}`,
    },
  };
}

// =========================================================================
// AUTHENTIFICATION MULTI-ÉTABLISSEMENTS & GESTION DES ACCÈS
// =========================================================================

app.post('/api/auth/login', (req, res) => {
  const store = loadStore();
  const { username, password } = req.body || {};
  const cleanUser = String(username || '').trim().toLowerCase();
  const cleanPass = String(password || '').trim();
  const user = store.users.find((u) => u.username.toLowerCase() === cleanUser && u.password === cleanPass && u.active);
  if (!user) {
    return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect. Vérifiez la fiche d’accès remise par votre établissement.' });
  }
  const token = jwt.sign({ id: user.id, role: user.role, schoolId: user.schoolId }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: sanitizeUser(user, store) });
});

app.get('/api/auth/me', (req, res) => {
  const store = loadStore();
  const user = parseAuthUser(req, store);
  if (!user) return res.status(401).json({ error: 'Session expirée.' });
  res.json({ user: sanitizeUser(user, store) });
});

app.get('/api/auth/demo-accounts', (_req, res) => {
  const store = loadStore();
  const pick = (fn) => {
    const u = store.users.find(fn);
    if (!u) return null;
    const sch = store.schools.find((s) => s.id === u.schoolId);
    return { role: u.role, label: u.fullName, school: sch?.name || 'Ville de Dakar', username: u.username, password: u.password };
  };
  res.json({
    accounts: [
      pick((u) => u.role === 'SUPER_ADMIN'),
      pick((u) => u.role === 'SCHOOL_ADMIN' && u.schoolId === 'sch-llg-05'),
      pick((u) => u.role === 'SCHOOL_ADMIN' && u.schoolId === 'sch-plateau-01'),
      pick((u) => u.role === 'TEACHER' && u.teacherId === 'tch-06'),
      pick((u) => u.role === 'STUDENT' && u.studentCsuCode === 'DKR-ELV-2026-0006'),
      pick((u) => u.role === 'PARENT' && u.studentCsuCode === 'DKR-ELV-2026-0006'),
    ].filter(Boolean),
  });
});

// Liste des fiches d'accès (identifiants & mots de passe) filtrée par établissement
app.get('/api/access-credentials', (req, res) => {
  const store = loadStore();
  const user = parseAuthUser(req, store);
  if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'SCHOOL_ADMIN')) {
    return res.status(403).json({ error: 'Accès réservé à la direction.' });
  }
  const list = store.users
    .filter((u) => {
      if (user.role === 'SUPER_ADMIN') return u.role !== 'SUPER_ADMIN';
      return u.schoolId === user.schoolId && u.role !== 'SUPER_ADMIN';
    })
    .map((u) => ({
      id: u.id,
      username: u.username,
      password: u.password,
      role: u.role,
      fullName: u.fullName,
      schoolId: u.schoolId,
      schoolName: store.schools.find((s) => s.id === u.schoolId)?.name || 'Ville de Dakar',
      studentCsuCode: u.studentCsuCode,
      teacherId: u.teacherId,
    }));
  res.json({ credentials: list });
});

app.post('/api/access-credentials/regenerate', (req, res) => {
  const store = loadStore();
  const actor = parseAuthUser(req, store);
  if (!actor || (actor.role !== 'SUPER_ADMIN' && actor.role !== 'SCHOOL_ADMIN')) {
    return res.status(403).json({ error: 'Action réservée à la direction.' });
  }
  const { userId } = req.body || {};
  const target = store.users.find((u) => u.id === userId);
  if (!target) return res.status(404).json({ error: 'Compte introuvable.' });
  if (actor.role === 'SCHOOL_ADMIN' && target.schoolId !== actor.schoolId) {
    return res.status(403).json({ error: 'Ce compte appartient à un autre établissement.' });
  }
  const prefix = target.role === 'SCHOOL_ADMIN' ? 'DIR' : target.role === 'TEACHER' ? 'PROF' : target.role === 'PARENT' ? 'PAR' : 'ELV';
  target.password = generatePassword(prefix);
  saveStore(store);
  res.json({ id: target.id, username: target.username, password: target.password, fullName: target.fullName, role: target.role });
});

// =========================================================================
// ROUTES API V2 ISOLÉES PAR ÉTABLISSEMENT ET PAR RÔLE
// =========================================================================

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'SenÉcole CSU V2.5 Multi-Établissements',
    databaseTarget: process.env.DATABASE_URL ? 'PostgreSQL 17 (senecole-csu_db)' : 'Store local + schéma PG17 prêt',
    senmutuellesBridge: SENMUTUELLES_BASE,
  });
});

app.get('/api/bootstrap', (req, res) => {
  const store = loadStore();
  const user = parseAuthUser(req, store);

  // Sans JWT (ex: vérification publique), on retourne la structure sans les mots de passe
  const safeStore = {
    schools: store.schools,
    classes: store.classes,
    teachers: store.teachers,
    students: store.students,
    timetableSlots: store.timetableSlots,
    attendanceLogs: store.attendanceLogs,
    teacherAttendance: store.teacherAttendance,
    homeworkLogs: store.homeworkLogs,
    grades: store.grades,
    medicalExcuses: store.medicalExcuses,
    senmutuellesBase: SENMUTUELLES_BASE,
  };

  if (!user || user.role === 'SUPER_ADMIN') {
    return res.json(safeStore);
  }

  if (user.role === 'SCHOOL_ADMIN') {
    const sid = user.schoolId;
    const stuCodes = new Set(store.students.filter((s) => s.schoolId === sid).map((s) => s.csuCode));
    return res.json({
      schools: store.schools.filter((s) => s.id === sid),
      classes: store.classes.filter((c) => c.schoolId === sid),
      teachers: store.teachers.filter((t) => t.schoolId === sid),
      students: store.students.filter((s) => s.schoolId === sid),
      timetableSlots: store.timetableSlots.filter((sl) => sl.schoolId === sid),
      attendanceLogs: store.attendanceLogs.filter((a) => stuCodes.has(a.studentCsuCode)),
      teacherAttendance: store.teacherAttendance.filter((ta) => ta.schoolId === sid),
      homeworkLogs: store.homeworkLogs.filter((h) => h.schoolId === sid),
      grades: store.grades.filter((g) => stuCodes.has(g.studentCsuCode)),
      medicalExcuses: store.medicalExcuses.filter((m) => stuCodes.has(m.studentCsuCode)),
      senmutuellesBase: SENMUTUELLES_BASE,
    });
  }

  if (user.role === 'TEACHER') {
    const sid = user.schoolId;
    const mySlots = store.timetableSlots.filter((sl) => sl.teacherId === user.teacherId);
    const myClassIds = new Set(mySlots.map((sl) => sl.classId));
    store.classes.filter((c) => c.mainTeacherId === user.teacherId).forEach((c) => myClassIds.add(c.id));
    const myClasses = store.classes.filter((c) => c.schoolId === sid && (myClassIds.size === 0 || myClassIds.has(c.id)));
    const allowedClassIds = new Set(myClasses.map((c) => c.id));
    const myStudents = store.students.filter((s) => s.schoolId === sid && allowedClassIds.has(s.classId));
    const stuCodes = new Set(myStudents.map((s) => s.csuCode));
    return res.json({
      schools: store.schools.filter((s) => s.id === sid),
      classes: myClasses,
      teachers: store.teachers.filter((t) => t.id === user.teacherId),
      students: myStudents,
      timetableSlots: mySlots,
      attendanceLogs: store.attendanceLogs.filter((a) => stuCodes.has(a.studentCsuCode)),
      teacherAttendance: store.teacherAttendance.filter((ta) => ta.teacherId === user.teacherId),
      homeworkLogs: store.homeworkLogs.filter((h) => allowedClassIds.has(h.classId)),
      grades: store.grades.filter((g) => stuCodes.has(g.studentCsuCode)),
      medicalExcuses: store.medicalExcuses.filter((m) => stuCodes.has(m.studentCsuCode)),
      senmutuellesBase: SENMUTUELLES_BASE,
    });
  }

  // STUDENT ou PARENT : uniquement son propre élève / son enfant
  const myStudent = store.students.find((s) => s.csuCode === user.studentCsuCode);
  if (!myStudent) return res.json({ ...safeStore, students: [], grades: [], attendanceLogs: [] });
  return res.json({
    schools: store.schools.filter((s) => s.id === myStudent.schoolId),
    classes: store.classes.filter((c) => c.id === myStudent.classId),
    teachers: store.teachers.filter((t) => t.schoolId === myStudent.schoolId),
    students: [myStudent],
    timetableSlots: store.timetableSlots.filter((sl) => sl.classId === myStudent.classId),
    attendanceLogs: store.attendanceLogs.filter((a) => a.studentCsuCode === myStudent.csuCode),
    teacherAttendance: [],
    homeworkLogs: store.homeworkLogs.filter((h) => h.classId === myStudent.classId),
    grades: store.grades.filter((g) => g.studentCsuCode === myStudent.csuCode),
    medicalExcuses: store.medicalExcuses.filter((m) => m.studentCsuCode === myStudent.csuCode),
    senmutuellesBase: SENMUTUELLES_BASE,
  });
});

app.get('/api/qr/:csuCode', (req, res) => {
  const store = loadStore();
  const code = String(req.params.csuCode || '').trim().toUpperCase();
  const student = store.students.find((s) => s.csuCode.toUpperCase() === code);
  if (!student) return res.status(404).json({ error: `Aucun élève trouvé pour le code carte ${code}.` });
  return res.json(buildStudentBundle(store, student, req.query.period));
});

app.get('/api/students/:csuCode/bulletin', (req, res) => {
  const store = loadStore();
  const code = String(req.params.csuCode || '').trim().toUpperCase();
  const student = store.students.find((s) => s.csuCode.toUpperCase() === code);
  if (!student) return res.status(404).json({ error: 'Élève introuvable.' });
  return res.json(buildStudentBundle(store, student, req.query.period));
});

// Création d'un établissement + génération automatique de son accès Directeur
app.post('/api/schools', (req, res) => {
  const store = loadStore();
  const { name, cycle = 'ELEMENTAIRE', schoolType = 'École publique', commune = 'Dakar Plateau', directorName = '', phone = '' } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Le nom de l’établissement est requis.' });
  const id = `sch-${Date.now()}`;
  const code = `DKR-${String(commune).slice(0, 3).toUpperCase()}-${String(store.schools.length + 1).padStart(2, '0')}`;
  const school = { id, code, name: String(name).trim(), cycle, schoolType, commune, directorName: directorName || `Direction ${name}`, phone };
  store.schools.push(school);

  const username = `dir.${slugify(name).slice(0, 10)}.${store.schools.length}`;
  const password = generatePassword('DIR');
  const dirAccount = {
    id: `usr-dir-${id}`,
    username,
    password,
    role: 'SCHOOL_ADMIN',
    fullName: school.directorName,
    schoolId: id,
    teacherId: null,
    studentCsuCode: null,
    active: true,
  };
  store.users.push(dirAccount);
  saveStore(store);
  res.status(201).json({ school, credentials: { username, password, role: 'SCHOOL_ADMIN' } });
});

app.post('/api/classes', (req, res) => {
  const store = loadStore();
  const { schoolId, name, cycle, level = '', series = '', room = 'Salle 1', mainTeacherId = null, capacity = 45 } = req.body || {};
  if (!schoolId || !name) return res.status(400).json({ error: 'Établissement et nom de classe requis.' });
  const school = store.schools.find((s) => s.id === schoolId);
  const cls = { id: `cls-${Date.now()}`, schoolId, name: String(name).trim(), cycle: cycle || school?.cycle || 'ELEMENTAIRE', level: String(level || name).trim(), series: String(series || '').trim(), room: String(room || 'Salle 1').trim(), mainTeacherId: mainTeacherId || null, capacity: Number(capacity) || 45 };
  store.classes.push(cls);
  saveStore(store);
  res.status(201).json(cls);
});

// Ajout d'un enseignant + génération automatique de son identifiant & mot de passe
app.post('/api/teachers', (req, res) => {
  const store = loadStore();
  const { schoolId, fullName, subject, phone = '' } = req.body || {};
  if (!schoolId || !fullName || !subject) return res.status(400).json({ error: 'Établissement, nom complet et matière requis.' });
  const teacher = { id: `tch-${Date.now()}`, schoolId, fullName: String(fullName).trim(), subject: String(subject).trim(), phone: String(phone).trim(), status: 'Actif' };
  store.teachers.push(teacher);

  const lastWord = slugify(fullName.split(' ').slice(-1)[0] || 'prof');
  const username = `prof.${lastWord}.${crypto.randomInt(10, 99)}`;
  const password = generatePassword('PROF');
  store.users.push({
    id: `usr-tch-${teacher.id}`,
    username,
    password,
    role: 'TEACHER',
    fullName: teacher.fullName,
    schoolId,
    teacherId: teacher.id,
    studentCsuCode: null,
    active: true,
  });
  saveStore(store);
  res.status(201).json({ teacher, credentials: { username, password, role: 'TEACHER' } });
});

app.post('/api/timetable', (req, res) => {
  const store = loadStore();
  const { schoolId, classId, teacherId, day, startTime, endTime, subject, room = 'Salle 1' } = req.body || {};
  if (!schoolId || !classId || !day || !startTime || !endTime || !subject) return res.status(400).json({ error: 'Classe, jour, horaires et matière sont requis.' });
  const slot = { id: `tt-${Date.now()}`, schoolId, classId, teacherId: teacherId || null, day: String(day).trim(), startTime: String(startTime).trim(), endTime: String(endTime).trim(), subject: String(subject).trim(), room: String(room).trim() };
  store.timetableSlots.push(slot);
  saveStore(store);
  res.status(201).json(slot);
});

app.delete('/api/timetable/:id', (req, res) => {
  const store = loadStore();
  const before = store.timetableSlots.length;
  store.timetableSlots = store.timetableSlots.filter((s) => s.id !== req.params.id);
  if (store.timetableSlots.length === before) return res.status(404).json({ error: 'Créneau introuvable.' });
  saveStore(store);
  res.json({ ok: true });
});

app.post('/api/teacher-attendance', (req, res) => {
  const store = loadStore();
  const { schoolId, teacherId, classId = null, date, slotLabel = '08:00 - 10:00', status = 'ABSENT', minutesLate = 0, justified = false, reason = '', recordedBy = 'Administration' } = req.body || {};
  if (!schoolId || !teacherId) return res.status(400).json({ error: 'Établissement et enseignant requis.' });
  const record = { id: `tatt-${Date.now()}`, schoolId, teacherId, classId: classId || null, date: date || new Date().toISOString().slice(0, 10), slotLabel: String(slotLabel).trim(), status: status === 'RETARD' ? 'RETARD' : 'ABSENT', minutesLate: Number(minutesLate) || 0, justified: Boolean(justified), reason: String(reason || '').trim(), recordedBy, createdAt: new Date().toISOString() };
  store.teacherAttendance.unshift(record);
  saveStore(store);
  res.status(201).json(record);
});

app.post('/api/homework', (req, res) => {
  const store = loadStore();
  const { schoolId, classId, teacherId = null, subject, title, description = '', dueDate } = req.body || {};
  if (!schoolId || !classId || !subject || !title) return res.status(400).json({ error: 'Classe, matière et titre du devoir requis.' });
  const hw = { id: `hw-${Date.now()}`, schoolId, classId, teacherId, subject: String(subject).trim(), title: String(title).trim(), description: String(description).trim(), dueDate: dueDate || new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10), createdAt: new Date().toISOString() };
  store.homeworkLogs.unshift(hw);
  saveStore(store);
  res.status(201).json(hw);
});

// Inscription élève + génération automatique compte Élève ET compte Parent
app.post('/api/students', (req, res) => {
  const store = loadStore();
  const { schoolId, classId, firstName, lastName, birthDate, className, parentName, parentPhone, bloodGroup, emergencyAlert } = req.body || {};
  if (!firstName || !lastName || (!className && !classId) || !parentName || !parentPhone) {
    return res.status(400).json({ error: 'Prénom, nom, classe, nom du parent et téléphone sont requis.' });
  }
  const nextNum = store.students.length + 1;
  const suffix = String(nextNum).padStart(4, '0');
  const csuCode = `DKR-ELV-2026-${suffix}`;
  const school = store.schools.find((s) => s.id === schoolId) || store.schools[0];
  const cls = store.classes.find((c) => c.id === classId) || store.classes.find((c) => c.schoolId === school.id && c.name === className) || null;

  const student = {
    csuCode,
    schoolId: school.id,
    classId: cls?.id || null,
    firstName: String(firstName).trim(),
    lastName: String(lastName).trim(),
    birthDate: birthDate || '2015-01-01',
    className: cls?.name || String(className).trim(),
    parentName: String(parentName).trim(),
    parentPhone: String(parentPhone).trim(),
    cardFeeFcfa: 2000,
    csuStatus: 'Actif',
    bloodGroup: String(bloodGroup || 'Non renseigné').trim(),
    emergencyAlert: String(emergencyAlert || 'Aucune allergie connue').trim(),
    nearestFacility: 'Structure conventionnée MSDD / SenMutuelles',
  };
  store.students.unshift(student);

  const studentCreds = { username: `elv.${suffix}`, password: generatePassword('ELV') };
  const parentCreds = { username: `par.${suffix}`, password: generatePassword('PAR') };
  store.users.push(
    { id: `usr-elv-${csuCode}`, username: studentCreds.username, password: studentCreds.password, role: 'STUDENT', fullName: `${student.firstName} ${student.lastName}`, schoolId: school.id, teacherId: null, studentCsuCode: csuCode, active: true },
    { id: `usr-par-${csuCode}`, username: parentCreds.username, password: parentCreds.password, role: 'PARENT', fullName: `${student.parentName} (Parent de ${student.firstName})`, schoolId: school.id, teacherId: null, studentCsuCode: csuCode, active: true }
  );

  saveStore(store);
  res.status(201).json({ ...buildStudentBundle(store, student), credentials: { student: studentCreds, parent: parentCreds } });
});

app.post('/api/attendance/class-roll', (req, res) => {
  const store = loadStore();
  const { classId, courseSubject = 'Cours', teacherName = 'Enseignant', records = [] } = req.body || {};
  if (!classId || !Array.isArray(records) || records.length === 0) return res.status(400).json({ error: 'Classe et liste de présence requises.' });
  const now = new Date();
  const timeStr = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const saved = [];
  const alerts = [];

  for (const item of records) {
    const st = store.students.find((s) => s.csuCode === item.csuCode);
    if (!st) continue;
    const status = ['PRESENT', 'ABSENT', 'RETARD'].includes(item.status) ? item.status : 'PRESENT';
    const entry = {
      id: `att-${Date.now()}-${crypto.randomInt(100, 999)}`,
      studentCsuCode: st.csuCode,
      classId,
      courseSubject,
      eventType: status,
      eventTime: now.toISOString(),
      scannedBy: `${teacherName} (Appel en classe)`,
      justified: status === 'PRESENT',
      parentNotified: status !== 'PRESENT',
      note: item.note || (status === 'PRESENT' ? `Présent en ${courseSubject}` : status === 'RETARD' ? `Retard en ${courseSubject}` : `Absent en ${courseSubject}`),
    };
    store.attendanceLogs.unshift(entry);
    saved.push(entry);

    if (status !== 'PRESENT') {
      const school = store.schools.find((s) => s.id === st.schoolId);
      const waText =
        status === 'RETARD'
          ? `Bonjour ${st.parentName}, votre enfant ${st.firstName} ${st.lastName} (${st.className}) est arrivé(e) en retard au cours de ${courseSubject} (${timeStr}) à ${school?.name || 'l’établissement'}.`
          : `Alerte absence : votre enfant ${st.firstName} ${st.lastName} (${st.className}) a été marqué(e) absent(e) au cours de ${courseSubject} (${timeStr}) à ${school?.name || 'l’établissement'}.`;
      const cleanPhone = st.parentPhone.replace(/[^0-9]/g, '');
      const waPhone = cleanPhone.startsWith('221') ? cleanPhone : `221${cleanPhone}`;
      alerts.push({ studentName: `${st.firstName} ${st.lastName}`, status, parentName: st.parentName, parentPhone: st.parentPhone, whatsappUrl: `https://wa.me/${waPhone}?text=${encodeURIComponent(waText)}` });
    }
  }
  saveStore(store);
  res.status(201).json({ count: saved.length, saved, alerts });
});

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
    classId: student.classId || null,
    courseSubject: 'Portail École',
    eventType,
    eventTime: now.toISOString(),
    scannedBy,
    justified: eventType === 'ENTREE' || eventType === 'SORTIE',
    parentNotified: true,
    note: note || (eventType === 'ENTREE' ? 'Scan portail entrée' : eventType === 'SORTIE' ? 'Scan portail sortie' : eventType === 'RETARD' ? 'Retard au portail' : 'Signalement absence'),
  };
  store.attendanceLogs.unshift(entry);
  saveStore(store);
  const school = store.schools.find((s) => s.id === student.schoolId);
  const waText =
    eventType === 'ENTREE'
      ? `Bonjour ${student.parentName}, votre enfant ${student.firstName} ${student.lastName} (${student.className}) est bien arrivé(e) à ${school?.name || 'l’école'} à ${timeStr}. Carte CMU-Élèves ${student.csuCode} active.`
      : eventType === 'SORTIE'
        ? `Bonjour ${student.parentName}, votre enfant ${student.firstName} ${student.lastName} a quitté ${school?.name || 'l’école'} à ${timeStr}.`
        : eventType === 'RETARD'
          ? `Alerte retard : votre enfant ${student.firstName} ${student.lastName} (${student.className}) est arrivé(e) en retard à ${school?.name || 'l’école'} à ${timeStr}.`
          : `Alerte présence : votre enfant ${student.firstName} ${student.lastName} (${student.className}) n’a pas été pointé(e) à ${school?.name || 'l’école'} à ${timeStr}. Merci de contacter la direction.`;
  const cleanPhone = student.parentPhone.replace(/[^0-9]/g, '');
  const waPhone = cleanPhone.startsWith('221') ? cleanPhone : `221${cleanPhone}`;
  res.status(201).json({ entry, parentAlert: { parentName: student.parentName, parentPhone: student.parentPhone, message: waText, whatsappUrl: `https://wa.me/${waPhone}?text=${encodeURIComponent(waText)}` } });
});

app.post('/api/grades', (req, res) => {
  const store = loadStore();
  const { csuCode, subject, score, maxScore = 20, coefficient = 1, evalType = 'COMPOSITION', period, trimester, teacherId = null, comment = '' } = req.body || {};
  const student = store.students.find((s) => s.csuCode.toUpperCase() === String(csuCode || '').trim().toUpperCase());
  if (!student) return res.status(404).json({ error: 'Élève introuvable.' });
  if (!subject || score === undefined || score === '') return res.status(400).json({ error: 'Matière et note requises.' });
  const grade = { id: `gr-${Date.now()}-${crypto.randomInt(10, 99)}`, studentCsuCode: student.csuCode, classId: student.classId || null, teacherId, subject: String(subject).trim(), coefficient: Number(coefficient) || 1, evalType: String(evalType || 'COMPOSITION').trim(), score: Number(score), maxScore: Number(maxScore) || 20, period: String(period || trimester || 'Trimestre 1').trim(), comment: String(comment || '').trim(), createdAt: new Date().toISOString() };
  store.grades.unshift(grade);
  saveStore(store);
  res.status(201).json(grade);
});

app.post('/api/grades/batch', (req, res) => {
  const store = loadStore();
  const { classId, teacherId = null, subject, coefficient = 1, evalType = 'DEVOIR_1', period = 'Semestre 1', maxScore = 20, entries = [] } = req.body || {};
  if (!subject || !Array.isArray(entries) || entries.length === 0) return res.status(400).json({ error: 'Matière et notes requises.' });
  const added = [];
  for (const item of entries) {
    if (item.score === '' || item.score === null || item.score === undefined) continue;
    const st = store.students.find((s) => s.csuCode === item.csuCode);
    if (!st) continue;
    const g = { id: `gr-${Date.now()}-${crypto.randomInt(100, 999)}`, studentCsuCode: st.csuCode, classId: classId || st.classId || null, teacherId, subject: String(subject).trim(), coefficient: Number(coefficient) || 1, evalType, score: Number(item.score), maxScore: Number(maxScore) || 20, period: String(period).trim(), comment: String(item.comment || '').trim(), createdAt: new Date().toISOString() };
    store.grades.unshift(g);
    added.push(g);
  }
  saveStore(store);
  res.status(201).json({ count: added.length, added });
});

app.post('/api/sync/offline-batch', (req, res) => {
  const { operations = [] } = req.body || {};
  if (!Array.isArray(operations)) return res.status(400).json({ error: 'Liste operations requise.' });
  const store = loadStore();
  let applied = 0;
  for (const op of operations) {
    if (op.type === 'CLASS_ROLL' && Array.isArray(op.payload?.records)) {
      const now = op.queuedAt || new Date().toISOString();
      for (const rec of op.payload.records) {
        store.attendanceLogs.unshift({ id: `att-off-${Date.now()}-${crypto.randomInt(100, 999)}`, studentCsuCode: rec.csuCode, classId: op.payload.classId || null, courseSubject: op.payload.courseSubject || 'Cours', eventType: rec.status || 'PRESENT', eventTime: now, scannedBy: `${op.payload.teacherName || 'Professeur'} (Sync Hors-ligne)`, justified: rec.status === 'PRESENT', parentNotified: rec.status !== 'PRESENT', note: rec.note || `Appel synchronisé hors-ligne (${op.payload.courseSubject || 'Cours'})` });
      }
      applied += 1;
    } else if (op.type === 'GRADES_BATCH' && Array.isArray(op.payload?.entries)) {
      for (const item of op.payload.entries) {
        if (item.score === '' || item.score === null || item.score === undefined) continue;
        store.grades.unshift({ id: `gr-off-${Date.now()}-${crypto.randomInt(100, 999)}`, studentCsuCode: item.csuCode, classId: op.payload.classId || null, teacherId: op.payload.teacherId || null, subject: op.payload.subject, coefficient: Number(op.payload.coefficient) || 1, evalType: op.payload.evalType || 'DEVOIR_1', score: Number(item.score), maxScore: Number(op.payload.maxScore) || 20, period: op.payload.period || 'Semestre 1', comment: String(item.comment || '').trim(), createdAt: op.queuedAt || new Date().toISOString() });
      }
      applied += 1;
    } else if (op.type === 'TEACHER_ATTENDANCE' && op.payload?.teacherId) {
      store.teacherAttendance.unshift({ id: `tatt-off-${Date.now()}-${crypto.randomInt(10, 99)}`, ...op.payload, createdAt: op.queuedAt || new Date().toISOString() });
      applied += 1;
    }
  }
  saveStore(store);
  res.json({ ok: true, applied });
});

app.post('/api/medical-excuse', (req, res) => {
  const store = loadStore();
  const { csuCode, facilityName, startDate, endDate } = req.body || {};
  const student = store.students.find((s) => s.csuCode.toUpperCase() === String(csuCode || '').trim().toUpperCase());
  if (!student) return res.status(404).json({ error: 'Élève introuvable.' });
  const today = new Date().toISOString().slice(0, 10);
  const certRef = `CERT-CSU-2026-${crypto.randomInt(1000, 9999)}`;
  const excuse = { id: `med-${Date.now()}`, certificateRef: certRef, studentCsuCode: student.csuCode, facilityName: String(facilityName || 'Structure conventionnée SenMutuelles').trim(), startDate: startDate || today, endDate: endDate || startDate || today, verifiedViaCsu: true, createdAt: new Date().toISOString() };
  store.medicalExcuses.unshift(excuse);
  store.attendanceLogs.unshift({ id: `att-med-${Date.now()}`, studentCsuCode: student.csuCode, classId: student.classId || null, courseSubject: 'Pont Médical CSU', eventType: 'ABSENCE_JUSTIFIEE_CSU', eventTime: new Date().toISOString(), scannedBy: `Pont médical SenMutuelles (${certRef})`, justified: true, parentNotified: true, note: `Absence justifiée automatiquement par soin CSU (${excuse.facilityName}, secret médical protégé)` });
  saveStore(store);
  res.status(201).json(excuse);
});

app.get('/api/ville-dakar/dashboard', (_req, res) => {
  const store = loadStore();
  const byCommune = {};
  for (const sch of store.schools) {
    if (!byCommune[sch.commune]) byCommune[sch.commune] = { commune: sch.commune, schools: 0, students: 0, activeCsu: 0, daaras: 0 };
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
  res.json({
    municipality: 'Ville de Dakar',
    mayor: 'Monsieur Abass Fall, Maire de la Ville de Dakar',
    partners: ['UDMSDK', 'MSDD', 'SenMutuelles / Sen-E-Carte'],
    cardUnitCostFcfa: 2000,
    totalSchools: store.schools.length,
    totalClasses: store.classes.length,
    totalTeachers: store.teachers.length,
    totalStudents,
    activeCsu,
    coverageRatePct: totalStudents > 0 ? Math.round((activeCsu / totalStudents) * 100) : 0,
    totalBudgetCardsFcfa: totalStudents * 2000,
    justifiedMedicalAbsences: store.medicalExcuses.length,
    teacherAbsencesCount: store.teacherAttendance.length,
    totalScansToday: store.attendanceLogs.length,
    communes: Object.values(byCommune),
  });
});

app.post('/api/tts', async (req, res) => {
  try {
    const { text, lang = 'wo' } = req.body || {};
    const clean = String(text || '').trim().slice(0, 400);
    if (!clean) return res.status(400).json({ error: 'Texte requis' });
    const upstream = await fetch(`${SENMUTUELLES_BASE}/api/tts?lang=${lang === 'fr' ? 'fr' : 'wo'}&text=${encodeURIComponent(clean)}`, { signal: AbortSignal.timeout(25000) });
    if (!upstream.ok) return res.status(502).json({ error: `TTS HTTP ${upstream.status}` });
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'audio/mpeg');
    res.send(buf);
  } catch {
    res.status(502).json({ error: 'Synthèse vocale indisponible' });
  }
});

const FRONTEND_DIST = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(FRONTEND_DIST)) {
  app.use(express.static(FRONTEND_DIST));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(FRONTEND_DIST, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`[SenÉcole CSU V2.5] Serveur multi-établissements démarré sur http://localhost:${PORT}`);
});
