import { useState, useEffect, useCallback } from 'react';
import QRCode from 'qrcode';
import {
  Calendar,
  BookOpen,
  Award,
  Clock,
  Printer,
  ShieldCheck,
  AlertTriangle,
  FileText,
  GraduationCap,
} from 'lucide-react';

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

export default function StudentProfileView({ bootstrap, apiBase, initialCode, lockedStudentCode, notify }) {
  const students = bootstrap?.students || [];
  const [selectedCode, setSelectedCode] = useState(lockedStudentCode || initialCode || students[0]?.csuCode || 'DKR-ELV-2026-0006');
  const [period, setPeriod] = useState('');
  const [profile, setProfile] = useState(null);
  const [qrUrl, setQrUrl] = useState('');
  const [subView, setSubView] = useState('bulletin');

  useEffect(() => {
    if (lockedStudentCode) setSelectedCode(lockedStudentCode);
  }, [lockedStudentCode]);

  const loadProfile = useCallback(
    async (code, per) => {
      if (!code) return;
      try {
        const q = per ? `?period=${encodeURIComponent(per)}` : '';
        const res = await fetch(`${apiBase}/students/${encodeURIComponent(code)}/bulletin${q}`);
        if (res.ok) {
          const data = await res.json();
          setProfile(data);
          if (!per && data.bulletin?.period) setPeriod(data.bulletin.period);
          const qr = await QRCode.toDataURL(
            data.dualQr?.sanitaryUrl || `https://senmutuelles.cloud/#/verify/${code}`,
            { width: 120, margin: 1 }
          );
          setQrUrl(qr);
          return;
        }
      } catch {
        // Fallback hors-ligne depuis bootstrap en cache
      }
      if (bootstrap) {
        const st = bootstrap.students?.find((s) => s.csuCode === code);
        if (!st) return;
        const school = bootstrap.schools?.find((s) => s.id === st.schoolId) || null;
        const classInfo = bootstrap.classes?.find((c) => c.id === st.classId) || null;
        const timetable = (bootstrap.timetableSlots || [])
          .filter((sl) => sl.classId === st.classId)
          .map((sl) => ({
            ...sl,
            teacherName: bootstrap.teachers?.find((t) => t.id === sl.teacherId)?.fullName || 'Enseignant',
          }));
        const grades = (bootstrap.grades || []).filter((g) => g.studentCsuCode === st.csuCode);
        const attendance = (bootstrap.attendanceLogs || []).filter((a) => a.studentCsuCode === st.csuCode);
        const homework = (bootstrap.homeworkLogs || []).filter((h) => h.classId === st.classId);
        const avg =
          grades.length > 0
            ? Math.round((grades.reduce((s, g) => s + Number(g.score || 0), 0) / grades.length) * 100) / 100
            : null;
        setProfile({
          student: st,
          school,
          classInfo,
          timetable,
          homework,
          grades,
          attendance,
          bulletin: {
            period: per || (classInfo?.cycle === 'LYCEE' || classInfo?.cycle === 'COLLEGE' ? 'Semestre 1' : 'Trimestre 1'),
            cycle: classInfo?.cycle || 'ELEMENTAIRE',
            subjects: grades.map((g) => ({
              subject: g.subject,
              coefficient: g.coefficient || 1,
              devoir1: g.evalType === 'DEVOIR_1' ? g.score : null,
              devoir2: g.evalType === 'DEVOIR_2' ? g.score : null,
              composition: g.evalType === 'COMPOSITION' ? g.score : null,
              moyenne: g.score,
              points: Number(g.score) * Number(g.coefficient || 1),
              comment: g.comment || '',
            })),
            totalCoefficients: grades.reduce((s, g) => s + Number(g.coefficient || 1), 0),
            totalPoints: grades.reduce((s, g) => s + Number(g.score) * Number(g.coefficient || 1), 0),
            average: avg,
            mention: avg >= 14 ? 'Encouragements' : avg >= 10 ? 'Passable' : 'En cours',
            rank: 1,
            classSize: 1,
            absencesUnjustified: attendance.filter((a) => a.eventType === 'ABSENT' && !a.justified).length,
            absencesJustified: attendance.filter((a) => a.eventType === 'ABSENCE_JUSTIFIEE_CSU').length,
            retards: attendance.filter((a) => a.eventType === 'RETARD').length,
          },
        });
      }
    },
    [apiBase, bootstrap]
  );

  useEffect(() => {
    loadProfile(selectedCode, period);
  }, [selectedCode, period, loadProfile]);

  const cycle = profile?.bulletin?.cycle || 'ELEMENTAIRE';
  const periodOptions =
    cycle === 'COLLEGE' || cycle === 'LYCEE'
      ? ['Semestre 1', 'Semestre 2', 'ALL']
      : ['Trimestre 1', 'Trimestre 2', 'Trimestre 3', 'ALL'];

  const printBulletin = () => {
    if (!profile) return;
    const { student, school, bulletin } = profile;
    const rowsHtml = (bulletin.subjects || [])
      .map(
        (r) => `<tr>
          <td style="padding:8px;border:1px solid #d1d5db;font-weight:600">${r.subject}</td>
          <td style="padding:8px;border:1px solid #d1d5db;text-align:center">${r.coefficient}</td>
          <td style="padding:8px;border:1px solid #d1d5db;text-align:center">${r.devoir1 ?? '-'}</td>
          <td style="padding:8px;border:1px solid #d1d5db;text-align:center">${r.devoir2 ?? '-'}</td>
          <td style="padding:8px;border:1px solid #d1d5db;text-align:center">${r.composition ?? '-'}</td>
          <td style="padding:8px;border:1px solid #d1d5db;text-align:center;font-weight:700">${r.moyenne} / 20</td>
          <td style="padding:8px;border:1px solid #d1d5db;text-align:center">${r.points}</td>
          <td style="padding:8px;border:1px solid #d1d5db">${r.comment}</td>
        </tr>`
      )
      .join('');

    const win = window.open('', '_blank', 'width=920,height=720');
    if (!win) {
      notify?.('Autorisez les fenêtres pop-up pour imprimer le bulletin.');
      return;
    }
    win.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"/><title>Bulletin ${student.firstName} ${student.lastName}</title></head>
      <body style="font-family:Inter,Arial,sans-serif;padding:32px;color:#0d1b2a;background:#fff">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #065f46;padding-bottom:14px;margin-bottom:18px">
          <div>
            <div style="font-size:11px;font-weight:700;letter-spacing:.08em;color:#065f46">RÉPUBLIQUE DU SÉNÉGAL · MINISTÈRE DE L'ÉDUCATION NATIONALE · VILLE DE DAKAR</div>
            <h1 style="margin:6px 0 2px;font-size:20px">${school?.name || 'Établissement SenÉcole CSU'}</h1>
            <div style="font-size:12px;color:#475569">${school?.commune || 'Dakar'} · Tél. : ${school?.phone || ''} · Directeur/Proviseur : ${school?.directorName || ''}</div>
          </div>
          <div style="text-align:center">
            ${qrUrl ? `<img src="${qrUrl}" width="78" height="78" />` : ''}
            <div style="font-size:9px;font-weight:700;color:#065f46">QR ANTI-FRAUDE CSU</div>
          </div>
        </div>
        <h2 style="text-align:center;margin:10px 0 18px;font-size:16px;text-transform:uppercase;letter-spacing:.06em">Bulletin de Notes Officiel (${bulletin.period})</h2>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;background:#f8fafc;padding:12px 16px;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:18px;font-size:13px">
          <div><strong>Élève :</strong> ${student.firstName} ${student.lastName}<br/><strong>Classe :</strong> ${student.className} (${bulletin.cycle})</div>
          <div><strong>Identifiant CMU-Élèves :</strong> ${student.csuCode}<br/><strong>Parent :</strong> ${student.parentName} (${student.parentPhone})</div>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:12.5px">
          <thead>
            <tr style="background:#0d1b2a;color:#fff">
              <th style="padding:8px;text-align:left">Matière</th>
              <th style="padding:8px">Coeff</th>
              <th style="padding:8px">Dev 1</th>
              <th style="padding:8px">Dev 2</th>
              <th style="padding:8px">Comp.</th>
              <th style="padding:8px">Moyenne</th>
              <th style="padding:8px">Points</th>
              <th style="padding:8px;text-align:left">Appréciation</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:18px;font-size:13px">
          <div style="padding:12px;border:1px solid #cbd5e1;border-radius:8px"><strong>Moyenne Générale :</strong><div style="font-size:20px;font-weight:800;color:#065f46;margin-top:4px">${bulletin.average ?? '--'} / 20</div></div>
          <div style="padding:12px;border:1px solid #cbd5e1;border-radius:8px"><strong>Rang &amp; Décision :</strong><div style="font-weight:700;margin-top:4px">${bulletin.rank}e / ${bulletin.classSize} · ${bulletin.mention}</div></div>
          <div style="padding:12px;border:1px solid #cbd5e1;border-radius:8px"><strong>Assiduité :</strong><div style="margin-top:4px">${bulletin.absencesUnjustified} abs. non just. · ${bulletin.absencesJustified} just. CSU · ${bulletin.retards} retard(s)</div></div>
        </div>
        <div style="margin-top:26px;text-align:center"><button onclick="window.print()" style="padding:10px 22px;background:#0d1b2a;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer">Imprimer / Enregistrer en PDF</button></div>
      </body></html>`);
    win.document.close();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="panel">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span className="eyebrow">Profil Élève Complet · Élémentaire, Collège &amp; Lycée</span>
            <h2 className="panel-title" style={{ marginTop: 6 }}>
              Emploi du temps, Notes, Bulletin &amp; Assiduité
            </h2>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            {!lockedStudentCode && (
              <select
                className="select"
                style={{ width: 'auto', minWidth: 260 }}
                value={selectedCode}
                onChange={(e) => {
                  setPeriod('');
                  setSelectedCode(e.target.value);
                }}
              >
                {students.map((st) => (
                  <option key={st.csuCode} value={st.csuCode}>
                    {st.firstName} {st.lastName} · {st.className} ({st.csuCode})
                  </option>
                ))}
              </select>
            )}
            <select
              className="select"
              style={{ width: 'auto' }}
              value={period || periodOptions[0]}
              onChange={(e) => setPeriod(e.target.value)}
            >
              {periodOptions.map((p) => (
                <option key={p} value={p}>
                  {p === 'ALL' ? 'Toute l’année' : p}
                </option>
              ))}
            </select>
          </div>
        </div>

        {profile && (
          <div className="kpi-grid" style={{ marginTop: 18 }}>
            <div className="kpi-card">
              <div className="kpi-label">Cycle &amp; Classe</div>
              <div className="kpi-value" style={{ fontSize: 19 }}>
                {profile.student.className}
              </div>
              <div className="kpi-sub">
                {profile.school?.name} ({cycle})
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Moyenne ({profile.bulletin.period})</div>
              <div className="kpi-value" style={{ color: '#065F46' }}>
                {profile.bulletin.average ?? '--'} <span style={{ fontSize: 14 }}>/ 20</span>
              </div>
              <div className="kpi-sub">
                Rang : {profile.bulletin.rank}e / {profile.bulletin.classSize} · {profile.bulletin.mention}
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Assiduité élève</div>
              <div className="kpi-value" style={{ fontSize: 19 }}>
                {profile.bulletin.absencesUnjustified} abs · {profile.bulletin.retards} ret.
              </div>
              <div className="kpi-sub">{profile.bulletin.absencesJustified} absence(s) justifiée(s) CSU</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Couverture CMU-Élèves</div>
              <div className="kpi-value" style={{ fontSize: 19, color: '#1E3A8A' }}>
                {profile.student.csuStatus}
              </div>
              <div className="kpi-sub">Carte 2 000 FCFA · {profile.student.csuCode}</div>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 18 }}>
          {[
            { id: 'bulletin', label: 'Bulletin & Notes', icon: Award },
            { id: 'timetable', label: 'Emploi du temps', icon: Calendar },
            { id: 'attendance', label: 'Absences & Retards', icon: Clock },
            { id: 'homework', label: 'Cahier de texte', icon: BookOpen },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`btn ${subView === item.id ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setSubView(item.id)}
              >
                <Icon size={15} /> {item.label}
              </button>
            );
          })}
          {profile && (
            <button className="btn btn-emerald" style={{ marginLeft: 'auto' }} onClick={printBulletin}>
              <Printer size={15} /> Imprimer le bulletin PDF (QR anti-fraude)
            </button>
          )}
        </div>
      </div>

      {profile && subView === 'bulletin' && (
        <div className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
            <h3 className="panel-title">
              <GraduationCap size={18} style={{ display: 'inline', marginRight: 8 }} />
              Relevé de notes · {profile.bulletin.period}
            </h3>
            <span className="pill-badge pill-green">
              <ShieldCheck size={13} /> Total : {profile.bulletin.totalPoints} pts (Coeff. {profile.bulletin.totalCoefficients})
            </span>
          </div>
          {profile.bulletin.subjects.length === 0 ? (
            <p className="panel-sub">Aucune note enregistrée pour cette période.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Matière</th>
                    <th>Coeff.</th>
                    <th>Devoir 1</th>
                    <th>Devoir 2</th>
                    <th>Composition</th>
                    <th>Moyenne</th>
                    <th>Points</th>
                    <th>Appréciation</th>
                  </tr>
                </thead>
                <tbody>
                  {profile.bulletin.subjects.map((row) => (
                    <tr key={row.subject}>
                      <td style={{ fontWeight: 700 }}>{row.subject}</td>
                      <td>{row.coefficient}</td>
                      <td>{row.devoir1 ?? '—'}</td>
                      <td>{row.devoir2 ?? '—'}</td>
                      <td>{row.composition ?? '—'}</td>
                      <td>
                        <span className={`pill-badge ${row.moyenne >= 10 ? 'pill-green' : 'pill-red'}`}>
                          {row.moyenne} / 20
                        </span>
                      </td>
                      <td style={{ fontFamily: 'JetBrains Mono, monospace' }}>{row.points}</td>
                      <td>{row.comment}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {profile && subView === 'timetable' && (
        <div className="panel">
          <h3 className="panel-title" style={{ marginBottom: 14 }}>
            Emploi du temps numérique · {profile.student.className}
          </h3>
          {profile.timetable.length === 0 ? (
            <p className="panel-sub">Aucun créneau défini pour cette classe. Ajoutez des cours dans l’onglet Administration.</p>
          ) : (
            <div className="grid-2">
              {DAYS.filter((d) => profile.timetable.some((sl) => sl.day === d)).map((day) => (
                <div key={day} className="info-box">
                  <div style={{ fontWeight: 800, color: '#0D1B2A', marginBottom: 10, fontSize: 14 }}>{day}</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {profile.timetable
                      .filter((sl) => sl.day === day)
                      .map((sl) => (
                        <div
                          key={sl.id}
                          style={{
                            background: '#fff',
                            border: '1px solid #E2E8F0',
                            borderLeft: '3px solid #1E3A8A',
                            borderRadius: 10,
                            padding: '10px 12px',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, color: '#1E3A8A' }}>
                            <span>
                              {sl.startTime} - {sl.endTime}
                            </span>
                            <span>{sl.room}</span>
                          </div>
                          <div style={{ fontWeight: 800, marginTop: 4 }}>{sl.subject}</div>
                          <div style={{ fontSize: 12.5, color: '#475569', marginTop: 2 }}>Prof : {sl.teacherName}</div>
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {profile && subView === 'attendance' && (
        <div className="panel">
          <h3 className="panel-title" style={{ marginBottom: 14 }}>
            Historique des présences, absences et retards
          </h3>
          {profile.attendance.length === 0 ? (
            <p className="panel-sub">Aucun pointage enregistré.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {profile.attendance.map((att) => (
                <div
                  key={att.id}
                  className="info-box"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>
                      {att.courseSubject || 'Portail'} · {att.note}
                    </div>
                    <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                      {new Date(att.eventTime).toLocaleString('fr-FR')} · Par {att.scannedBy}
                    </div>
                  </div>
                  <span
                    className={`pill-badge ${
                      att.eventType === 'PRESENT' || att.eventType === 'ENTREE' || att.eventType === 'SORTIE'
                        ? 'pill-green'
                        : att.eventType === 'ABSENCE_JUSTIFIEE_CSU'
                          ? 'pill-blue'
                          : att.eventType === 'RETARD'
                            ? 'pill-amber'
                            : 'pill-red'
                    }`}
                  >
                    {att.eventType === 'ABSENCE_JUSTIFIEE_CSU' ? 'Justifiée CSU' : att.eventType}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {profile && subView === 'homework' && (
        <div className="panel">
          <h3 className="panel-title" style={{ marginBottom: 14 }}>
            <FileText size={17} style={{ display: 'inline', marginRight: 8 }} />
            Cahier de texte &amp; Devoirs à la maison
          </h3>
          {profile.homework.length === 0 ? (
            <p className="panel-sub">Aucun devoir publié pour cette classe.</p>
          ) : (
            <div className="grid-2">
              {profile.homework.map((hw) => (
                <div key={hw.id} className="info-box">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span className="pill-badge pill-blue">{hw.subject}</span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#9A3412' }}>Pour le {hw.dueDate}</span>
                  </div>
                  <div style={{ fontWeight: 800, marginTop: 8 }}>{hw.title}</div>
                  <p style={{ fontSize: 13, color: '#475569', marginTop: 4 }}>{hw.description}</p>
                  <div style={{ fontSize: 12, color: '#64748B', marginTop: 8 }}>Publié par {hw.teacherName}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
