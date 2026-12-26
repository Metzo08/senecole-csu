import { useState, useMemo, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  BookOpen,
  Calendar,
  WifiOff,
  Send,
  ClipboardList,
} from 'lucide-react';

export default function TeacherSpaceView({
  bootstrap,
  apiBase,
  isOnline,
  queueOfflineOp,
  onRefresh,
  lockedTeacherId,
  notify,
}) {
  const teachers = bootstrap?.teachers || [];
  const classes = bootstrap?.classes || [];
  const students = bootstrap?.students || [];
  const timetable = bootstrap?.timetableSlots || [];

  const [teacherId, setTeacherId] = useState(lockedTeacherId || teachers[5]?.id || teachers[0]?.id || '');
  useEffect(() => {
    if (lockedTeacherId) setTeacherId(lockedTeacherId);
  }, [lockedTeacherId]);
  const teacher = teachers.find((t) => t.id === teacherId) || teachers[0] || null;

  const teacherSlots = useMemo(
    () => timetable.filter((s) => s.teacherId === teacher?.id),
    [timetable, teacher]
  );

  const teacherClasses = useMemo(() => {
    if (!teacher) return [];
    const slotClassIds = new Set(teacherSlots.map((s) => s.classId));
    return classes.filter((c) => c.schoolId === teacher.schoolId && (slotClassIds.has(c.id) || c.mainTeacherId === teacher.id || slotClassIds.size === 0));
  }, [classes, teacher, teacherSlots]);

  const [selectedClassId, setSelectedClassId] = useState('');
  useEffect(() => {
    if (teacherClasses.length > 0 && !teacherClasses.some((c) => c.id === selectedClassId)) {
      setSelectedClassId(teacherClasses[0].id);
    }
  }, [teacherClasses, selectedClassId]);

  const activeClass = classes.find((c) => c.id === selectedClassId) || teacherClasses[0] || null;
  const classStudents = useMemo(
    () => students.filter((s) => s.classId === activeClass?.id),
    [students, activeClass]
  );

  const [subTab, setSubTab] = useState('roll'); // roll | grades | homework | schedule

  // Appel en classe mobile
  const [rollCourse, setRollCourse] = useState(teacher?.subject || 'Mathématiques');
  const [rollStatuses, setRollStatuses] = useState({});
  const [rollAlerts, setRollAlerts] = useState([]);

  useEffect(() => {
    if (teacher?.subject) setRollCourse(teacher.subject);
  }, [teacher]);

  useEffect(() => {
    const init = {};
    for (const st of classStudents) init[st.csuCode] = 'PRESENT';
    setRollStatuses(init);
  }, [classStudents]);

  // Cahier de notes numérique
  const defaultPeriod = activeClass?.cycle === 'COLLEGE' || activeClass?.cycle === 'LYCEE' ? 'Semestre 1' : 'Trimestre 1';
  const [gradeMeta, setGradeMeta] = useState({
    subject: teacher?.subject || 'Mathématiques',
    coefficient: activeClass?.cycle === 'LYCEE' ? '5' : '2',
    evalType: 'DEVOIR_1',
    period: defaultPeriod,
  });
  const [gradeInputs, setGradeInputs] = useState({});

  useEffect(() => {
    setGradeMeta((prev) => ({
      ...prev,
      subject: teacher?.subject || prev.subject,
      period: activeClass?.cycle === 'COLLEGE' || activeClass?.cycle === 'LYCEE' ? 'Semestre 1' : 'Trimestre 1',
    }));
  }, [teacher, activeClass]);

  // Cahier de texte
  const [hwForm, setHwForm] = useState({ subject: '', title: '', description: '', dueDate: '' });

  const submitClassRoll = async () => {
    if (!activeClass || classStudents.length === 0) return;
    const payload = {
      classId: activeClass.id,
      courseSubject: rollCourse || teacher?.subject || 'Cours',
      teacherName: teacher?.fullName || 'Enseignant',
      records: classStudents.map((st) => ({
        csuCode: st.csuCode,
        status: rollStatuses[st.csuCode] || 'PRESENT',
      })),
    };

    if (!isOnline) {
      queueOfflineOp('CLASS_ROLL', payload);
      notify(`Hors-ligne : appel de ${activeClass.name} sauvegardé localement pour synchronisation.`);
      return;
    }

    try {
      const res = await fetch(`${apiBase}/attendance/class-roll`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('HTTP error');
      const data = await res.json();
      setRollAlerts(data.alerts || []);
      notify(`Appel enregistré pour ${data.count} élève(s) de ${activeClass.name}.`);
      onRefresh();
    } catch {
      queueOfflineOp('CLASS_ROLL', payload);
      notify('Réseau instable : appel placé en file hors-ligne (synchronisation automatique dès retour réseau).');
    }
  };

  const submitGradeBatch = async (e) => {
    e.preventDefault();
    const entries = classStudents
      .map((st) => ({
        csuCode: st.csuCode,
        score: gradeInputs[st.csuCode]?.score,
        comment: gradeInputs[st.csuCode]?.comment || '',
      }))
      .filter((x) => x.score !== undefined && x.score !== '');

    if (entries.length === 0) {
      notify('Saisissez au moins une note avant d’enregistrer.');
      return;
    }

    const payload = {
      classId: activeClass?.id,
      teacherId: teacher?.id,
      subject: gradeMeta.subject,
      coefficient: Number(gradeMeta.coefficient) || 1,
      evalType: gradeMeta.evalType,
      period: gradeMeta.period,
      entries,
    };

    if (!isOnline) {
      queueOfflineOp('GRADES_BATCH', payload);
      setGradeInputs({});
      notify(`Hors-ligne : ${entries.length} note(s) sauvegardée(s) localement.`);
      return;
    }

    try {
      const res = await fetch(`${apiBase}/grades/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('HTTP error');
      const data = await res.json();
      setGradeInputs({});
      notify(`${data.count} note(s) publiée(s) dans le cahier de notes et les bulletins.`);
      onRefresh();
    } catch {
      queueOfflineOp('GRADES_BATCH', payload);
      setGradeInputs({});
      notify('Réseau indisponible : notes sauvegardées hors-ligne pour envoi automatique.');
    }
  };

  const submitHomework = async (e) => {
    e.preventDefault();
    if (!activeClass || !hwForm.title) return;
    try {
      const res = await fetch(`${apiBase}/homework`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolId: activeClass.schoolId,
          classId: activeClass.id,
          teacherId: teacher?.id,
          subject: hwForm.subject || teacher?.subject || 'Cours',
          title: hwForm.title,
          description: hwForm.description,
          dueDate: hwForm.dueDate,
        }),
      });
      if (!res.ok) return notify('Erreur lors de la publication du devoir.');
      setHwForm({ subject: '', title: '', description: '', dueDate: '' });
      notify('Devoir publié dans le cahier de texte des élèves et des parents.');
      onRefresh();
    } catch {
      notify('Connexion requise pour publier un nouveau devoir.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="panel">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <span className="eyebrow">Espace Enseignant &amp; Professeur · Mobile-First &amp; Hors-Ligne</span>
            <h2 className="panel-title" style={{ marginTop: 6 }}>
              Appel en classe, Cahier de notes &amp; Emploi du temps
            </h2>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {!lockedTeacherId && (
              <select
                className="select"
                style={{ width: 'auto', minWidth: 240 }}
                value={teacher?.id || ''}
                onChange={(e) => setTeacherId(e.target.value)}
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName} ({t.subject})
                  </option>
                ))}
              </select>
            )}
            <select
              className="select"
              style={{ width: 'auto', minWidth: 160 }}
              value={activeClass?.id || ''}
              onChange={(e) => setSelectedClassId(e.target.value)}
            >
              {teacherClasses.map((c) => (
                <option key={c.id} value={c.id}>
                  Classe : {c.name} ({c.room})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
          {[
            { id: 'roll', label: 'Appel en classe (Mobile)', icon: ClipboardList },
            { id: 'grades', label: 'Cahier de notes numérique', icon: BookOpen },
            { id: 'schedule', label: `Mes cours (${teacherSlots.length})`, icon: Calendar },
            { id: 'homework', label: 'Cahier de texte', icon: Send },
          ].map((b) => {
            const Icon = b.icon;
            return (
              <button
                key={b.id}
                className={`btn ${subTab === b.id ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setSubTab(b.id)}
              >
                <Icon size={15} /> {b.label}
              </button>
            );
          })}
          {!isOnline && (
            <span className="pill-badge pill-amber" style={{ marginLeft: 'auto' }}>
              <WifiOff size={13} /> Mode Hors-Ligne actif (sauvegarde locale)
            </span>
          )}
        </div>
      </div>

      {subTab === 'roll' && (
        <div className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <div>
              <h3 className="panel-title">Appel rapide · {activeClass?.name || 'Classe'}</h3>
              <p className="panel-sub">
                Touchez Présent, Retard ou Absent pour chaque élève. Fonctionne même sans connexion internet.
              </p>
            </div>
            <input
              className="input"
              style={{ width: 240 }}
              value={rollCourse}
              onChange={(e) => setRollCourse(e.target.value)}
              placeholder="Matière du cours"
            />
          </div>

          {classStudents.length === 0 ? (
            <p className="panel-sub">Aucun élève inscrit dans cette classe pour le moment.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {classStudents.map((st) => {
                const stVal = rollStatuses[st.csuCode] || 'PRESENT';
                return (
                  <div
                    key={st.csuCode}
                    className="info-box"
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}
                  >
                    <div>
                      <div style={{ fontWeight: 800 }}>
                        {st.firstName} {st.lastName}
                      </div>
                      <div style={{ fontSize: 12, color: '#64748B' }}>
                        {st.csuCode} · Parent : {st.parentName} ({st.parentPhone})
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className={`btn ${stVal === 'PRESENT' ? 'btn-emerald' : 'btn-outline'}`}
                        onClick={() => setRollStatuses({ ...rollStatuses, [st.csuCode]: 'PRESENT' })}
                      >
                        <CheckCircle2 size={15} /> Présent
                      </button>
                      <button
                        type="button"
                        className="btn"
                        style={{
                          background: stVal === 'RETARD' ? '#D97706' : '#fff',
                          color: stVal === 'RETARD' ? '#fff' : '#0D1B2A',
                          border: '1px solid #CBD5E1',
                        }}
                        onClick={() => setRollStatuses({ ...rollStatuses, [st.csuCode]: 'RETARD' })}
                      >
                        <Clock size={15} /> Retard
                      </button>
                      <button
                        type="button"
                        className="btn"
                        style={{
                          background: stVal === 'ABSENT' ? '#DC2626' : '#fff',
                          color: stVal === 'ABSENT' ? '#fff' : '#0D1B2A',
                          border: '1px solid #CBD5E1',
                        }}
                        onClick={() => setRollStatuses({ ...rollStatuses, [st.csuCode]: 'ABSENT' })}
                      >
                        <XCircle size={15} /> Absent
                      </button>
                    </div>
                  </div>
                );
              })}

              <button className="btn btn-primary" style={{ alignSelf: 'flex-start', marginTop: 6 }} onClick={submitClassRoll}>
                Valider la feuille d’appel ({classStudents.length} élèves)
              </button>
            </div>
          )}

          {rollAlerts.length > 0 && (
            <div className="info-box" style={{ marginTop: 16, borderColor: '#F59E0B', background: '#FFFBEB' }}>
              <div style={{ fontWeight: 800, marginBottom: 8 }}>Alertes WhatsApp prêtes pour les parents :</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {rollAlerts.map((al, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ fontSize: 13 }}>
                      <strong>{al.studentName}</strong> ({al.status}) — Parent : {al.parentName} ({al.parentPhone})
                    </span>
                    <a className="btn btn-emerald" href={al.whatsappUrl} target="_blank" rel="noreferrer">
                      Prévenir sur WhatsApp
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'grades' && (
        <form className="panel" onSubmit={submitGradeBatch}>
          <h3 className="panel-title">Cahier de notes numérique · {activeClass?.name}</h3>
          <p className="panel-sub" style={{ marginBottom: 14 }}>
            Saisissez les notes de devoir ou de composition pour toute la classe. Les bulletins se recalculent automatiquement.
          </p>
          <div className="grid-2" style={{ marginBottom: 16 }}>
            <div className="field">
              <label>Matière</label>
              <input
                className="input"
                value={gradeMeta.subject}
                onChange={(e) => setGradeMeta({ ...gradeMeta, subject: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Type d’évaluation</label>
              <select
                className="select"
                value={gradeMeta.evalType}
                onChange={(e) => setGradeMeta({ ...gradeMeta, evalType: e.target.value })}
              >
                <option value="DEVOIR_1">Devoir 1</option>
                <option value="DEVOIR_2">Devoir 2</option>
                <option value="COMPOSITION">Composition</option>
              </select>
            </div>
            <div className="field">
              <label>Période ({activeClass?.cycle === 'ELEMENTAIRE' ? 'Trimestres' : 'Semestres'})</label>
              <select
                className="select"
                value={gradeMeta.period}
                onChange={(e) => setGradeMeta({ ...gradeMeta, period: e.target.value })}
              >
                <option value="Trimestre 1">Trimestre 1 (Élémentaire)</option>
                <option value="Trimestre 2">Trimestre 2 (Élémentaire)</option>
                <option value="Trimestre 3">Trimestre 3 (Élémentaire)</option>
                <option value="Semestre 1">Semestre 1 (Collège / Lycée)</option>
                <option value="Semestre 2">Semestre 2 (Collège / Lycée)</option>
              </select>
            </div>
            <div className="field">
              <label>Coefficient officiel</label>
              <input
                className="input"
                type="number"
                min="1"
                max="8"
                step="0.5"
                value={gradeMeta.coefficient}
                onChange={(e) => setGradeMeta({ ...gradeMeta, coefficient: e.target.value })}
              />
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Élève</th>
                  <th>Code CMU</th>
                  <th style={{ width: 120 }}>Note / 20</th>
                  <th>Appréciation</th>
                </tr>
              </thead>
              <tbody>
                {classStudents.map((st) => (
                  <tr key={st.csuCode}>
                    <td style={{ fontWeight: 700 }}>
                      {st.firstName} {st.lastName}
                    </td>
                    <td style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12 }}>{st.csuCode}</td>
                    <td>
                      <input
                        className="input"
                        type="number"
                        min="0"
                        max="20"
                        step="0.25"
                        placeholder="ex: 15.5"
                        value={gradeInputs[st.csuCode]?.score ?? ''}
                        onChange={(e) =>
                          setGradeInputs({
                            ...gradeInputs,
                            [st.csuCode]: { ...gradeInputs[st.csuCode], score: e.target.value },
                          })
                        }
                      />
                    </td>
                    <td>
                      <input
                        className="input"
                        placeholder="Très bien, progrès..."
                        value={gradeInputs[st.csuCode]?.comment ?? ''}
                        onChange={(e) =>
                          setGradeInputs({
                            ...gradeInputs,
                            [st.csuCode]: { ...gradeInputs[st.csuCode], comment: e.target.value },
                          })
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: 14 }}>
            Enregistrer les notes de la classe
          </button>
        </form>
      )}

      {subTab === 'schedule' && (
        <div className="panel">
          <h3 className="panel-title" style={{ marginBottom: 14 }}>
            Mon emploi du temps · {teacher?.fullName}
          </h3>
          {teacherSlots.length === 0 ? (
            <p className="panel-sub">Aucun créneau attribué à cet enseignant dans l’emploi du temps.</p>
          ) : (
            <div className="grid-2">
              {teacherSlots.map((sl) => {
                const cls = classes.find((c) => c.id === sl.classId);
                return (
                  <div key={sl.id} className="info-box" style={{ borderLeft: '3px solid #065F46' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 700, color: '#065F46' }}>
                      <span>
                        {sl.day} · {sl.startTime} - {sl.endTime}
                      </span>
                      <span>{sl.room}</span>
                    </div>
                    <div style={{ fontWeight: 800, marginTop: 6 }}>{sl.subject}</div>
                    <div style={{ fontSize: 13, color: '#475569', marginTop: 2 }}>Classe : {cls?.name || sl.classId}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {subTab === 'homework' && (
        <form className="panel" onSubmit={submitHomework}>
          <h3 className="panel-title">Publier un devoir / Cahier de texte ({activeClass?.name})</h3>
          <p className="panel-sub" style={{ marginBottom: 14 }}>
            Les élèves et leurs parents voient immédiatement la leçon du jour et les exercices à rendre.
          </p>
          <div className="grid-2">
            <div className="field">
              <label>Matière</label>
              <input
                className="input"
                value={hwForm.subject || teacher?.subject || ''}
                onChange={(e) => setHwForm({ ...hwForm, subject: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Date de remise</label>
              <input
                className="input"
                type="date"
                value={hwForm.dueDate}
                onChange={(e) => setHwForm({ ...hwForm, dueDate: e.target.value })}
              />
            </div>
          </div>
          <div className="field" style={{ marginTop: 12 }}>
            <label>Titre de la séance ou du devoir</label>
            <input
              className="input"
              required
              placeholder="ex: Exercices sur les équations du second degré"
              value={hwForm.title}
              onChange={(e) => setHwForm({ ...hwForm, title: e.target.value })}
            />
          </div>
          <div className="field" style={{ marginTop: 12 }}>
            <label>Consignes détaillées</label>
            <textarea
              className="input"
              rows={3}
              placeholder="Pages, numéros d’exercices, consignes pour les parents..."
              value={hwForm.description}
              onChange={(e) => setHwForm({ ...hwForm, description: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: 14 }}>
            Publier dans le cahier de texte
          </button>
        </form>
      )}
    </div>
  );
}
