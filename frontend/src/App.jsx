import { useEffect, useState, useCallback } from 'react';
import QRCode from 'qrcode';
import {
  QrCode,
  ShieldCheck,
  GraduationCap,
  HeartPulse,
  PhoneCall,
  CheckCircle2,
  AlertTriangle,
  Building2,
  UserPlus,
  Volume2,
  Printer,
  ExternalLink,
  RefreshCw,
  FileCheck2,
  Clock,
  ArrowUpRight,
  Lock,
  BookOpen,
  Users,
  WifiOff,
  CloudUpload,
  Award,
  KeyRound,
  LogOut,
  Menu,
  X,
  LayoutDashboard,
} from 'lucide-react';
import LoginPortal from './components/LoginPortal';
import RoleHomeDashboard from './components/RoleHomeDashboard';
import StudentProfileView from './components/StudentProfileView';
import TeacherSpaceView from './components/TeacherSpaceView';
import AdminSchoolView from './components/AdminSchoolView';
import AccessCredentialsView from './components/AccessCredentialsView';

const CACHE_BOOTSTRAP_KEY = 'senecole_v2_bootstrap';
const CACHE_VILLE_KEY = 'senecole_v2_ville';
const OFFLINE_QUEUE_KEY = 'senecole_v2_offline_queue';
const AUTH_TOKEN_KEY = 'senecole_auth_token';
const AUTH_USER_KEY = 'senecole_auth_user';

const ROLE_TITLES = {
  SUPER_ADMIN: 'Super Admin · Ville de Dakar',
  SCHOOL_ADMIN: 'Direction Établissement',
  TEACHER: 'Enseignant / Professeur',
  STUDENT: 'Élève (Mode Lecteur)',
  PARENT: 'Parent d’élève',
};

function defaultTabForRole(_role) {
  return 'home';
}

function formatEventLabel(type) {
  const map = {
    ENTREE: 'Entrée portail',
    SORTIE: 'Sortie portail',
    PRESENT: 'Présent',
    RETARD: 'Retard',
    ABSENT: 'Absent',
    ABSENCE: 'Absent',
    ABSENCE_JUSTIFIEE_CSU: 'Justifiée CSU',
  };
  return map[type] || type;
}

function formatEvalLabel(type) {
  if (type === 'DEVOIR_1') return 'Devoir 1';
  if (type === 'DEVOIR_2') return 'Devoir 2';
  return 'Composition';
}

const API_BASE =
  typeof window !== 'undefined' && window.location.pathname.startsWith('/senecole')
    ? '/senecole/api'
    : '/api';

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem(AUTH_TOKEN_KEY) || '');
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(AUTH_USER_KEY) || 'null');
    } catch {
      return null;
    }
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [tab, setTab] = useState(() => defaultTabForRole(user?.role));
  const [bootstrap, setBootstrap] = useState(null);
  const [villeData, setVilleData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  const [codeInput, setCodeInput] = useState('DKR-ELV-2026-0001');
  const [bundle, setBundle] = useState(null);
  const [cardFace, setCardFace] = useState('recto');
  const [qrDataUrl, setQrDataUrl] = useState('');

  const [scanCode, setScanCode] = useState('DKR-ELV-2026-0001');
  const [lastAlert, setLastAlert] = useState(null);

  const [studentForm, setStudentForm] = useState({
    schoolId: 'sch-gy-02',
    firstName: '',
    lastName: '',
    className: 'CM2 A',
    parentName: '',
    parentPhone: '',
    bloodGroup: 'O+',
    emergencyAlert: 'Aucune allergie connue',
  });
  const [gradeForm, setGradeForm] = useState({
    csuCode: 'DKR-ELV-2026-0001',
    subject: 'Mathématiques',
    score: '16',
    comment: 'Bon niveau',
  });
  const [medForm, setMedForm] = useState({
    csuCode: 'DKR-ELV-2026-0001',
    facilityName: 'Hôpital Général Idrissa Pouye (Grand Yoff)',
  });

  const [parentCode, setParentCode] = useState('DKR-ELV-2026-0001');
  const [speaking, setSpeaking] = useState(false);

  // Mode Hors-Ligne (PWA Offline-First + File d'attente de synchronisation)
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [offlineQueue, setOfflineQueue] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [syncing, setSyncing] = useState(false);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? '' : prev)), 4500);
  };

  const queueOfflineOp = useCallback((type, payload) => {
    setOfflineQueue((prev) => {
      const next = [...prev, { id: `op-${Date.now()}`, type, payload, queuedAt: new Date().toISOString() }];
      try {
        localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const loadAll = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [bRes, vRes] = await Promise.all([
        fetch(`${API_BASE}/bootstrap`, { headers }),
        fetch(`${API_BASE}/ville-dakar/dashboard`, { headers }),
      ]);
      if (bRes.ok) {
        const bJson = await bRes.json();
        setBootstrap(bJson);
        if (bJson.students?.length > 0) {
          const defaultCode = user?.studentCsuCode || bJson.students[0].csuCode;
          setCodeInput(defaultCode);
          setScanCode(defaultCode);
          setParentCode(defaultCode);
        }
        try {
          localStorage.setItem(CACHE_BOOTSTRAP_KEY, JSON.stringify(bJson));
        } catch {}
      }
      if (vRes.ok) {
        const vJson = await vRes.json();
        setVilleData(vJson);
        try {
          localStorage.setItem(CACHE_VILLE_KEY, JSON.stringify(vJson));
        } catch {}
      }
    } catch {
      try {
        const cachedB = localStorage.getItem(CACHE_BOOTSTRAP_KEY);
        const cachedV = localStorage.getItem(CACHE_VILLE_KEY);
        if (cachedB) setBootstrap(JSON.parse(cachedB));
        if (cachedV) setVilleData(JSON.parse(cachedV));
        notify('Mode hors-ligne actif : données chargées depuis la mémoire locale.');
      } catch {
        notify('Serveur backend momentanément indisponible.');
      }
    } finally {
      setLoading(false);
    }
  }, [token, user]);

  const syncOfflineQueue = useCallback(async () => {
    if (offlineQueue.length === 0 || syncing) return;
    setSyncing(true);
    try {
      const res = await fetch(`${API_BASE}/sync/offline-batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operations: offlineQueue }),
      });
      if (res.ok) {
        const data = await res.json();
        setOfflineQueue([]);
        try {
          localStorage.removeItem(OFFLINE_QUEUE_KEY);
        } catch {}
        notify(`Synchronisation réussie : ${data.applied} opération(s) hors-ligne envoyée(s) au serveur.`);
        await loadAll();
      }
    } catch {
      notify('Toujours hors-ligne : vos données restent protégées en mémoire locale.');
    } finally {
      setSyncing(false);
    }
  }, [offlineQueue, syncing, loadAll]);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      syncOfflineQueue();
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [syncOfflineQueue]);

  const loadQrBundle = useCallback(async (targetCode) => {
    const clean = String(targetCode || '').trim().toUpperCase();
    if (!clean) return;
    try {
      const res = await fetch(`${API_BASE}/qr/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Carte introuvable.');
        return;
      }
      setBundle(data);
      const qrPayload = data.dualQr?.sanitaryUrl || `https://senmutuelles.cloud/#/verify/${clean}`;
      const url = await QRCode.toDataURL(qrPayload, { width: 170, margin: 1 });
      setQrDataUrl(url);
    } catch {
      notify('Erreur lors du scan de la carte.');
    }
  }, []);

  useEffect(() => {
    if (!token || !user) return;
    loadAll();
    loadQrBundle(user.studentCsuCode || 'DKR-ELV-2026-0001');
  }, [token, user, loadAll, loadQrBundle]);

  const handleLoginSuccess = (newToken, newUser) => {
    localStorage.setItem(AUTH_TOKEN_KEY, newToken);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    setTab(defaultTabForRole(newUser.role));
    setSidebarOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    setToken('');
    setUser(null);
    setBootstrap(null);
    setSidebarOpen(false);
  };

  const handleScanAttendance = async (eventType) => {
    try {
      const res = await fetch(`${API_BASE}/attendance/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csuCode: scanCode, eventType }),
      });
      const data = await res.json();
      if (!res.ok) return notify(data.error || 'Erreur pointage');
      setLastAlert(data.parentAlert);
      notify(`Pointage ${eventType} enregistré et notification WhatsApp prête.`);
      await loadAll();
      if (bundle?.student?.csuCode === scanCode) await loadQrBundle(scanCode);
    } catch {
      notify('Erreur réseau pendant le pointage.');
    }
  };

  const handleCreateStudent = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(studentForm),
      });
      const data = await res.json();
      if (!res.ok) return notify(data.error || 'Erreur inscription');
      notify(`Élève inscrit. Carte CMU-Élèves créée : ${data.student.csuCode}`);
      setStudentForm({ ...studentForm, firstName: '', lastName: '', parentName: '', parentPhone: '' });
      setCodeInput(data.student.csuCode);
      setScanCode(data.student.csuCode);
      setParentCode(data.student.csuCode);
      await loadAll();
      await loadQrBundle(data.student.csuCode);
    } catch {
      notify('Erreur lors de la création de l’élève.');
    }
  };

  const handleAddGrade = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/grades`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(gradeForm),
      });
      if (!res.ok) return notify('Erreur ajout note.');
      notify('Note enregistrée dans le livret scolaire.');
      await loadAll();
      if (bundle?.student?.csuCode === gradeForm.csuCode) await loadQrBundle(gradeForm.csuCode);
    } catch {
      notify('Erreur réseau.');
    }
  };

  const handleMedicalExcuse = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/medical-excuse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(medForm),
      });
      const data = await res.json();
      if (!res.ok) return notify(data.error || 'Erreur justificatif');
      notify(`Absence justifiée (${data.certificateRef}) sans exposition de pathologie.`);
      await loadAll();
      if (bundle?.student?.csuCode === medForm.csuCode) await loadQrBundle(medForm.csuCode);
    } catch {
      notify('Erreur pont médical CSU.');
    }
  };

  const speakParentSummary = async (student, lang) => {
    if (!student || !bootstrap) return;
    setSpeaking(true);
    const grades = bootstrap.grades.filter((g) => g.studentCsuCode === student.csuCode);
    const avg =
      grades.length > 0
        ? (grades.reduce((s, g) => s + Number(g.score || 0), 0) / grades.length).toFixed(1)
        : 'non notée';
    const lastAtt = bootstrap.attendanceLogs.find((a) => a.studentCsuCode === student.csuCode);

    const text =
      lang === 'wo'
        ? `Salamaalekum ${student.parentName}. Sa doom ${student.firstName} ${student.lastName} nekk ci classe ${student.className} am na moyenne ${avg} ci 20. Kàrtu CSU bi actif na ci SenMutuelles.`
        : `Bonjour ${student.parentName}. Votre enfant ${student.firstName} ${student.lastName} en classe de ${student.className} a une moyenne de ${avg} sur 20. Dernier pointage : ${lastAtt?.eventType || 'Présent'}. Sa carte sanitaire CMU-Élèves est active sur SenMutuelles.`;

    try {
      const res = await fetch(`${API_BASE}/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, lang }),
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.onended = () => {
          setSpeaking(false);
          URL.revokeObjectURL(url);
        };
        audio.onerror = () => setSpeaking(false);
        await audio.play();
        return;
      }
    } catch {
      // fallback FR below
    }

    if (lang === 'fr' && 'speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'fr-FR';
      u.onend = () => setSpeaking(false);
      window.speechSynthesis.speak(u);
    } else {
      setSpeaking(false);
      notify('Synthèse vocale Wolof momentanément indisponible.');
    }
  };

  const printDualCard = () => {
    if (!bundle) return;
    const { student, school } = bundle;
    const win = window.open('', '_blank', 'width=880,height=560');
    if (!win) return;
    win.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"/><title>Carte CMU-Élèves ${student.csuCode}</title></head><body style="font-family:Inter,Segoe UI,Arial,sans-serif;padding:28px;display:flex;gap:24px;flex-wrap:wrap;justify-content:center;background:#faf9f6">
      <div style="width:370px;height:232px;border-radius:16px;padding:20px;color:#fff;background:linear-gradient(140deg,#0d1b2a,#1b365d);display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box">
        <div style="display:flex;justify-content:space-between;font-size:10px;font-weight:700;letter-spacing:.06em;opacity:.88"><span>VILLE DE DAKAR · CARTE SCOLAIRE</span><span>2026-2027</span></div>
        <div><div style="font-size:19px;font-weight:800">${student.firstName} ${student.lastName}</div><div style="font-size:12px;opacity:.9;margin-top:2px">${school?.name || ''} · ${student.className}</div><div style="font-size:11px;margin-top:8px;opacity:.85">Parent : ${student.parentName} (${student.parentPhone})</div></div>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;border-top:1px solid rgba(255,255,255,.2);padding-top:8px"><span style="font-family:monospace;font-weight:700">${student.csuCode}</span><span>RECTO SCOLAIRE</span></div>
      </div>
      <div style="width:370px;height:232px;border-radius:16px;padding:20px;color:#fff;background:linear-gradient(140deg,#052e22,#065f46);display:flex;justify-content:space-between;align-items:center;box-sizing:border-box">
        <div style="max-width:210px"><div style="font-size:10px;font-weight:700;letter-spacing:.06em;color:#a7f3d0">CARTE SANITAIRE CMU-ÉLÈVES</div><div style="font-size:14px;font-weight:800;margin-top:6px">UDMSDK / MSDD · SenMutuelles</div><div style="font-size:11px;margin-top:6px;line-height:1.4">80 % à 100 % soins &amp; 50 % pharmacie</div><div style="font-size:11px;margin-top:10px">Groupe : ${student.bloodGroup} · SOS : ${student.parentPhone}</div><div style="font-size:10px;margin-top:6px;opacity:.8">Double accès : 2 000 FCFA / an</div></div>
        <div style="background:#fff;padding:7px;border-radius:10px;text-align:center"><img src="${qrDataUrl}" width="110" height="110"/><div style="color:#065f46;font-size:9px;font-weight:800;margin-top:2px">QR SCOLAIRE + SANTÉ</div></div>
      </div>
      <div style="width:100%;text-align:center;margin-top:16px"><button onclick="window.print()" style="padding:10px 22px;background:#0d1b2a;color:#fff;border:none;border-radius:10px;font-weight:700;cursor:pointer">Imprimer la carte Recto / Verso</button></div>
    </body></html>`);
    win.document.close();
  };

  if (!token || !user) {
    return <LoginPortal apiBase={API_BASE} onLoginSuccess={handleLoginSuccess} />;
  }

  const students = bootstrap?.students || [];
  const schools = bootstrap?.schools || [];
  const selectedParentStudent = students.find((s) => s.csuCode === (user.studentCsuCode || parentCode)) || students[0];
  const initials = bundle
    ? `${(bundle.student.firstName || '')[0] || ''}${(bundle.student.lastName || '')[0] || ''}`.toUpperCase()
    : 'EL';
  const userInitials = (user.fullName || 'SE')
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase();

  const navGroups = [
    {
      group: 'Espace Principal',
      items: [
        { id: 'home', label: 'Tableau de bord', icon: LayoutDashboard },
        ...(user.role === 'SUPER_ADMIN' ? [{ id: 'ville', label: 'Ville de Dakar', icon: Building2 }] : []),
        ...(user.role === 'SUPER_ADMIN' || user.role === 'SCHOOL_ADMIN'
          ? [
              { id: 'admin', label: 'Vie Scolaire & EDT', icon: Users },
              { id: 'credentials', label: 'Accès & Identifiants', icon: KeyRound },
              { id: 'attendance', label: 'Pointage portail', icon: Clock },
            ]
          : []),
        ...(user.role === 'SUPER_ADMIN' || user.role === 'SCHOOL_ADMIN' || user.role === 'TEACHER'
          ? [{ id: 'teacher', label: user.role === 'TEACHER' ? 'Mes Classes & Appel' : 'Espace Professeur', icon: BookOpen }]
          : []),
      ],
    },
    {
      group: 'Élève, Parent & CMU-Élèves',
      items: [
        ...(user.role !== 'TEACHER' ? [{ id: 'profile', label: user.role === 'STUDENT' ? 'Mon Profil & Bulletin' : 'Profil & Bulletin', icon: Award }] : []),
        { id: 'dual-qr', label: user.role === 'STUDENT' ? 'Ma Carte Double QR' : 'Carte & Double QR', icon: QrCode },
        ...(user.role === 'SUPER_ADMIN' || user.role === 'SCHOOL_ADMIN' || user.role === 'PARENT'
          ? [{ id: 'parent', label: 'Parent (Wolof / FR)', icon: Volume2 }]
          : []),
      ],
    },
  ].filter((g) => g.items.length > 0);

  const flatNavItems = navGroups.flatMap((g) => g.items);
  const mobileBottomItems = flatNavItems.slice(0, 4);
  const activeNavLabel = flatNavItems.find((i) => i.id === tab)?.label || 'SenÉcole CSU';

  return (
    <div className="app-shell">
      <div className="senegal-ribbon" />
      <div className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`} onClick={() => setSidebarOpen(false)} />

      <div className="workspace-layout">
        {/* MENU LATÉRAL CLAIR & AÉRÉ (TODDLE / ALMA STANDARD) */}
        <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Menu latéral">
          <div>
            <div className="sidebar-brand">
              <div className="sidebar-brand-row">
                <div className="sidebar-logo">SE</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--ink)', lineHeight: 1.2 }}>SenÉcole CSU</div>
                  <div style={{ fontSize: '0.71rem', color: 'var(--ink-muted)', marginTop: 2 }}>Vie Scolaire · CMU-Élèves</div>
                </div>
                <button
                  type="button"
                  className="mobile-menu-btn"
                  style={{ padding: '0.32rem' }}
                  onClick={() => setSidebarOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>
              <div className="sidebar-school-pill">
                <div style={{ fontWeight: 700, color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {user.schoolName}
                </div>
                <div style={{ color: 'var(--emerald)', fontSize: '0.69rem', fontWeight: 700, marginTop: 2 }}>
                  {ROLE_TITLES[user.role] || user.role}
                </div>
              </div>
            </div>

            <nav className="sidebar-nav">
              {navGroups.map((grp) => (
                <div key={grp.group}>
                  <div className="sidebar-group-label">{grp.group}</div>
                  {grp.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setTab(item.id);
                          setSidebarOpen(false);
                        }}
                        className={`side-item ${tab === item.id ? 'active' : ''}`}
                      >
                        <Icon size={17} /> {item.label}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>

          <div className="sidebar-footer">
            <div className="sidebar-user">
              <div className="sidebar-avatar">{userInitials}</div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.81rem', fontWeight: 700, color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {user.fullName}
                </div>
                <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
                  {user.username}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-outline"
              style={{ width: '100%', fontSize: '0.79rem', padding: '0.52rem 0.75rem' }}
            >
              <LogOut size={14} /> Déconnexion
            </button>
          </div>
        </aside>

        {/* COLONNE PRINCIPALE */}
        <div className="content-column">
          <header className="content-topbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button type="button" className="mobile-menu-btn" onClick={() => setSidebarOpen(true)}>
                <Menu size={16} /> Menu
              </button>
              <div>
                <div style={{ fontSize: '0.96rem', fontWeight: 800, color: 'var(--ink)' }}>{activeNavLabel}</div>
                <div style={{ fontSize: '0.73rem', color: 'var(--ink-muted)' }}>{user.schoolName}</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className={`pill-badge ${isOnline ? 'pill-green' : 'pill-amber'}`}>
                {isOnline ? 'En ligne · Synchronisé' : 'Mode Hors-Ligne'}
              </span>
            </div>
          </header>

          <main className="main-wrap">
        {(!isOnline || offlineQueue.length > 0) && (
          <div className="offline-banner">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <WifiOff size={16} />
              {!isOnline
                ? 'Mode hors-ligne actif : l’appel en classe et la saisie de notes restent utilisables.'
                : `${offlineQueue.length} opération(s) hors-ligne prête(s) à être synchronisée(s).`}
            </span>
            {offlineQueue.length > 0 && (
              <button type="button" className="btn btn-ink" onClick={syncOfflineQueue} disabled={syncing}>
                <CloudUpload size={15} /> {syncing ? 'Synchronisation...' : `Synchroniser (${offlineQueue.length})`}
              </button>
            )}
          </div>
        )}

        {toast && (
          <div className="toast-bar">
            <span>{toast}</span>
            <button
              type="button"
              onClick={() => setToast('')}
              style={{ background: 'none', border: 'none', color: '#a7f3d0', cursor: 'pointer', fontWeight: 700 }}
            >
              Fermer
            </button>
          </div>
        )}

        {loading && !bootstrap && (
          <div className="card" style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--ink-soft)' }}>
            <RefreshCw size={20} style={{ verticalAlign: 'middle', marginRight: '0.5rem' }} />
            Chargement de SenÉcole CSU...
          </div>
        )}

        {/* ==================== ONGLET 0 : TABLEAU DE BORD PERSONNALISÉ ==================== */}
        {tab === 'home' && (
          <RoleHomeDashboard
            user={user}
            bootstrap={bootstrap}
            villeData={villeData}
            onNavigate={(nextTab) => setTab(nextTab)}
          />
        )}

        {/* ==================== ONGLET 1 : CARTE & DOUBLE PORTE QR ==================== */}
        {tab === 'dual-qr' && (
          <div>
            <div className="section-head">
              <div>
                <div className="eyebrow">
                  <span className="eyebrow-dot" /> Passeport unique 2 000 FCFA / an
                </div>
                <h2 className="section-title">Vérification Double Porte par QR Code</h2>
                <p className="section-sub">
                  Un seul scan oriente les structures de santé vers SenMutuelles et les établissements scolaires vers le dossier pédagogique, dans le strict respect du secret médical (Loi CDP 2008-12).
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <select
                  className="select"
                  style={{ width: 'auto', minWidth: '250px' }}
                  value={codeInput}
                  onChange={(e) => {
                    setCodeInput(e.target.value);
                    loadQrBundle(e.target.value);
                  }}
                >
                  {students.map((s) => (
                    <option key={s.csuCode} value={s.csuCode}>
                      {s.csuCode} · {s.firstName} {s.lastName} ({s.className})
                    </option>
                  ))}
                </select>
                <button type="button" className="btn btn-ink" onClick={() => loadQrBundle(codeInput)}>
                  <QrCode size={15} /> Contrôler
                </button>
              </div>
            </div>

            {bundle && (
              <div className="grid-2">
                {/* Colonne gauche : Carte PVC haute précision */}
                <div className="card card-elevated" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div>
                      <strong style={{ fontSize: '0.94rem' }}>Aperçu de la carte PVC</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                        Format ISO CR80 · Recto scolaire &amp; Verso sanitaire
                      </div>
                    </div>
                    <div className="nav-tabs">
                      <button
                        type="button"
                        className={`nav-btn ${cardFace === 'recto' ? 'active' : ''}`}
                        onClick={() => setCardFace('recto')}
                      >
                        Recto scolaire
                      </button>
                      <button
                        type="button"
                        className={`nav-btn ${cardFace === 'verso' ? 'active' : ''}`}
                        onClick={() => setCardFace('verso')}
                      >
                        Verso sanitaire
                      </button>
                    </div>
                  </div>

                  <div className="pvc-stage">
                    {cardFace === 'recto' ? (
                      <div className="pvc-card recto">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <div style={{ fontSize: '0.64rem', fontWeight: 700, letterSpacing: '0.09em', opacity: 0.78 }}>
                              RÉPUBLIQUE DU SÉNÉGAL · VILLE DE DAKAR
                            </div>
                            <div style={{ fontSize: '0.82rem', fontWeight: 700, marginTop: '0.1rem' }}>
                              Carte d’identité scolaire officielle
                            </div>
                          </div>
                          <div className="pvc-chip" />
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                          <div className="pvc-avatar">{initials}</div>
                          <div>
                            <div style={{ fontSize: '1.18rem', fontWeight: 800, lineHeight: 1.2 }}>
                              {bundle.student.firstName} {bundle.student.lastName}
                            </div>
                            <div style={{ fontSize: '0.8rem', opacity: 0.9, marginTop: '0.15rem' }}>
                              {bundle.school?.name}
                            </div>
                            <div style={{ fontSize: '0.74rem', opacity: 0.78, marginTop: '0.15rem' }}>
                              Classe : <strong>{bundle.student.className}</strong> · {bundle.school?.commune}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.18)', paddingTop: '0.55rem', fontSize: '0.73rem' }}>
                          <span className="mono" style={{ fontWeight: 700 }}>{bundle.student.csuCode}</span>
                          <span style={{ opacity: 0.85 }}>Année 2026-2027</span>
                        </div>
                      </div>
                    ) : (
                      <div className="pvc-card verso">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.9rem', height: '100%' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%' }}>
                            <div>
                              <div style={{ fontSize: '0.64rem', fontWeight: 700, letterSpacing: '0.09em', color: '#a7f3d0' }}>
                                COUVERTURE SANITAIRE UNIVERSELLE
                              </div>
                              <div style={{ fontSize: '0.95rem', fontWeight: 800, marginTop: '0.18rem' }}>
                                CMU-Élèves · SenMutuelles
                              </div>
                              <div style={{ fontSize: '0.74rem', opacity: 0.9, marginTop: '0.35rem', lineHeight: 1.4 }}>
                                Prise en charge 80 % à 100 % en structure agréée et 50 % en pharmacie.
                              </div>
                            </div>
                            <div style={{ fontSize: '0.72rem', background: 'rgba(0,0,0,0.22)', padding: '0.4rem 0.6rem', borderRadius: '8px' }}>
                              Groupe : <strong>{bundle.student.bloodGroup}</strong> · SOS : <strong>{bundle.student.parentPhone}</strong>
                            </div>
                          </div>
                          {qrDataUrl && (
                            <div style={{ background: '#ffffff', padding: '0.42rem', borderRadius: '11px', textAlign: 'center', flexShrink: 0, boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}>
                              <img src={qrDataUrl} alt="QR Code Double Accès" width={106} height={106} style={{ display: 'block' }} />
                              <span style={{ color: '#065f46', fontSize: '0.6rem', fontWeight: 800, letterSpacing: '0.03em' }}>
                                SCOLAIRE + SANTÉ
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                      <button type="button" className="btn btn-outline" onClick={printDualCard}>
                        <Printer size={15} /> Imprimer Recto / Verso
                      </button>
                      <button
                        type="button"
                        className="btn btn-cobalt"
                        onClick={() => {
                          setCodeInput(bundle.student.csuCode);
                          setTab('profile');
                        }}
                      >
                        <Award size={15} /> Profil &amp; Bulletin
                      </button>
                      <a
                        href={bundle.dualQr.sanitaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-emerald"
                      >
                        Vérifier sur SenMutuelles <ArrowUpRight size={15} />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Colonne droite : Double Porte Cloisonnée */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {/* Porte 1 : Sanitaire & SOS */}
                  <div className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <HeartPulse size={19} color="#065f46" />
                        <strong style={{ fontSize: '0.96rem' }}>Porte 1 · Accès sanitaire (SenMutuelles)</strong>
                      </div>
                      <span className="pill pill-emerald">
                        <ShieldCheck size={13} /> Droits CSU {bundle.student.csuStatus}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', margin: '0.4rem 0 0.8rem' }}>
                      Cloisonné pour les médecins, infirmiers et pharmaciens agréés. Aucune donnée pédagogique accessible.
                    </p>

                    <div className="sos-panel">
                      <div style={{ fontSize: '0.73rem', fontWeight: 800, letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <AlertTriangle size={14} /> FICHE D’URGENCE VITALE « SOS ÉCOLE »
                      </div>
                      <div style={{ fontSize: '0.83rem', marginTop: '0.35rem' }}>
                        <strong>Groupe sanguin :</strong> {bundle.student.bloodGroup} · <strong>Alerte :</strong> {bundle.student.emergencyAlert}
                      </div>
                      <div style={{ fontSize: '0.79rem', marginTop: '0.25rem' }}>
                        <strong>Structure conventionnée :</strong> {bundle.student.nearestFacility}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', marginTop: '0.85rem' }}>
                      <a
                        href={bundle.dualQr.sanitaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-emerald"
                      >
                        <ExternalLink size={15} /> Ouvrir la fiche CSU SenMutuelles
                      </a>
                      <a href={`tel:${bundle.student.parentPhone.replace(/\s+/g, '')}`} className="btn btn-crimson">
                        <PhoneCall size={15} /> Urgence parent ({bundle.student.parentPhone})
                      </a>
                    </div>
                  </div>

                  {/* Porte 2 : Scolaire */}
                  <div className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <GraduationCap size={19} color="#1e3a8a" />
                        <strong style={{ fontSize: '0.96rem' }}>Porte 2 · Accès scolaire</strong>
                      </div>
                      <span className="pill pill-cobalt num">
                        Moyenne : {bundle.averageScore !== null ? `${bundle.averageScore} / 20` : 'En cours'}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', margin: '0.4rem 0 0.85rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Lock size={13} /> Secret médical protégé : l’école ne voit aucun diagnostic clinique.
                    </p>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.82rem' }}>
                      <div style={{ background: 'var(--surface-subtle)', padding: '0.7rem 0.85rem', borderRadius: '10px' }}>
                        <div style={{ fontSize: '0.7rem', color: 'var(--ink-muted)', fontWeight: 600 }}>Établissement</div>
                        <div style={{ fontWeight: 700, marginTop: '0.15rem' }}>{bundle.school?.name}</div>
                      </div>
                      <div style={{ background: 'var(--surface-subtle)', padding: '0.7rem 0.85rem', borderRadius: '10px' }}>
                        <div style={{ fontSize: '0.7rem', color: 'var(--ink-muted)', fontWeight: 600 }}>Absences justifiées CSU</div>
                        <div style={{ fontWeight: 700, marginTop: '0.15rem' }}>{bundle.medicalExcuses.length} certificat(s) QR</div>
                      </div>
                    </div>
                    <div style={{ marginTop: '0.75rem', fontSize: '0.8rem', color: 'var(--ink-soft)' }}>
                      <strong>Dernier pointage :</strong>{' '}
                      {bundle.attendance[0]
                        ? `${bundle.attendance[0].eventType} · ${new Date(bundle.attendance[0].eventTime).toLocaleString('fr-FR')}`
                        : 'Aucun pointage enregistré'}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== ONGLET 2 : POINTAGE PORTAIL & ALERTES ==================== */}
        {tab === 'attendance' && (
          <div>
            <div className="section-head">
              <div>
                <div className="eyebrow">
                  <span className="eyebrow-dot" /> Sécurité &amp; assiduité en temps réel
                </div>
                <h2 className="section-title">Pointage portail par scan QR</h2>
                <p className="section-sub">
                  Un simple smartphone au portail remplace les tourniquets coûteux et prévient automatiquement les parents sur WhatsApp.
                </p>
              </div>
            </div>

            <div className="grid-2">
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label className="field-label">Élève scanné au portail</label>
                  <select className="select" value={scanCode} onChange={(e) => setScanCode(e.target.value)}>
                    {students.map((s) => (
                      <option key={s.csuCode} value={s.csuCode}>
                        {s.csuCode} · {s.firstName} {s.lastName} ({s.className})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="action-grid-2">
                  <button type="button" className="btn btn-emerald" onClick={() => handleScanAttendance('ENTREE')}>
                    <CheckCircle2 size={15} /> Pointer entrée
                  </button>
                  <button type="button" className="btn btn-cobalt" onClick={() => handleScanAttendance('SORTIE')}>
                    <Clock size={15} /> Pointer sortie
                  </button>
                  <button
                    type="button"
                    className="btn"
                    style={{ background: '#D97706', color: '#fff' }}
                    onClick={() => handleScanAttendance('RETARD')}
                  >
                    <Clock size={15} /> Signaler retard
                  </button>
                  <button type="button" className="btn btn-crimson" onClick={() => handleScanAttendance('ABSENCE')}>
                    <AlertTriangle size={15} /> Signaler absence
                  </button>
                </div>

                {(() => {
                  const st = students.find((s) => s.csuCode === scanCode);
                  if (!st) return null;
                  const sch = schools.find((x) => x.id === st.schoolId);
                  return (
                    <div className="info-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>
                          {st.firstName} {st.lastName} · {st.className}
                        </div>
                        <div style={{ fontSize: '0.77rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                          {sch?.name} · Parent : {st.parentName} ({st.parentPhone})
                        </div>
                      </div>
                      <span className="pill-badge pill-green">CSU {st.csuStatus}</span>
                    </div>
                  );
                })()}

                {lastAlert && (
                  <div style={{ background: 'var(--emerald-tint)', border: '1px solid #a7f3d0', borderRadius: '12px', padding: '1rem' }}>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--emerald)' }}>
                      Message prêt pour {lastAlert.parentName} ({lastAlert.parentPhone})
                    </div>
                    <p style={{ fontSize: '0.83rem', margin: '0.4rem 0 0.75rem', color: 'var(--ink)' }}>{lastAlert.message}</p>
                    <a href={lastAlert.whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn btn-emerald">
                      Envoyer l’alerte WhatsApp <ArrowUpRight size={15} />
                    </a>
                  </div>
                )}
              </div>

              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1rem' }}>Journal des pointages &amp; pont CSU</h3>
                  <span style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
                    {(bootstrap?.attendanceLogs || []).length} enregistrements
                  </span>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Élève &amp; Carte</th>
                        <th>Statut</th>
                        <th>Détail &amp; Heure</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(bootstrap?.attendanceLogs || []).slice(0, 12).map((log) => {
                        const st = students.find((s) => s.csuCode === log.studentCsuCode);
                        const pillCls =
                          log.eventType === 'ENTREE' || log.eventType === 'PRESENT' || log.eventType === 'SORTIE'
                            ? 'pill-green'
                            : log.eventType === 'ABSENCE_JUSTIFIEE_CSU'
                              ? 'pill-blue'
                              : log.eventType === 'RETARD'
                                ? 'pill-amber'
                                : 'pill-red';
                        return (
                          <tr key={log.id}>
                            <td className="nowrap">
                              <div className="mono" style={{ fontWeight: 700, fontSize: '0.77rem', color: 'var(--ink)' }}>
                                {log.studentCsuCode}
                              </div>
                              {st && (
                                <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', marginTop: 1 }}>
                                  {st.firstName} {st.lastName} · {st.className}
                                </div>
                              )}
                            </td>
                            <td className="nowrap">
                              <span className={`pill-badge ${pillCls}`}>
                                {formatEventLabel(log.eventType)}
                              </span>
                            </td>
                            <td style={{ fontSize: '0.8rem', color: 'var(--ink-soft)', lineHeight: 1.4 }}>
                              <div>{log.note}</div>
                              <div style={{ fontSize: '0.71rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                                {new Date(log.eventTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · {log.scannedBy}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== ONGLET 3 : ÉCOLES & PONT MÉDICAL CSU ==================== */}
        {tab === 'schools' && (
          <div>
            <div className="section-head">
              <div>
                <div className="eyebrow">
                  <span className="eyebrow-dot" /> Administration écoles &amp; daaras modernes
                </div>
                <h2 className="section-title">Enrôlement élèves, notes &amp; pont médical CSU</h2>
              </div>
            </div>

            <div className="grid-2">
              <form className="card" onSubmit={handleCreateStudent} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <h3 style={{ margin: 0, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <UserPlus size={18} color="#065f46" /> Inscrire un élève (Carte Dual QR 2 000 FCFA)
                </h3>
                <div>
                  <label className="field-label">Établissement</label>
                  <select className="select" value={studentForm.schoolId} onChange={(e) => setStudentForm({ ...studentForm, schoolId: e.target.value })}>
                    {schools.map((sch) => (
                      <option key={sch.id} value={sch.id}>
                        {sch.name} ({sch.commune})
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                  <div>
                    <label className="field-label">Prénom</label>
                    <input className="input" required placeholder="Ex: Fatou" value={studentForm.firstName} onChange={(e) => setStudentForm({ ...studentForm, firstName: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Nom</label>
                    <input className="input" required placeholder="Ex: Seck" value={studentForm.lastName} onChange={(e) => setStudentForm({ ...studentForm, lastName: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                  <div>
                    <label className="field-label">Classe / Niveau</label>
                    <input className="input" required value={studentForm.className} onChange={(e) => setStudentForm({ ...studentForm, className: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Groupe sanguin</label>
                    <input className="input" value={studentForm.bloodGroup} onChange={(e) => setStudentForm({ ...studentForm, bloodGroup: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                  <div>
                    <label className="field-label">Nom du parent</label>
                    <input className="input" required placeholder="Nom complet" value={studentForm.parentName} onChange={(e) => setStudentForm({ ...studentForm, parentName: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Téléphone parent</label>
                    <input className="input" required placeholder="77 000 00 00" value={studentForm.parentPhone} onChange={(e) => setStudentForm({ ...studentForm, parentPhone: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="field-label">Alerte vitale SOS (allergies, asthme, drépanocytose)</label>
                  <input className="input" value={studentForm.emergencyAlert} onChange={(e) => setStudentForm({ ...studentForm, emergencyAlert: e.target.value })} />
                </div>
                <button type="submit" className="btn btn-emerald">
                  Enregistrer et générer la carte Dual QR
                </button>
              </form>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <form className="card" onSubmit={handleMedicalExcuse} style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                  <h3 style={{ margin: 0, fontSize: '0.98rem', display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--cobalt)' }}>
                    <FileCheck2 size={18} /> Pont « Soin CSU → Absence justifiée »
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.79rem', color: 'var(--ink-muted)' }}>
                    Attestation QR émise par la structure conventionnée SenMutuelles : justifie l’absence sans révéler la pathologie à l’établissement.
                  </p>
                  <select className="select" value={medForm.csuCode} onChange={(e) => setMedForm({ ...medForm, csuCode: e.target.value })}>
                    {students.map((s) => (
                      <option key={s.csuCode} value={s.csuCode}>
                        {s.csuCode} · {s.firstName} {s.lastName}
                      </option>
                    ))}
                  </select>
                  <input className="input" value={medForm.facilityName} onChange={(e) => setMedForm({ ...medForm, facilityName: e.target.value })} />
                  <button type="submit" className="btn btn-cobalt">
                    Valider certificat d’absence CSU
                  </button>
                </form>

                <form className="card" onSubmit={handleAddGrade} style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                  <h3 style={{ margin: 0, fontSize: '0.98rem' }}>Saisie rapide d’une note</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem' }}>
                    <select className="select" value={gradeForm.csuCode} onChange={(e) => setGradeForm({ ...gradeForm, csuCode: e.target.value })}>
                      {students.map((s) => (
                        <option key={s.csuCode} value={s.csuCode}>
                          {s.firstName} {s.lastName}
                        </option>
                      ))}
                    </select>
                    <input className="input" placeholder="Matière" value={gradeForm.subject} onChange={(e) => setGradeForm({ ...gradeForm, subject: e.target.value })} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: '0.55rem' }}>
                    <input className="input num" type="number" step="0.5" min="0" max="20" value={gradeForm.score} onChange={(e) => setGradeForm({ ...gradeForm, score: e.target.value })} />
                    <input className="input" placeholder="Appréciation" value={gradeForm.comment} onChange={(e) => setGradeForm({ ...gradeForm, comment: e.target.value })} />
                  </div>
                  <button type="submit" className="btn btn-ink">
                    Enregistrer la note
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* ==================== ONGLET 4 : ESPACE PARENT (WOLOF DAKAR & FR) ==================== */}
        {tab === 'parent' && selectedParentStudent && (
          <div>
            <div className="section-head">
              <div>
                <div className="eyebrow">
                  <span className="eyebrow-dot" /> Inclusion linguistique totale
                </div>
                <h2 className="section-title">Espace Parent vocal en Wolof de Dakar &amp; Français</h2>
                <p className="section-sub">
                  Chaque parent peut écouter les notes, présences et le statut de la carte sanitaire de son enfant en wolof de Dakar en un clic.
                </p>
              </div>
              {user.role !== 'PARENT' && (
                <select className="select" style={{ width: 'auto', minWidth: '250px' }} value={parentCode} onChange={(e) => setParentCode(e.target.value)}>
                  {students.map((s) => (
                    <option key={s.csuCode} value={s.csuCode}>
                      {s.firstName} {s.lastName} · Parent : {s.parentName}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {(() => {
              const pGrades = (bootstrap?.grades || []).filter((g) => g.studentCsuCode === selectedParentStudent.csuCode);
              const pSchool = schools.find((s) => s.id === selectedParentStudent.schoolId);
              const pAtt = (bootstrap?.attendanceLogs || []).find((a) => a.studentCsuCode === selectedParentStudent.csuCode);
              const totC = pGrades.reduce((s, g) => s + Number(g.coefficient || 1), 0);
              const totP = pGrades.reduce((s, g) => s + Number(g.score || 0) * Number(g.coefficient || 1), 0);
              const pAvg = totC > 0 ? (totP / totC).toFixed(2) : null;
              return (
                <div className="kpi-grid" style={{ marginBottom: '1rem' }}>
                  <div className="kpi-card">
                    <div className="kpi-label">Élève suivi</div>
                    <div className="kpi-value" style={{ fontSize: '1.15rem' }}>
                      {selectedParentStudent.firstName} {selectedParentStudent.lastName}
                    </div>
                    <div className="kpi-sub">
                      {selectedParentStudent.className} · {pSchool?.name}
                    </div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">Moyenne pondérée</div>
                    <div className="kpi-value" style={{ color: 'var(--emerald)' }}>
                      {pAvg ? `${pAvg} / 20` : 'En cours'}
                    </div>
                    <div className="kpi-sub">{pGrades.length} évaluation(s) enregistrée(s)</div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">Santé &amp; Dernier pointage</div>
                    <div className="kpi-value" style={{ fontSize: '1.15rem', color: 'var(--cobalt)' }}>
                      CMU {selectedParentStudent.csuStatus}
                    </div>
                    <div className="kpi-sub">
                      {pAtt ? `${formatEventLabel(pAtt.eventType)} · ${new Date(pAtt.eventTime).toLocaleDateString('fr-FR')}` : 'Assiduité régulière'}
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
                <button
                  type="button"
                  disabled={speaking}
                  className="btn btn-emerald"
                  onClick={() => speakParentSummary(selectedParentStudent, 'wo')}
                >
                  <Volume2 size={16} /> {speaking ? 'Lecture vocale...' : 'Déggal ci Wolof (Écouter en Wolof de Dakar)'}
                </button>
                <button
                  type="button"
                  disabled={speaking}
                  className="btn btn-outline"
                  onClick={() => speakParentSummary(selectedParentStudent, 'fr')}
                >
                  <Volume2 size={16} /> Écouter le bilan en Français
                </button>
                <button
                  type="button"
                  className="btn btn-cobalt"
                  style={{ marginLeft: 'auto' }}
                  onClick={() => {
                    setCodeInput(selectedParentStudent.csuCode);
                    setTab('profile');
                  }}
                >
                  <Award size={15} /> Voir le bulletin complet &amp; emploi du temps
                </button>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Matière</th>
                      <th>Évaluation</th>
                      <th>Coeff.</th>
                      <th>Note</th>
                      <th>Période</th>
                      <th>Appréciation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(bootstrap?.grades || [])
                      .filter((g) => g.studentCsuCode === selectedParentStudent.csuCode)
                      .map((g) => (
                        <tr key={g.id}>
                          <td style={{ fontWeight: 700 }}>{g.subject}</td>
                          <td className="nowrap">
                            <span className="pill-badge pill-blue">{formatEvalLabel(g.evalType)}</span>
                          </td>
                          <td className="num">{g.coefficient || 1}</td>
                          <td className="num nowrap" style={{ fontWeight: 800, color: 'var(--emerald)' }}>
                            {g.score} / {g.maxScore}
                          </td>
                          <td className="nowrap">{g.period || g.trimester}</td>
                          <td style={{ color: 'var(--ink-soft)' }}>{g.comment}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================== ONGLET 5 : TABLEAU DE BORD VILLE DE DAKAR ==================== */}
        {tab === 'ville' && villeData && (
          <div>
            <div className="section-head">
              <div>
                <div className="eyebrow">
                  <span className="eyebrow-dot" /> Convention Ville de Dakar · UDMSDK &amp; MSDD
                </div>
                <h2 className="section-title">Pilotage municipal CMU-Élèves</h2>
                <p className="section-sub">
                  {villeData.mayor} · Suivi consolidé des établissements scolaires, des daaras modernes et des cartes double accès à 2 000 FCFA.
                </p>
              </div>
              <span className="pill pill-emerald">Données temps réel</span>
            </div>

            <div className="grid-4" style={{ marginBottom: '1.15rem' }}>
              <div className="kpi-card">
                <span className="kpi-label">Écoles &amp; Daaras connectés</span>
                <span className="kpi-val num">{villeData.totalSchools}</span>
                <span className="kpi-foot">Public, privé et daaras modernes</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Élèves couverts CSU</span>
                <span className="kpi-val num" style={{ color: 'var(--emerald)' }}>
                  {villeData.activeCsu} / {villeData.totalStudents}
                </span>
                <span className="kpi-foot">Taux de couverture : {villeData.coverageRatePct} %</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Budget cartes (2 000 F)</span>
                <span className="kpi-val num" style={{ color: 'var(--cobalt)' }}>
                  {villeData.totalBudgetCardsFcfa.toLocaleString('fr-FR')} F
                </span>
                <span className="kpi-foot">Double accès scolaire &amp; sanitaire</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Justificatifs médicaux CSU</span>
                <span className="kpi-val num" style={{ color: 'var(--ochre)' }}>
                  {villeData.justifiedMedicalAbsences}
                </span>
                <span className="kpi-foot">Vérifiés par QR sans secret médical</span>
              </div>
            </div>

            <div className="card">
              <h3 style={{ margin: '0 0 0.85rem', fontSize: '1rem' }}>Répartition par commune de Dakar</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Commune</th>
                      <th>Établissements</th>
                      <th>Dont Daaras modernes</th>
                      <th>Élèves enrôlés</th>
                      <th>Cartes CSU actives</th>
                    </tr>
                  </thead>
                  <tbody>
                    {villeData.communes.map((c) => (
                      <tr key={c.commune}>
                        <td style={{ fontWeight: 700 }}>{c.commune}</td>
                        <td className="num">{c.schools}</td>
                        <td className="num">{c.daaras}</td>
                        <td className="num">{c.students}</td>
                        <td>
                          <span className="pill pill-emerald">{c.activeCsu} actives</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
        {/* ==================== ONGLET V2 : PROFIL ÉLÈVE & BULLETIN ==================== */}
        {tab === 'profile' && (
          <StudentProfileView
            bootstrap={bootstrap}
            apiBase={API_BASE}
            initialCode={user.studentCsuCode || codeInput}
            lockedStudentCode={user.role === 'STUDENT' || user.role === 'PARENT' ? user.studentCsuCode : null}
            notify={notify}
          />
        )}

        {/* ==================== ONGLET V2 : ESPACE PROFESSEUR MOBILE ==================== */}
        {tab === 'teacher' && (
          <TeacherSpaceView
            bootstrap={bootstrap}
            apiBase={API_BASE}
            isOnline={isOnline}
            queueOfflineOp={queueOfflineOp}
            onRefresh={loadAll}
            lockedTeacherId={user.role === 'TEACHER' ? user.teacherId : null}
            notify={notify}
          />
        )}

        {/* ==================== ONGLET V2 : ADMINISTRATION & VIE SCOLAIRE ==================== */}
        {tab === 'admin' && (
          <AdminSchoolView
            bootstrap={bootstrap}
            apiBase={API_BASE}
            isOnline={isOnline}
            queueOfflineOp={queueOfflineOp}
            onRefresh={loadAll}
            lockedSchoolId={user.role === 'SCHOOL_ADMIN' ? user.schoolId : null}
            notify={notify}
            onStudentCreated={(newCode) => {
              setCodeInput(newCode);
              setScanCode(newCode);
              setParentCode(newCode);
              loadQrBundle(newCode);
            }}
          />
        )}

        {/* ==================== ONGLET V2.5 : ACCÈS & IDENTIFIANTS IMPRIMABLES ==================== */}
        {tab === 'credentials' && (
          <AccessCredentialsView
            apiBase={API_BASE}
            token={token}
            user={user}
            onRefresh={loadAll}
            notify={notify}
          />
        )}

      </main>

      <footer className="footer-bar">
        <div className="footer-inner">
          <span>
            <strong>SenÉcole CSU</strong> · Multi-Établissements &amp; Carte CMU-Élèves (2 000 FCFA) · Ville de Dakar / UDMSDK &amp; MSDD
          </span>
          <span>Interconnecté avec SenMutuelles · Conforme CDP Sénégal (Loi 2008-12)</span>
        </div>
      </footer>
        </div>
      </div>

      {/* BARRE DE NAVIGATION BASSE MOBILE (THUMB-DRIVEN UX) */}
      <nav className="mobile-bottom-nav" aria-label="Navigation mobile rapide">
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-bottom-btn ${tab === item.id ? 'active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              <Icon size={18} />
              <span>{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
