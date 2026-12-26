# CAHIER DES CHARGES FONCTIONNEL ET TECHNIQUE — SENÉCOLE CSU V2

**Projet** : SenÉcole CSU — Plateforme Souveraine de Gestion Scolaire (Élémentaire, Moyen/Collège, Lycée & Daaras Modernes) interconnectée à la Carte CMU-Élèves (2 000 FCFA)  
**Maîtrise d'œuvre** : SEN-E-AGENCE / SEN-E-CARTE (Direction Technique : Ahmed Tall · Direction de Production : Ngoné Cissé)  
**Partenaires institutionnels** : Ville de Dakar (Maire Abass Fall), UDMSDK, MSDD, SenMutuelles (`https://senmutuelles.cloud`)  
**Dépôt officiel** : `https://github.com/Metzo08/senecole-csu`  
**Base de données cible** : PostgreSQL 17 (`senecole-csu_db`, utilisateur `postgres`)  
**Date** : 26 décembre 2026 · **Version** : 2.0

---

## 1. Vision et Conservation de l'Existant (Socle V1)

La version 1 de SenÉcole CSU a posé un socle unique au Sénégal, intégralement conservé et enrichi dans la version 2 :
1. **Carte physique PVC Double QR (2 000 FCFA/an)** : Recto scolaire (identité, établissement, classe, parent) et Verso sanitaire CMU-Élèves (couverture 80 % à 100 % soins, 50 % pharmacie, groupe sanguin, alerte allergie vitale, lien direct SenMutuelles).
2. **Pointage portail QR & Alertes WhatsApp** : Enregistrement instantané des entrées, sorties et absences avec message WhatsApp prêt à envoyer aux parents.
3. **Pont médical CSU -> Absence scolaire justifiée** : Une consultation dans une structure agréée SenMutuelles génère un justificatif vérifié (`CERT-CSU-...`) sans jamais exposer la pathologie à l'école (respect strict du secret médical et de la Loi CDP 2008-12).
4. **Espace Parent bilingue (Français & Voix Wolof de Dakar)** : Synthèse vocale MP3 32 kbps légère, adaptée aux connexions mobiles faibles et aux parents non-lettrés.
5. **Tableau de bord consolidé Ville de Dakar** : Pilotage en temps réel par commune (écoles, élèves, taux de couverture CSU, budget cartes).

La **version 2** transforme SenÉcole CSU en un **logiciel complet de gestion d'établissement (ENT & Vie Scolaire)** utilisable au quotidien par toute école élémentaire, tout collège (CEM), tout lycée ou daara moderne du Sénégal, y compris **en mode hors-ligne (PWA Offline-First)**.

---

## 2. Architecture Pédagogique Officielle du Sénégal (3 Cycles)

La plateforme s'adapte automatiquement au cycle de chaque établissement et de chaque classe :

| Cycle | Niveaux couverts | Découpage officiel | Évaluations & Barème | Spécificités |
|---|---|---|---|---|
| **Élémentaire** | CI, CP, CE1, CE2, CM1, CM2 | **3 Trimestres** (T1, T2, T3) | Compositions trimestrielles, notes sur 10 ou 20, moyenne générale sur 10 ou 20 | Instituteur titulaire, domaines (Langue & Communication, Mathématiques, Éveil/IST, Éducation civique) |
| **Moyen (Collège / CEM)** | 6e, 5e, 4e, 3e | **2 Semestres** (S1, S2) | Devoir 1 + Devoir 2 + Composition par matière, coefficients officiels | Professeurs par matière, salle attribuée, préparation BFEM |
| **Lycée** | 2nde, 1re, Terminale (Séries L1, L2, S1, S2, G/STEG) | **2 Semestres** (S1, S2) | Devoir 1 + Devoir 2 + Composition, coefficients pondérés par série (ex. Tle S2 : Maths coeff 5, PC coeff 6, SVT coeff 6) | Professeurs spécialisés, orientation séries, préparation BAC |

---

## 3. Modules Fonctionnels et Espaces Utilisateurs

### 3.1 Espace Administration & Vie Scolaire (Direction / Censeur / Surveillant Général)
- **Gestion multi-établissements** : Paramétrage du cycle (Élémentaire, Collège, Lycée, Daara moderne), commune, directeur/proviseur.
- **Création et gestion des classes** : Niveau, série, nom de classe (ex. `CM2 A`, `3e A`, `Tle S2 A`), salle principale, capacité, professeur principal / instituteur titulaire.
- **Gestion du corps enseignant** : Répertoire des professeurs et instituteurs, matières enseignées, téléphone, statut.
- **Éditeur d'emploi du temps numérique** : Chaque établissement crée librement son emploi du temps par classe :
  - Jour de la semaine (Lundi à Samedi)
  - Créneau horaire (ex. `08h00 - 10h00`, `10h15 - 12h15`, `15h00 - 17h00`)
  - Classe, Matière, Enseignant, Salle de cours (ex. `Salle 14`, `Labo PC`).
- **Suivi d'assiduité des Enseignants / Professeurs** : L'administration enregistre les **absences** et **retards** des enseignants (date, créneau, classe impactée, motif, statut justifié/non justifié) pour le pilotage des heures perdues et rattrapages.
- **Suivi d'assiduité des Élèves** : Centralisation des appels en classe, pointages portail, retards et justificatifs médicaux CSU.

### 3.2 Espace Enseignant / Professeur (Conçu Mobile-First)
- **Mes classes et mon emploi du temps** : Vue immédiate des classes attribuées et des cours du jour/de la semaine (heure, classe, matière, salle).
- **Appel en classe rapide (Mobile & Hors-ligne)** :
  - Sélection du cours ou de la classe -> liste de tous les élèves avec boutons rapides **Présent**, **Absent**, **Retard**.
  - Enregistrement groupé en un clic ; alerte immédiate pour l'administration et les parents des élèves absents ou en retard.
- **Cahier de notes numérique** :
  - Sélection de la classe, de la matière, de la période (Trimestre 1/2/3 pour l'Élémentaire, Semestre 1/2 pour Collège/Lycée) et du type d'évaluation (**Devoir 1**, **Devoir 2**, **Composition**).
  - Saisie directe des notes et appréciations pour chaque élève de la classe avec calcul instantané de la moyenne et du coefficient.
- **Cahier de texte numérique (Valeur ajoutée)** : Consignation rapide du chapitre traité et des devoirs à la maison, visibles instantanément par l'élève et ses parents.

### 3.3 Profil Élève Complet (Accessible via Double QR Scolaire ou Recherche)
- **Identité & Carte Double QR** : Profil scolaire complet + accès direct à la couverture sanitaire CMU-Élèves.
- **Mon emploi du temps numérique** : Grille claire jour par jour indiquant pour chaque cours l'heure, la matière, le nom du professeur et la salle exacte.
- **Mes notes & Compositions** : Détail par matière (Devoir 1, Devoir 2, Composition, Coefficient, Moyenne pondérée) adapté au cycle (Élémentaire / Collège / Lycée).
- **Bulletin de notes officiel (Imprimable PDF avec QR anti-fraude)** :
  - Calcul automatique de la moyenne générale pondérée, du rang dans la classe, du total des points et coefficients, et de la mention (Félicitations >= 16, Encouragements >= 14, Tableau d'honneur >= 12, Passable >= 10, Insuffisant < 10).
  - Bilan des absences et retards sur la période.
  - Bouton d'impression propre avec QR code de vérification d'authenticité.
- **Mes absences et retards** : Historique horodaté (portail, appel en classe, justificatifs CSU).
- **Devoirs & Cahier de texte** : Travaux à faire publiés par les professeurs.

### 3.4 Espace Parents (Bilingue Français & Voix Wolof de Dakar)
- Consultation en temps réel de tout le dossier de l'enfant : **notes, bulletin, emploi du temps, absences/retards, devoirs à la maison et statut CMU-Élèves**.
- Bouton d'écoute vocale en **Wolof de Dakar** et en **Français** résumant la moyenne, les absences récentes et la couverture santé.
- Lien WhatsApp direct avec l'établissement.

### 3.5 Mode Hors-Ligne Natif (PWA Offline-First)
Indispensable dans les zones à faible couverture réseau ou lors des coupures de données mobiles :
- **Installation comme application mobile (PWA)** : `manifest.webmanifest` + Service Worker (`sw.js`) mettant en cache l'interface complète et les dernières données chargées (`localStorage` / cache navigateur).
- **File d'attente hors-ligne (Sync Queue)** : Un professeur peut faire **l'appel en classe** ou **saisir des notes** sans connexion internet. Les opérations sont stockées localement avec un compteur visible (*"X actions en attente de synchronisation"*) et automatiquement transmises au serveur dès le retour du réseau (ou en un clic sur *Synchroniser*).

---

## 4. Suggestions d'Amélioration à Forte Valeur Ajoutée (Différenciateurs Sénégal & Afrique)

1. **Bulletin officiel à QR code anti-fraude** : Chaque bulletin imprimé porte le code QR unique de l'élève permettant à un parent, une université ou une inspection de vérifier instantanément son authenticité.
2. **Cahier de texte numérique partagé** : Réduit l'échec scolaire en permettant aux parents (et aux répétiteurs à la maison) de savoir exactement ce qui a été fait en classe et quels devoirs sont demandés.
3. **Comptabilité simplifiée des absences enseignants** : Permet aux proviseurs et à l'Inspection d'Académie de mesurer les heures de cours effectivement assurées et de planifier les rattrapages avant le BFEM et le BAC.
4. **Pont natif Mobile Money (Wave / Orange Money) prêt à activer** : Permettra aux établissements privés et aux APE d'encaisser la carte CMU-Élèves (2 000 FCFA) et les mensualités scolaires avec reçu numérique automatique.
5. **Résilience 2G/3G et Offline-First** : Poids léger (< 100 Ko compressé), audio Wolof 32 kbps et file d'attente hors-ligne pour fonctionner aussi bien à Dakar Plateau qu'en zone rurale.

---

## 5. Architecture Technique & Modèle de Données (PostgreSQL 17)

- **Base de données** : PostgreSQL 17 (`senecole-csu_db`, utilisateur `postgres`) + schéma relationnel complet dans `backend/schema.sql` :
  - `schools`, `classes`, `teachers`, `students`, `timetable_slots`, `grades`, `attendance_logs`, `teacher_attendance`, `homework_logs`, `medical_excuses`.
- **Backend** : Node.js / Express (`backend/server.js`), API REST complète avec prise en charge transparente de PostgreSQL 17 (`pg` si `DATABASE_URL` est défini) et persistance JSON locale sécurisée en secours.
- **Frontend** : React + Vite + Lucide + QRCode + PWA (`manifest.webmanifest` & `sw.js`) avec moteur de file d'attente hors-ligne.
- **Direction Artistique** : Charte éditoriale souveraine *SenÉcole CSU* (albâtre `#FAF9F6`, encre `#0D1B2A`, émeraude `#065F46`, cobalt `#1E3A8A`, typographies Plus Jakarta Sans / Inter / JetBrains Mono).

---

## 6. Répartition de l'Équipe Projet (Sous la Direction de Ngoné Cissé)

- **Ngoné Cissé** (`sene-agency-director`) : Coordination générale et recette fonctionnelle.
- **Alioune Badara** (`sene-database-engineer`) : Extension du schéma PostgreSQL 17 (`classes`, `teachers`, `timetable_slots`, `teacher_attendance`, `homework_logs`, `grades` pondérées par cycle).
- **Cheikh Ndiaye** (`sene-backend-dev`) : Développement des endpoints REST Vie Scolaire, Emplois du temps, Cahier de notes, Appel en classe groupé, Bulletin calculé et Assiduité enseignants.
- **Aïda Mbaye & Nfally Sarr** (`sene-frontend-dev` / `sene-art-director`) : Intégration harmonieuse des nouveaux espaces (Administration/Vie Scolaire, Espace Professeur Mobile, Profil & Bulletin Élève) dans le design éditorial moderne + mode PWA Hors-ligne.
- **Malick Guèye & Fatou Sène** (`sene-devops` / `sene-qa`) : Compilation, déploiement sur le VPS `https://senmutuelles.cloud/senecole/`, tests API et vérification en direct.
