import { useState } from 'react';
import {
  Building2,
  Calendar,
  UserPlus,
  Users,
  AlertTriangle,
  FileCheck2,
  Trash2,
} from 'lucide-react';

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

export default function AdminSchoolView({
  bootstrap,
  apiBase,
  isOnline,
  queueOfflineOp,
  onRefresh,
  lockedSchoolId,
  notify,
  onStudentCreated,
}) {
  const schools = bootstrap?.schools || [];
  const classes = bootstrap?.classes || [];
  const teachers = bootstrap?.teachers || [];
  const students = bootstrap?.students || [];
  const timetableSlots = bootstrap?.timetableSlots || [];
  const teacherAttendance = bootstrap?.teacherAttendance || [];

  const [selectedSchoolId, setSelectedSchoolId] = useState(lockedSchoolId || schools[0]?.id || '');
  const effectiveSchoolId = lockedSchoolId || selectedSchoolId || schools[0]?.id || '';
  const [adminTab, setAdminTab] = useState('timetable'); // timetable | classes | teacher-att | students | medical

  const schoolClasses = classes.filter((c) => c.schoolId === effectiveSchoolId);
  const schoolTeachers = teachers.filter((t) => t.schoolId === effectiveSchoolId);
  const schoolSlots = timetableSlots.filter((sl) => sl.schoolId === effectiveSchoolId);

  const [classForm, setClassForm] = useState({ name: '', level: '', series: '', room: 'Salle 10', mainTeacherId: '' });
  const [teacherForm, setTeacherForm] = useState({ fullName: '', subject: '', phone: '' });
  const [slotForm, setSlotForm] = useState({
    classId: '',
    teacherId: '',
    day: 'Lundi',
    startTime: '08:00',
    endTime: '10:00',
    subject: '',
    room: 'Salle 10',
  });
  const [tAttForm, setTAttForm] = useState({
    teacherId: '',
    classId: '',
    slotLabel: '08:00 - 10:00',
    status: 'ABSENT',
    minutesLate: '0',
    justified: false,
    reason: '',
  });
  const [studentForm, setStudentForm] = useState({
    classId: '',
    firstName: '',
    lastName: '',
    parentName: '',
    parentPhone: '',
    bloodGroup: 'O+',
    emergencyAlert: 'Aucune allergie connue',
  });
  const [medForm, setMedForm] = useState({
    csuCode: students[0]?.csuCode || 'DKR-ELV-2026-0001',
    facilityName: 'Hôpital Général Idrissa Pouye (Grand Yoff)',
  });

  const activeSchool = schools.find((s) => s.id === effectiveSchoolId) || schools[0];

  const handleCreateClass = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${apiBase}/classes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...classForm, schoolId: effectiveSchoolId, cycle: activeSchool?.cycle }),
      });
      if (!res.ok) return notify('Erreur création de classe.');
      setClassForm({ name: '', level: '', series: '', room: 'Salle 10', mainTeacherId: '' });
      notify('Nouvelle classe ajoutée à l’établissement.');
      onRefresh();
    } catch {
      notify('Erreur réseau.');
    }
  };

  const handleCreateTeacher = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${apiBase}/teachers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...teacherForm, schoolId: effectiveSchoolId }),
      });
      const data = await res.json();
      if (!res.ok) return notify(data.error || 'Erreur ajout enseignant.');
      setTeacherForm({ fullName: '', subject: '', phone: '' });
      notify(
        data.credentials
          ? `Professeur ajouté ! Accès généré : ${data.credentials.username} / ${data.credentials.password}`
          : 'Enseignant ajouté au corps professoral.'
      );
      onRefresh();
    } catch {
      notify('Erreur réseau.');
    }
  };

  const handleCreateSlot = async (e) => {
    e.preventDefault();
    const targetClassId = slotForm.classId || schoolClasses[0]?.id;
    const targetTeacherId = slotForm.teacherId || schoolTeachers[0]?.id;
    if (!targetClassId) return notify('Créez d’abord une classe pour cet établissement.');
    try {
      const res = await fetch(`${apiBase}/timetable`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...slotForm,
          schoolId: effectiveSchoolId,
          classId: targetClassId,
          teacherId: targetTeacherId,
        }),
      });
      if (!res.ok) return notify('Erreur ajout créneau.');
      setSlotForm({ ...slotForm, subject: '' });
      notify('Créneau ajouté à l’emploi du temps numérique.');
      onRefresh();
    } catch {
      notify('Erreur réseau.');
    }
  };

  const handleDeleteSlot = async (id) => {
    try {
      await fetch(`${apiBase}/timetable/${id}`, { method: 'DELETE' });
      notify('Créneau supprimé.');
      onRefresh();
    } catch {
      notify('Erreur suppression.');
    }
  };

  const handleRecordTeacherAttendance = async (e) => {
    e.preventDefault();
    const payload = {
      schoolId: effectiveSchoolId,
      teacherId: tAttForm.teacherId || schoolTeachers[0]?.id,
      classId: tAttForm.classId || schoolClasses[0]?.id || null,
      slotLabel: tAttForm.slotLabel,
      status: tAttForm.status,
      minutesLate: Number(tAttForm.minutesLate) || 0,
      justified: tAttForm.justified,
      reason: tAttForm.reason,
      date: new Date().toISOString().slice(0, 10),
    };
    if (!isOnline) {
      queueOfflineOp('TEACHER_ATTENDANCE', payload);
      notify('Hors-ligne : absence/retard enseignant enregistré localement.');
      return;
    }
    try {
      const res = await fetch(`${apiBase}/teacher-attendance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('err');
      setTAttForm({ ...tAttForm, reason: '', minutesLate: '0' });
      notify('Assiduité enseignant enregistrée au registre de la direction.');
      onRefresh();
    } catch {
      queueOfflineOp('TEACHER_ATTENDANCE', payload);
      notify('Réseau indisponible : enregistré en file hors-ligne.');
    }
  };

  const handleCreateStudent = async (e) => {
    e.preventDefault();
    const cls = schoolClasses.find((c) => c.id === (studentForm.classId || schoolClasses[0]?.id));
    try {
      const res = await fetch(`${apiBase}/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...studentForm,
          schoolId: effectiveSchoolId,
          classId: cls?.id || null,
          className: cls?.name || 'CM2 A',
        }),
      });
      const data = await res.json();
      if (!res.ok) return notify(data.error || 'Erreur inscription.');
      setStudentForm({ ...studentForm, firstName: '', lastName: '', parentName: '', parentPhone: '' });
      const credsMsg = data.credentials
        ? ` | Accès Élève: ${data.credentials.student.username} (${data.credentials.student.password}) · Parent: ${data.credentials.parent.username} (${data.credentials.parent.password})`
        : '';
      notify(`Élève inscrit (${data.student.csuCode})${credsMsg}`);
      onStudentCreated?.(data.student.csuCode);
      onRefresh();
    } catch {
      notify('Erreur réseau.');
    }
  };

  const handleMedicalExcuse = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${apiBase}/medical-excuse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(medForm),
      });
      const data = await res.json();
      if (!res.ok) return notify(data.error || 'Erreur justificatif');
      notify(`Absence justifiée (${data.certificateRef}) sans exposition de pathologie.`);
      onRefresh();
    } catch {
      notify('Erreur pont médical CSU.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <span className="eyebrow">Administration &amp; Vie Scolaire · Multi-Établissements</span>
            <h2 className="panel-title" style={{ marginTop: 6 }}>
              Classes, Emplois du temps, Professeurs &amp; Pont CSU
            </h2>
          </div>
          {!lockedSchoolId && (
            <select
              className="select"
              style={{ width: 'auto', minWidth: 300 }}
              value={effectiveSchoolId}
              onChange={(e) => setSelectedSchoolId(e.target.value)}
            >
              {schools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.cycle})
                </option>
              ))}
            </select>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
          {[
            { id: 'timetable', label: 'Emploi du temps', icon: Calendar },
            { id: 'classes', label: 'Classes & Professeurs', icon: Building2 },
            { id: 'teacher-att', label: 'Absences / Retards Profs', icon: AlertTriangle },
            { id: 'students', label: 'Inscrire Élève (CMU)', icon: UserPlus },
            { id: 'medical', label: 'Pont Médical CSU', icon: FileCheck2 },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                className={`btn ${adminTab === t.id ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setAdminTab(t.id)}
              >
                <Icon size={15} /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {adminTab === 'timetable' && (
        <div className="grid-2">
          <form className="panel" onSubmit={handleCreateSlot}>
            <h3 className="panel-title">Définir un créneau d’emploi du temps</h3>
            <p className="panel-sub" style={{ marginBottom: 14 }}>
              Visible immédiatement sur le profil numérique de l’élève, de ses parents et du professeur.
            </p>
            <div className="grid-2">
              <div className="field">
                <label>Classe</label>
                <select
                  className="select"
                  value={slotForm.classId || schoolClasses[0]?.id || ''}
                  onChange={(e) => setSlotForm({ ...slotForm, classId: e.target.value })}
                >
                  {schoolClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.room})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Jour</label>
                <select
                  className="select"
                  value={slotForm.day}
                  onChange={(e) => setSlotForm({ ...slotForm, day: e.target.value })}
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Heure début</label>
                <input
                  className="input"
                  value={slotForm.startTime}
                  onChange={(e) => setSlotForm({ ...slotForm, startTime: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Heure fin</label>
                <input
                  className="input"
                  value={slotForm.endTime}
                  onChange={(e) => setSlotForm({ ...slotForm, endTime: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Matière</label>
                <input
                  className="input"
                  required
                  placeholder="ex: Mathématiques"
                  value={slotForm.subject}
                  onChange={(e) => setSlotForm({ ...slotForm, subject: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Salle</label>
                <input
                  className="input"
                  value={slotForm.room}
                  onChange={(e) => setSlotForm({ ...slotForm, room: e.target.value })}
                />
              </div>
            </div>
            <div className="field" style={{ marginTop: 12 }}>
              <label>Enseignant / Professeur</label>
              <select
                className="select"
                value={slotForm.teacherId || schoolTeachers[0]?.id || ''}
                onChange={(e) => setSlotForm({ ...slotForm, teacherId: e.target.value })}
              >
                {schoolTeachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName} ({t.subject})
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop: 14 }}>
              Ajouter à l’emploi du temps
            </button>
          </form>

          <div className="panel">
            <h3 className="panel-title" style={{ marginBottom: 12 }}>
              Créneaux actifs · {activeSchool?.name}
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 440, overflowY: 'auto' }}>
              {schoolSlots.map((sl) => {
                const cls = classes.find((c) => c.id === sl.classId);
                const tch = teachers.find((t) => t.id === sl.teacherId);
                return (
                  <div
                    key={sl.id}
                    className="info-box"
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
                  >
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#1E3A8A' }}>
                        {sl.day} · {sl.startTime}-{sl.endTime} · {cls?.name} ({sl.room})
                      </div>
                      <div style={{ fontWeight: 800, marginTop: 2 }}>{sl.subject}</div>
                      <div style={{ fontSize: 12, color: '#64748B' }}>{tch?.fullName || 'Enseignant'}</div>
                    </div>
                    <button className="btn btn-outline" onClick={() => handleDeleteSlot(sl.id)} title="Supprimer">
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {adminTab === 'classes' && (
        <div className="grid-2">
          <form className="panel" onSubmit={handleCreateClass}>
            <h3 className="panel-title">Créer une nouvelle classe</h3>
            <p className="panel-sub" style={{ marginBottom: 14 }}>
              Cycle automatique de l’établissement : <strong>{activeSchool?.cycle}</strong>
            </p>
            <div className="grid-2">
              <div className="field">
                <label>Nom de la classe</label>
                <input
                  className="input"
                  required
                  placeholder="ex: 1re L2 A, 4e B, CM2 B"
                  value={classForm.name}
                  onChange={(e) => setClassForm({ ...classForm, name: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Salle principale</label>
                <input
                  className="input"
                  value={classForm.room}
                  onChange={(e) => setClassForm({ ...classForm, room: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Niveau</label>
                <input
                  className="input"
                  placeholder="ex: Première, 4e, CM2"
                  value={classForm.level}
                  onChange={(e) => setClassForm({ ...classForm, level: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Série (Lycée)</label>
                <input
                  className="input"
                  placeholder="ex: S2, L2, S1, G"
                  value={classForm.series}
                  onChange={(e) => setClassForm({ ...classForm, series: e.target.value })}
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop: 14 }}>
              Créer la classe
            </button>

            <div style={{ marginTop: 18, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {schoolClasses.map((c) => (
                <span key={c.id} className="pill-badge pill-blue">
                  {c.name} · {c.room}
                </span>
              ))}
            </div>
          </form>

          <form className="panel" onSubmit={handleCreateTeacher}>
            <h3 className="panel-title">Ajouter un professeur / instituteur</h3>
            <div className="field" style={{ marginTop: 12 }}>
              <label>Nom complet</label>
              <input
                className="input"
                required
                placeholder="ex: M. Moussa Diop"
                value={teacherForm.fullName}
                onChange={(e) => setTeacherForm({ ...teacherForm, fullName: e.target.value })}
              />
            </div>
            <div className="grid-2" style={{ marginTop: 12 }}>
              <div className="field">
                <label>Matière / Spécialité</label>
                <input
                  className="input"
                  required
                  placeholder="ex: Anglais, SVT, Instituteur"
                  value={teacherForm.subject}
                  onChange={(e) => setTeacherForm({ ...teacherForm, subject: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Téléphone</label>
                <input
                  className="input"
                  placeholder="77 000 00 00"
                  value={teacherForm.phone}
                  onChange={(e) => setTeacherForm({ ...teacherForm, phone: e.target.value })}
                />
              </div>
            </div>
            <button type="submit" className="btn btn-emerald" style={{ marginTop: 14 }}>
              <Users size={15} /> Enregistrer l’enseignant
            </button>

            <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {schoolTeachers.map((t) => (
                <div key={t.id} className="info-box" style={{ padding: '8px 12px', fontSize: 13 }}>
                  <strong>{t.fullName}</strong> · {t.subject} ({t.phone})
                </div>
              ))}
            </div>
          </form>
        </div>
      )}

      {adminTab === 'teacher-att' && (
        <div className="grid-2">
          <form className="panel" onSubmit={handleRecordTeacherAttendance}>
            <h3 className="panel-title">Enregistrer une absence ou un retard enseignant</h3>
            <p className="panel-sub" style={{ marginBottom: 14 }}>
              Suivi rigoureux de la présence du corps professoral par la direction et le censeur.
            </p>
            <div className="grid-2">
              <div className="field">
                <label>Enseignant concerné</label>
                <select
                  className="select"
                  value={tAttForm.teacherId || schoolTeachers[0]?.id || ''}
                  onChange={(e) => setTAttForm({ ...tAttForm, teacherId: e.target.value })}
                >
                  {schoolTeachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName} ({t.subject})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Classe impactée</label>
                <select
                  className="select"
                  value={tAttForm.classId || schoolClasses[0]?.id || ''}
                  onChange={(e) => setTAttForm({ ...tAttForm, classId: e.target.value })}
                >
                  {schoolClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Statut</label>
                <select
                  className="select"
                  value={tAttForm.status}
                  onChange={(e) => setTAttForm({ ...tAttForm, status: e.target.value })}
                >
                  <option value="ABSENT">Absence</option>
                  <option value="RETARD">Retard</option>
                </select>
              </div>
              <div className="field">
                <label>Créneau horaire</label>
                <input
                  className="input"
                  value={tAttForm.slotLabel}
                  onChange={(e) => setTAttForm({ ...tAttForm, slotLabel: e.target.value })}
                />
              </div>
            </div>
            {tAttForm.status === 'RETARD' && (
              <div className="field" style={{ marginTop: 12 }}>
                <label>Durée du retard (minutes)</label>
                <input
                  className="input"
                  type="number"
                  min="1"
                  value={tAttForm.minutesLate}
                  onChange={(e) => setTAttForm({ ...tAttForm, minutesLate: e.target.value })}
                />
              </div>
            )}
            <div className="field" style={{ marginTop: 12 }}>
              <label>Motif / Observation</label>
              <input
                className="input"
                placeholder="ex: Mission jury examen, retard transport, motif médical..."
                value={tAttForm.reason}
                onChange={(e) => setTAttForm({ ...tAttForm, reason: e.target.value })}
              />
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, fontSize: 13 }}>
              <input
                type="checkbox"
                checked={tAttForm.justified}
                onChange={(e) => setTAttForm({ ...tAttForm, justified: e.target.checked })}
              />
              Justifié auprès de la direction
            </label>
            <button type="submit" className="btn btn-primary" style={{ marginTop: 14 }}>
              Enregistrer au registre du personnel
            </button>
          </form>

          <div className="panel">
            <h3 className="panel-title" style={{ marginBottom: 12 }}>
              Registre d’assiduité des enseignants
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {teacherAttendance.map((rec) => {
                const tch = teachers.find((t) => t.id === rec.teacherId);
                const cls = classes.find((c) => c.id === rec.classId);
                return (
                  <div key={rec.id} className="info-box">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <strong>{tch?.fullName || 'Enseignant'}</strong>
                      <span className={`pill-badge ${rec.status === 'RETARD' ? 'pill-amber' : 'pill-red'}`}>
                        {rec.status === 'RETARD' ? `Retard ${rec.minutesLate} min` : 'Absent'}
                      </span>
                    </div>
                    <div style={{ fontSize: 12.5, color: '#475569', marginTop: 4 }}>
                      {rec.date} · {rec.slotLabel} · Classe : {cls?.name || 'N/A'} ·{' '}
                      {rec.justified ? 'Justifié' : 'Non justifié'}
                    </div>
                    {rec.reason && <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 3 }}>{rec.reason}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {adminTab === 'students' && (
        <form className="panel" onSubmit={handleCreateStudent}>
          <h3 className="panel-title">Inscrire un élève &amp; générer sa carte CMU-Élèves (2 000 FCFA)</h3>
          <div className="grid-2" style={{ marginTop: 14 }}>
            <div className="field">
              <label>Classe d’affectation</label>
              <select
                className="select"
                value={studentForm.classId || schoolClasses[0]?.id || ''}
                onChange={(e) => setStudentForm({ ...studentForm, classId: e.target.value })}
              >
                {schoolClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.cycle})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Groupe sanguin</label>
              <input
                className="input"
                value={studentForm.bloodGroup}
                onChange={(e) => setStudentForm({ ...studentForm, bloodGroup: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Prénom de l’élève</label>
              <input
                className="input"
                required
                value={studentForm.firstName}
                onChange={(e) => setStudentForm({ ...studentForm, firstName: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Nom de l’élève</label>
              <input
                className="input"
                required
                value={studentForm.lastName}
                onChange={(e) => setStudentForm({ ...studentForm, lastName: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Nom du parent / tuteur</label>
              <input
                className="input"
                required
                value={studentForm.parentName}
                onChange={(e) => setStudentForm({ ...studentForm, parentName: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Téléphone WhatsApp du parent</label>
              <input
                className="input"
                required
                placeholder="77 000 00 00"
                value={studentForm.parentPhone}
                onChange={(e) => setStudentForm({ ...studentForm, parentPhone: e.target.value })}
              />
            </div>
          </div>
          <div className="field" style={{ marginTop: 12 }}>
            <label>Alerte médicale vitale (allergie / traitement)</label>
            <input
              className="input"
              value={studentForm.emergencyAlert}
              onChange={(e) => setStudentForm({ ...studentForm, emergencyAlert: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-emerald" style={{ marginTop: 14 }}>
            <UserPlus size={15} /> Créer le profil élève &amp; la carte Double QR
          </button>
        </form>
      )}

      {adminTab === 'medical' && (
        <form className="panel" onSubmit={handleMedicalExcuse}>
          <h3 className="panel-title">Pont Médical SenMutuelles : Justificatif d’absence CSU</h3>
          <p className="panel-sub" style={{ marginBottom: 14 }}>
            Lorsqu’un élève consulte dans une structure agréée avec sa carte CMU-Élèves, l’absence est justifiée sans jamais exposer la pathologie (Loi CDP 2008-12).
          </p>
          <div className="grid-2">
            <div className="field">
              <label>Élève concerné</label>
              <select
                className="select"
                value={medForm.csuCode}
                onChange={(e) => setMedForm({ ...medForm, csuCode: e.target.value })}
              >
                {students.map((st) => (
                  <option key={st.csuCode} value={st.csuCode}>
                    {st.firstName} {st.lastName} ({st.className})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Structure sanitaire agréée</label>
              <input
                className="input"
                required
                value={medForm.facilityName}
                onChange={(e) => setMedForm({ ...medForm, facilityName: e.target.value })}
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: 14 }}>
            <FileCheck2 size={15} /> Émettre le justificatif CSU vérifié
          </button>
        </form>
      )}
    </div>
  );
}
