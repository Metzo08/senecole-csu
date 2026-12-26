import {
  Calendar,
  BookOpen,
  Award,
  QrCode,
  Users,
  KeyRound,
  Clock,
  Volume2,
  Building2,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  ClipboardList,
} from 'lucide-react';

export default function RoleHomeDashboard({ user, bootstrap, villeData, onNavigate }) {
  const schools = bootstrap?.schools || [];
  const classes = bootstrap?.classes || [];
  const teachers = bootstrap?.teachers || [];
  const students = bootstrap?.students || [];
  const timetable = bootstrap?.timetableSlots || [];
  const attendance = bootstrap?.attendanceLogs || [];
  const homework = bootstrap?.homeworkLogs || [];

  const todayFormatted = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const firstName = (user?.fullName || 'Bienvenue').split(' ').slice(0, 2).join(' ');

  const quickActionsByRole = {
    SUPER_ADMIN: [
      { id: 'ville', title: 'Pilotage Ville de Dakar', desc: 'Suivre toutes les communes et cartes CMU', icon: Building2, tone: 'emerald' },
      { id: 'credentials', title: 'Enrôler un établissement', desc: 'Créer une école et générer ses accès', icon: KeyRound, tone: 'cobalt' },
      { id: 'admin', title: 'Emplois du temps & Classes', desc: 'Gérer les établissements et professeurs', icon: Users, tone: 'ink' },
      { id: 'dual-qr', title: 'Contrôle Double QR', desc: 'Vérifier une carte scolaire et sanitaire', icon: QrCode, tone: 'emerald' },
    ],
    SCHOOL_ADMIN: [
      { id: 'admin', title: 'Emploi du temps & Classes', desc: 'Organiser les cours, salles et profs', icon: Calendar, tone: 'cobalt' },
      { id: 'credentials', title: 'Fiches d’accès', desc: 'Imprimer les identifiants profs, élèves et parents', icon: KeyRound, tone: 'emerald' },
      { id: 'attendance', title: 'Pointage portail QR', desc: 'Scanner les entrées et prévenir les parents', icon: Clock, tone: 'ink' },
      { id: 'profile', title: 'Bulletins officiels', desc: 'Consulter et imprimer les bulletins PDF', icon: Award, tone: 'cobalt' },
    ],
    TEACHER: [
      { id: 'teacher', title: 'Faire l’appel en classe', desc: 'Présent, retard ou absent (marche hors-ligne)', icon: ClipboardList, tone: 'emerald' },
      { id: 'teacher', title: 'Cahier de notes numérique', desc: 'Saisir les devoirs et compositions', icon: BookOpen, tone: 'cobalt' },
      { id: 'dual-qr', title: 'Vérifier une carte élève', desc: 'Consulter l’alerte SOS vitale d’un élève', icon: QrCode, tone: 'ink' },
    ],
    STUDENT: [
      { id: 'profile', title: 'Mon bulletin & mes notes', desc: 'Moyenne pondérée, rang et bulletin PDF', icon: Award, tone: 'emerald' },
      { id: 'profile', title: 'Mon emploi du temps', desc: 'Jour, heure, salle et professeur', icon: Calendar, tone: 'cobalt' },
      { id: 'dual-qr', title: 'Ma carte Double QR', desc: 'Accès scolaire et couverture CMU-Élèves', icon: QrCode, tone: 'ink' },
    ],
    PARENT: [
      { id: 'parent', title: 'Écouter le bilan en Wolof', desc: 'Résumé vocal en Wolof de Dakar et Français', icon: Volume2, tone: 'emerald' },
      { id: 'profile', title: 'Bulletin & emploi du temps', desc: 'Notes, absences, retards et devoirs', icon: Award, tone: 'cobalt' },
      { id: 'dual-qr', title: 'Carte sanitaire CMU-Élèves', desc: 'Vérifier les droits santé sur SenMutuelles', icon: QrCode, tone: 'ink' },
    ],
  };

  const quickActions = quickActionsByRole[user?.role] || quickActionsByRole.SCHOOL_ADMIN;
  const activeCsuCount = students.filter((s) => s.csuStatus === 'Actif').length;
  const coveragePct = students.length > 0 ? Math.round((activeCsuCount / students.length) * 100) : 100;

  return (
    <div className="view-fade" style={{ display: 'flex', flexDirection: 'column', gap: '1.65rem' }}>
      {/* Bandeau d'accueil aéré style Toddle / Alma */}
      <section className="hero-greeting">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--emerald)', textTransform: 'capitalize' }}>
              {todayFormatted}
            </div>
            <h2 style={{ margin: '0.3rem 0 0.25rem', fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
              Bonjour, {firstName}
            </h2>
            <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--ink-soft)' }}>
              {user?.schoolName} · Tout est prêt pour votre journée scolaire et le suivi CMU-Élèves.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <span className="pill-badge pill-green" style={{ padding: '0.45rem 0.9rem', fontSize: '0.78rem' }}>
              <ShieldCheck size={15} /> Couverture CSU : {coveragePct} %
            </span>
          </div>
        </div>

        {/* Métriques synthétiques aérées */}
        <div className="kpi-grid" style={{ marginTop: '1.4rem' }}>
          <div className="metric-tile">
            <span className="metric-label">Élèves suivis</span>
            <span className="metric-num">{students.length}</span>
            <span className="metric-hint">{activeCsuCount} carte(s) CMU actives</span>
          </div>
          <div className="metric-tile">
            <span className="metric-label">Classes &amp; Créneaux</span>
            <span className="metric-num">{classes.length}</span>
            <span className="metric-hint">{timetable.length} cours programmés</span>
          </div>
          <div className="metric-tile">
            <span className="metric-label">Corps enseignant</span>
            <span className="metric-num">{teachers.length}</span>
            <span className="metric-hint">{schools.length} établissement(s)</span>
          </div>
          <div className="metric-tile">
            <span className="metric-label">Pointages &amp; Devoirs</span>
            <span className="metric-num">{attendance.length}</span>
            <span className="metric-hint">{homework.length} devoir(s) actif(s)</span>
          </div>
        </div>
      </section>

      {/* Actions rapides en 1 clic */}
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800 }}>Accès rapides</h3>
          <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>Cliquez sur une carte pour ouvrir l’outil</span>
        </div>
        <div className="quick-grid">
          {quickActions.map((act, idx) => {
            const Icon = act.icon;
            return (
              <button
                key={`${act.id}-${idx}`}
                type="button"
                className="quick-card"
                onClick={() => onNavigate(act.id)}
              >
                <div className={`quick-icon tone-${act.tone}`}>
                  <Icon size={20} />
                </div>
                <div style={{ flex: 1, textAlign: 'left' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--ink)' }}>{act.title}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 3, lineHeight: 1.4 }}>{act.desc}</div>
                </div>
                <ArrowRight size={16} color="#94A3B8" style={{ flexShrink: 0 }} />
              </button>
            );
          })}
        </div>
      </section>

      {/* 2 colonnes aérées : Emploi du temps à venir + Activité récente */}
      <section className="grid-2">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>Prochains cours programmés</h3>
            <button
              type="button"
              className="btn-link"
              onClick={() => onNavigate(user?.role === 'TEACHER' ? 'teacher' : user?.role === 'SCHOOL_ADMIN' ? 'admin' : 'profile')}
            >
              Voir tout
            </button>
          </div>
          {timetable.length === 0 ? (
            <p className="panel-sub">Aucun créneau programmé pour le moment.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              {timetable.slice(0, 5).map((sl) => {
                const cls = classes.find((c) => c.id === sl.classId);
                const tch = teachers.find((t) => t.id === sl.teacherId);
                return (
                  <div key={sl.id} className="schedule-row">
                    <div className="schedule-time">
                      <div style={{ fontWeight: 700, fontSize: '0.75rem', color: 'var(--cobalt)' }}>{sl.day}</div>
                      <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                        {sl.startTime}
                      </div>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--ink)' }}>{sl.subject}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                        {cls?.name || 'Classe'} · {sl.room} {tch ? `· ${tch.fullName}` : ''}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>Activité récente &amp; Assiduité</h3>
            <button
              type="button"
              className="btn-link"
              onClick={() => onNavigate(user?.role === 'STUDENT' || user?.role === 'PARENT' ? 'profile' : 'attendance')}
            >
              Historique
            </button>
          </div>
          {attendance.length === 0 ? (
            <p className="panel-sub">Aucune activité récente.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              {attendance.slice(0, 5).map((att) => {
                const st = students.find((s) => s.csuCode === att.studentCsuCode);
                return (
                  <div key={att.id} className="schedule-row">
                    <CheckCircle2 size={17} color={att.eventType === 'ABSENT' || att.eventType === 'ABSENCE' ? '#B91C1C' : '#059669'} style={{ flexShrink: 0, marginTop: 2 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--ink)' }}>
                        {st ? `${st.firstName} ${st.lastName} (${st.className})` : att.studentCsuCode}
                      </div>
                      <div style={{ fontSize: '0.77rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                        {att.note} · {new Date(att.eventTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
