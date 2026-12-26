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
} from 'lucide-react';

const API_BASE =
  typeof window !== 'undefined' && window.location.pathname.startsWith('/senecole')
    ? '/senecole/api'
    : '/api';

export default function App() {
  const [tab, setTab] = useState('dual-qr');
  const [bootstrap, setBootstrap] = useState(null);
  const [villeData, setVilleData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Dual QR State
  const [codeInput, setCodeInput] = useState('DKR-ELV-2026-0001');
  const [bundle, setBundle] = useState(null);
  const [cardFace, setCardFace] = useState('recto');
  const [qrDataUrl, setQrDataUrl] = useState('');

  // Attendance Scan State
  const [scanCode, setScanCode] = useState('DKR-ELV-2026-0001');
  const [lastAlert, setLastAlert] = useState(null);

  // Forms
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

  // Parent Voice State
  const [parentCode, setParentCode] = useState('DKR-ELV-2026-0001');
  const [speaking, setSpeaking] = useState(false);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? '' : prev)), 4500);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, vRes] = await Promise.all([
        fetch(`${API_BASE}/bootstrap`),
        fetch(`${API_BASE}/ville-dakar/dashboard`),
      ]);
      if (bRes.ok) {
        const b = await bRes.json();
        setBootstrap(b);
      }
      if (vRes.ok) {
        setVilleData(await vRes.json());
      }
    } catch {
      notify('Serveur backend non joignable sur le port 4100.');
    } finally {
      setLoading(false);
    }
  }, []);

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
      const url = await QRCode.toDataURL(qrPayload, { width: 160, margin: 1 });
      setQrDataUrl(url);
    } catch {
      notify('Erreur lors du scan de la carte.');
    }
  }, []);

  useEffect(() => {
    loadAll();
    loadQrBundle('DKR-ELV-2026-0001');
  }, [loadAll, loadQrBundle]);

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
      notify(`Pointage ${eventType} enregistré et alerte parent prête.`);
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
      notify(`Élève inscrit ! Carte Dual QR créée : ${data.student.csuCode}`);
      setStudentForm({
        ...studentForm,
        firstName: '',
        lastName: '',
        parentName: '',
        parentPhone: '',
      });
      setCodeInput(data.student.csuCode);
      setScanCode(data.student.csuCode);
      setParentCode(data.student.csuCode);
      await loadAll();
      await loadQrBundle(data.student.csuCode);
    } catch {
      notify('Erreur création élève.');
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
      notify('Note enregistrée dans le dossier scolaire.');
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
      notify(`Absence justifiée automatiquement (${data.certificateRef}, secret médical protégé).`);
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
      // Fallback FR only
    }

    if (lang === 'fr' && 'speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'fr-FR';
      u.onend = () => setSpeaking(false);
      window.speechSynthesis.speak(u);
    } else {
      setSpeaking(false);
      notify('Voix Wolof momentanément indisponible (vérifiez la connexion internet).');
    }
  };

  const printDualCard = () => {
    if (!bundle) return;
    const { student, school } = bundle;
    const win = window.open('', '_blank', 'width=840,height=560');
    if (!win) return;
    win.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"/><title>Carte CMU-Élèves ${student.csuCode}</title></head><body style="font-family:Segoe UI,Arial,sans-serif;padding:24px;display:flex;gap:24px;flex-wrap:wrap;justify-content:center;background:#f8fafc">
      <div style="width:360px;height:225px;border-radius:14px;padding:18px;color:#fff;background:linear-gradient(135deg,#0b2545,#1d4ed8);display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box">
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700"><span>VILLE DE DAKAR · CARTE SCOLAIRE</span><span>2026-2027</span></div>
        <div><div style="font-size:18px;font-weight:800">${student.firstName} ${student.lastName}</div><div style="font-size:12px;opacity:.9">${school?.name || ''} (${student.className})</div><div style="font-size:11px;margin-top:6px">Parent : ${student.parentName} · ${student.parentPhone}</div></div>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;border-top:1px solid rgba(255,255,255,.25);padding-top:8px"><span>Matricule : ${student.csuCode}</span><span>RECTO SCOLAIRE</span></div>
      </div>
      <div style="width:360px;height:225px;border-radius:14px;padding:18px;color:#fff;background:linear-gradient(135deg,#064e3b,#059669);display:flex;justify-content:space-between;align-items:center;box-sizing:border-box">
        <div style="max-width:210px"><div style="font-size:11px;font-weight:700">CARTE SANITAIRE CMU-ÉLÈVES</div><div style="font-size:14px;font-weight:800;margin-top:6px">UDMSDK / MSDD · SenMutuelles</div><div style="font-size:11px;margin-top:6px">Prise en charge 80 % à 100 % soins &amp; 50 % pharmacie</div><div style="font-size:11px;margin-top:8px">Groupe : ${student.bloodGroup} · SOS : ${student.parentPhone}</div><div style="font-size:10px;margin-top:6px;opacity:.85">Carte double accès : 2 000 FCFA/an</div></div>
        <div style="background:#fff;padding:6px;border-radius:10px;text-align:center"><img src="${qrDataUrl}" width="110" height="110"/><div style="color:#064e3b;font-size:9px;font-weight:800;margin-top:2px">QR SCOLAIRE + SANTÉ</div></div>
      </div>
      <div style="width:100%;text-align:center;margin-top:16px"><button onclick="window.print()" style="padding:10px 20px;background:#0b5d3b;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer">Imprimer Recto / Verso</button></div>
    </body></html>`);
    win.document.close();
  };

  const students = bootstrap?.students || [];
  const schools = bootstrap?.schools || [];
  const selectedParentStudent = students.find((s) => s.csuCode === parentCode) || students[0];

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-badge">CSU</div>
            <div>
              <h1>SenÉcole CSU · Carte CMU-Élèves (2 000 FCFA)</h1>
              <p>Ville de Dakar · UDMSDK / MSDD · Double Accès Scolaire &amp; Sanitaire SenMutuelles</p>
            </div>
          </div>

          <nav className="nav-tabs">
            {[
              { id: 'dual-qr', label: 'Double Porte QR', icon: QrCode },
              { id: 'attendance', label: 'Pointage & Alertes', icon: Clock },
              { id: 'schools', label: 'Écoles & Pont CSU', icon: GraduationCap },
              { id: 'parent', label: 'Parent (Wolof/FR)', icon: Volume2 },
              { id: 'ville', label: 'Ville de Dakar', icon: Building2 },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`nav-btn ${tab === item.id ? 'active' : ''}`}
                >
                  <Icon size={15} /> {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="main-wrap">
        {toast && (
          <div
            style={{
              background: '#064e3b',
              color: '#ffffff',
              padding: '0.7rem 1rem',
              borderRadius: '12px',
              marginBottom: '1rem',
              fontSize: '0.84rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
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

        {loading && !bootstrap ? (
          <div className="card" style={{ textAlign: 'center', padding: '2.5rem' }}>
            <RefreshCw size={24} /> Chargement de la plateforme SenÉcole CSU...
          </div>
        ) : null}

        {/* ==================== ONGLET 1 : DOUBLE PORTE QR & CARTE PHYSIQUE ==================== */}
        {tab === 'dual-qr' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="card">
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Scan &amp; Vérification Double Porte (1 seul QR Code)</h2>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: 'var(--muted)' }}>
                    Sélectionnez ou scannez un code carte CMU-Élèves pour ouvrir l’Accès Sanitaire (SenMutuelles) ou l’Accès Scolaire (cloisons CDP Loi 2008-12).
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <select
                    className="select"
                    style={{ width: 'auto', minWidth: '220px' }}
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
                  <button type="button" className="btn btn-green" onClick={() => loadQrBundle(codeInput)}>
                    <QrCode size={16} /> Vérifier
                  </button>
                </div>
              </div>
            </div>

            {bundle && (
              <>
                <div className="grid-2">
                  {/* Aperçu Carte Physique Recto / Verso */}
                  <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <strong style={{ fontSize: '0.92rem' }}>Carte Physique CMU-Élèves (2 000 FCFA/an)</strong>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          type="button"
                          className={`btn ${cardFace === 'recto' ? 'btn-sky' : 'btn-outline'}`}
                          onClick={() => setCardFace('recto')}
                        >
                          Recto Scolaire
                        </button>
                        <button
                          type="button"
                          className={`btn ${cardFace === 'verso' ? 'btn-green' : 'btn-outline'}`}
                          onClick={() => setCardFace('verso')}
                        >
                          Verso Sanitaire
                        </button>
                      </div>
                    </div>

                    {cardFace === 'recto' ? (
                      <div className="physical-card recto">
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontWeight: 800, opacity: 0.9 }}>
                          <span>VILLE DE DAKAR · CARTE SCOLAIRE OFFICIELLE</span>
                          <span>2026-2027</span>
                        </div>
                        <div>
                          <div style={{ fontSize: '1.25rem', fontWeight: 850 }}>
                            {bundle.student.firstName} {bundle.student.lastName}
                          </div>
                          <div style={{ fontSize: '0.86rem', opacity: 0.95 }}>
                            {bundle.school?.name} · Classe : <strong>{bundle.student.className}</strong>
                          </div>
                          <div style={{ fontSize: '0.78rem', marginTop: '0.45rem', opacity: 0.9 }}>
                            Commune : {bundle.school?.commune} · Parent : {bundle.student.parentName} ({bundle.student.parentPhone})
                          </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.25)', paddingTop: '0.5rem', fontSize: '0.75rem' }}>
                          <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{bundle.student.csuCode}</span>
                          <span>RECTO · IDENTITÉ SCOLAIRE</span>
                        </div>
                      </div>
                    ) : (
                      <div className="physical-card verso">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.8rem' }}>
                          <div>
                            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#bbf7d0' }}>
                              CARTE SANITAIRE CMU-ÉLÈVES · SENMUTUELLES
                            </div>
                            <div style={{ fontSize: '1rem', fontWeight: 850, marginTop: '0.35rem' }}>
                              UDMSDK / MSDD · Ville de Dakar
                            </div>
                            <div style={{ fontSize: '0.78rem', marginTop: '0.35rem', opacity: 0.95 }}>
                              80 % à 100 % soins &amp; consultations · 50 % pharmacie
                            </div>
                            <div style={{ fontSize: '0.76rem', marginTop: '0.5rem', background: 'rgba(0,0,0,0.2)', padding: '0.35rem 0.55rem', borderRadius: '8px' }}>
                              Groupe : <strong>{bundle.student.bloodGroup}</strong> · SOS : <strong>{bundle.student.parentPhone}</strong>
                            </div>
                          </div>
                          {qrDataUrl && (
                            <div style={{ background: '#ffffff', padding: '0.4rem', borderRadius: '10px', textAlign: 'center', flexShrink: 0 }}>
                              <img src={qrDataUrl} alt="QR Code Dual CMU-Élèves" width={108} height={108} style={{ display: 'block' }} />
                              <span style={{ color: '#064e3b', fontSize: '0.62rem', fontWeight: 800 }}>QR SCOLAIRE + SANTÉ</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <button type="button" className="btn btn-outline" onClick={printDualCard}>
                      <Printer size={15} /> Imprimer la carte Recto / Verso
                    </button>
                  </div>

                  {/* Double Porte : Sanitaire (SenMutuelles + SOS) vs Scolaire */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                    {/* Porte 1 : Sanitaire */}
                    <div className="card" style={{ borderLeft: '4px solid var(--green)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <strong style={{ color: 'var(--green)', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                          <HeartPulse size={18} /> Porte 1 : Accès Sanitaire (SenMutuelles)
                        </strong>
                        <span className="badge badge-green">
                          <ShieldCheck size={13} /> CSU {bundle.student.csuStatus}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.8rem', color: 'var(--muted)', margin: '0.45rem 0 0.7rem' }}>
                        Réservé aux structures sanitaires et pharmacies conventionnées (aucune donnée scolaire exposée).
                      </p>

                      <div className="sos-box">
                        <div style={{ fontSize: '0.76rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <AlertTriangle size={15} /> FICHE D’URGENCE VITALE « SOS ÉCOLE » (HORS-LIGNE)
                        </div>
                        <div style={{ fontSize: '0.82rem', marginTop: '0.35rem' }}>
                          <strong>Groupe sanguin :</strong> {bundle.student.bloodGroup} · <strong>Alerte :</strong> {bundle.student.emergencyAlert}
                        </div>
                        <div style={{ fontSize: '0.78rem', marginTop: '0.25rem' }}>
                          <strong>Structure conventionnée proche :</strong> {bundle.student.nearestFacility}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.75rem' }}>
                        <a
                          href={bundle.dualQr.sanitaryUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-green"
                        >
                          <ExternalLink size={15} /> Ouvrir la fiche CSU sur SenMutuelles
                        </a>
                        <a href={`tel:${bundle.student.parentPhone.replace(/\s+/g, '')}`} className="btn btn-red">
                          <PhoneCall size={15} /> Appeler parent ({bundle.student.parentPhone})
                        </a>
                      </div>
                    </div>

                    {/* Porte 2 : Scolaire */}
                    <div className="card" style={{ borderLeft: '4px solid var(--sky)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <strong style={{ color: 'var(--sky)', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                          <GraduationCap size={18} /> Porte 2 : Accès Scolaire (Secret médical isolé)
                        </strong>
                        <span className="badge badge-sky">
                          Moyenne : {bundle.averageScore !== null ? `${bundle.averageScore}/20` : 'En cours'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.82rem', marginTop: '0.6rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                        <div>
                          <strong>Établissement :</strong> {bundle.school?.name} ({bundle.school?.schoolType})
                        </div>
                        <div>
                          <strong>Dernier pointage :</strong>{' '}
                          {bundle.attendance[0]
                            ? `${bundle.attendance[0].eventType} · ${new Date(bundle.attendance[0].eventTime).toLocaleString('fr-FR')}`
                            : 'Aucun pointage'}
                        </div>
                        <div>
                          <strong>Absences justifiées par soin CSU :</strong> {bundle.medicalExcuses.length} certificat(s) vérifié(s)
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ==================== ONGLET 2 : POINTAGE QR & ALERTES PARENTS ==================== */}
        {tab === 'attendance' && (
          <div className="grid-2">
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.08rem' }}>Pointage Portail QR (Sans tourniquet coûteux)</h2>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--muted)' }}>
                Le surveillant scanne la carte CMU-Élèves avec son smartphone : l’arrivée ou la sortie est horodatée et le message WhatsApp parent est généré automatiquement.
              </p>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                  Élève scanné
                </label>
                <select className="select" value={scanCode} onChange={(e) => setScanCode(e.target.value)}>
                  {students.map((s) => (
                    <option key={s.csuCode} value={s.csuCode}>
                      {s.csuCode} · {s.firstName} {s.lastName} ({s.className})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                <button type="button" className="btn btn-green" onClick={() => handleScanAttendance('ENTREE')}>
                  <CheckCircle2 size={16} /> Scanner Entrée École
                </button>
                <button type="button" className="btn btn-sky" onClick={() => handleScanAttendance('SORTIE')}>
                  <Clock size={16} /> Scanner Sortie École
                </button>
                <button type="button" className="btn btn-red" onClick={() => handleScanAttendance('ABSENCE')}>
                  <AlertTriangle size={16} /> Signaler Absence
                </button>
              </div>

              {lastAlert && (
                <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '12px', padding: '0.9rem' }}>
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#065f46' }}>
                    Notification prête pour {lastAlert.parentName} ({lastAlert.parentPhone})
                  </div>
                  <p style={{ fontSize: '0.82rem', margin: '0.4rem 0 0.7rem', color: '#0f172a' }}>{lastAlert.message}</p>
                  <a href={lastAlert.whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn btn-green">
                    Envoyer l’alerte sur WhatsApp
                  </a>
                </div>
              )}
            </div>

            <div className="card">
              <h3 style={{ margin: '0 0 0.75rem', fontSize: '1rem' }}>Journal des pointages &amp; pont médical CSU</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Carte</th>
                      <th>Statut</th>
                      <th>Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(bootstrap?.attendanceLogs || []).slice(0, 12).map((log) => (
                      <tr key={log.id}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>{log.studentCsuCode}</td>
                        <td>
                          <span
                            className={`badge ${
                              log.eventType === 'ENTREE'
                                ? 'badge-green'
                                : log.eventType === 'ABSENCE_JUSTIFIEE_CSU'
                                  ? 'badge-sky'
                                  : log.eventType === 'ABSENCE'
                                    ? 'badge-red'
                                    : 'badge-amber'
                            }`}
                          >
                            {log.eventType}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{log.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================== ONGLET 3 : ÉCOLES, ÉLÈVES & PONT MÉDICAL CSU ==================== */}
        {tab === 'schools' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="grid-2">
              <form className="card" onSubmit={handleCreateStudent} style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <h3 style={{ margin: 0, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <UserPlus size={18} color="#0b5d3b" /> Inscrire un élève (Carte Dual QR 2 000 FCFA)
                </h3>
                <select
                  className="select"
                  value={studentForm.schoolId}
                  onChange={(e) => setStudentForm({ ...studentForm, schoolId: e.target.value })}
                >
                  {schools.map((sch) => (
                    <option key={sch.id} value={sch.id}>
                      {sch.name} ({sch.commune})
                    </option>
                  ))}
                </select>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <input
                    className="input"
                    required
                    placeholder="Prénom de l’élève"
                    value={studentForm.firstName}
                    onChange={(e) => setStudentForm({ ...studentForm, firstName: e.target.value })}
                  />
                  <input
                    className="input"
                    required
                    placeholder="Nom"
                    value={studentForm.lastName}
                    onChange={(e) => setStudentForm({ ...studentForm, lastName: e.target.value })}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <input
                    className="input"
                    required
                    placeholder="Classe (ex: CM2 A)"
                    value={studentForm.className}
                    onChange={(e) => setStudentForm({ ...studentForm, className: e.target.value })}
                  />
                  <input
                    className="input"
                    placeholder="Groupe sanguin (ex: O+)"
                    value={studentForm.bloodGroup}
                    onChange={(e) => setStudentForm({ ...studentForm, bloodGroup: e.target.value })}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <input
                    className="input"
                    required
                    placeholder="Nom du parent"
                    value={studentForm.parentName}
                    onChange={(e) => setStudentForm({ ...studentForm, parentName: e.target.value })}
                  />
                  <input
                    className="input"
                    required
                    placeholder="Téléphone parent (77...)"
                    value={studentForm.parentPhone}
                    onChange={(e) => setStudentForm({ ...studentForm, parentPhone: e.target.value })}
                  />
                </div>
                <input
                  className="input"
                  placeholder="Alerte médicale vitale (allergie, asthme, drépanocytose...)"
                  value={studentForm.emergencyAlert}
                  onChange={(e) => setStudentForm({ ...studentForm, emergencyAlert: e.target.value })}
                />
                <button type="submit" className="btn btn-green">
                  Créer l’élève &amp; générer la carte Dual QR
                </button>
              </form>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <form className="card" onSubmit={handleMedicalExcuse} style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', borderLeft: '4px solid var(--sky)' }}>
                  <h3 style={{ margin: 0, fontSize: '0.98rem', display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--sky)' }}>
                    <FileCheck2 size={18} /> Pont « Soin CSU → Absence Justifiée » (Sans secret médical)
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--muted)' }}>
                    Émis par la structure agréée SenMutuelles : justifie l’absence à l’école par certificat QR sans jamais révéler la maladie.
                  </p>
                  <select className="select" value={medForm.csuCode} onChange={(e) => setMedForm({ ...medForm, csuCode: e.target.value })}>
                    {students.map((s) => (
                      <option key={s.csuCode} value={s.csuCode}>
                        {s.csuCode} · {s.firstName} {s.lastName}
                      </option>
                    ))}
                  </select>
                  <input
                    className="input"
                    value={medForm.facilityName}
                    onChange={(e) => setMedForm({ ...medForm, facilityName: e.target.value })}
                    placeholder="Structure sanitaire agréée"
                  />
                  <button type="submit" className="btn btn-sky">
                    Émettre certificat d’absence vérifié CSU
                  </button>
                </form>

                <form className="card" onSubmit={handleAddGrade} style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <h3 style={{ margin: 0, fontSize: '0.98rem' }}>Saisie rapide d’une note</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                    <select className="select" value={gradeForm.csuCode} onChange={(e) => setGradeForm({ ...gradeForm, csuCode: e.target.value })}>
                      {students.map((s) => (
                        <option key={s.csuCode} value={s.csuCode}>
                          {s.firstName} {s.lastName}
                        </option>
                      ))}
                    </select>
                    <input
                      className="input"
                      placeholder="Matière"
                      value={gradeForm.subject}
                      onChange={(e) => setGradeForm({ ...gradeForm, subject: e.target.value })}
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '0.5rem' }}>
                    <input
                      className="input"
                      type="number"
                      step="0.5"
                      min="0"
                      max="20"
                      value={gradeForm.score}
                      onChange={(e) => setGradeForm({ ...gradeForm, score: e.target.value })}
                    />
                    <input
                      className="input"
                      placeholder="Appréciation enseignant"
                      value={gradeForm.comment}
                      onChange={(e) => setGradeForm({ ...gradeForm, comment: e.target.value })}
                    />
                  </div>
                  <button type="submit" className="btn btn-amber">
                    Enregistrer la note
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* ==================== ONGLET 4 : ESPACE PARENT (VOIX WOLOF DAKAR & FR) ==================== */}
        {tab === 'parent' && selectedParentStudent && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Espace Parent Inclusif (Français &amp; Wolof de Dakar)</h2>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: 'var(--muted)' }}>
                  Permet à chaque parent, même non-lettré en français, d’écouter les résultats, présences et droits CSU de son enfant en wolof de Dakar.
                </p>
              </div>
              <select className="select" style={{ width: 'auto', minWidth: '240px' }} value={parentCode} onChange={(e) => setParentCode(e.target.value)}>
                {students.map((s) => (
                  <option key={s.csuCode} value={s.csuCode}>
                    {s.firstName} {s.lastName} (Parent : {s.parentName})
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
              <button
                type="button"
                disabled={speaking}
                className="btn btn-green"
                onClick={() => speakParentSummary(selectedParentStudent, 'wo')}
              >
                <Volume2 size={17} /> {speaking ? 'Lecture en cours...' : 'Déggal ci Wolof (Écouter en Wolof de Dakar)'}
              </button>
              <button
                type="button"
                disabled={speaking}
                className="btn btn-sky"
                onClick={() => speakParentSummary(selectedParentStudent, 'fr')}
              >
                <Volume2 size={17} /> Écouter le bilan en Français
              </button>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Matière</th>
                    <th>Note</th>
                    <th>Trimestre</th>
                    <th>Appréciation</th>
                  </tr>
                </thead>
                <tbody>
                  {(bootstrap?.grades || [])
                    .filter((g) => g.studentCsuCode === selectedParentStudent.csuCode)
                    .map((g) => (
                      <tr key={g.id}>
                        <td style={{ fontWeight: 700 }}>{g.subject}</td>
                        <td style={{ fontWeight: 800, color: 'var(--green)' }}>
                          {g.score} / {g.maxScore}
                        </td>
                        <td>{g.trimester}</td>
                        <td>{g.comment}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==================== ONGLET 5 : TABLEAU DE BORD VILLE DE DAKAR ==================== */}
        {tab === 'ville' && villeData && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="card" style={{ background: 'linear-gradient(135deg, #0b2545 0%, #0b5d3b 100%)', color: '#ffffff' }}>
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#bbf7d0' }}>
                CONVENTION DE PARTENARIAT · VILLE DE DAKAR / UDMSDK &amp; MSDD
              </div>
              <h2 style={{ margin: '0.3rem 0 0.2rem', fontSize: '1.3rem' }}>
                Tableau de bord consolidé CMU-Élèves · {villeData.municipality}
              </h2>
              <p style={{ margin: 0, fontSize: '0.84rem', opacity: 0.92 }}>
                {villeData.mayor} · Carte double fonctionnalité scolaire et sanitaire à 2 000 FCFA/élève
              </p>
            </div>

            <div className="grid-4">
              <div className="card">
                <div className="kpi-label">Écoles &amp; Daaras connectés</div>
                <div className="kpi-val">{villeData.totalSchools}</div>
              </div>
              <div className="card">
                <div className="kpi-label">Élèves couverts CSU</div>
                <div className="kpi-val" style={{ color: 'var(--green)' }}>
                  {villeData.activeCsu} / {villeData.totalStudents} ({villeData.coverageRatePct} %)
                </div>
              </div>
              <div className="card">
                <div className="kpi-label">Budget cartes (2 000 F)</div>
                <div className="kpi-val" style={{ color: 'var(--sky)' }}>
                  {villeData.totalBudgetCardsFcfa.toLocaleString('fr-FR')} F
                </div>
              </div>
              <div className="card">
                <div className="kpi-label">Justificatifs CSU vérifiés</div>
                <div className="kpi-val" style={{ color: 'var(--amber)' }}>
                  {villeData.justifiedMedicalAbsences}
                </div>
              </div>
            </div>

            <div className="card">
              <h3 style={{ margin: '0 0 0.75rem', fontSize: '1rem' }}>Répartition par commune de Dakar</h3>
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
                        <td>{c.schools}</td>
                        <td>{c.daaras}</td>
                        <td>{c.students}</td>
                        <td>
                          <span className="badge badge-green">{c.activeCsu} actives</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="footer-bar">
        SenÉcole CSU · Carte CMU-Élèves (2 000 FCFA) · Interconnecté avec SenMutuelles (https://senmutuelles.cloud) · Conforme CDP Sénégal (Loi 2008-12)
      </footer>
    </div>
  );
}
