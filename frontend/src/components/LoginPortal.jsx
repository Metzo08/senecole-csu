import { useState, useEffect } from 'react';
import {
  ShieldCheck,
  GraduationCap,
  Lock,
  User,
  ArrowRight,
  Building2,
  BookOpen,
  HeartPulse,
  WifiOff,
  KeyRound,
} from 'lucide-react';

const ROLE_LABELS = {
  SUPER_ADMIN: 'Ville de Dakar',
  SCHOOL_ADMIN: 'Direction',
  TEACHER: 'Professeur',
  STUDENT: 'Élève (Lecteur)',
  PARENT: 'Parent',
};

export default function LoginPortal({ apiBase, onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState([]);

  useEffect(() => {
    fetch(`${apiBase}/auth/demo-accounts`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.accounts) setDemoAccounts(data.accounts);
      })
      .catch(() => {});
  }, [apiBase]);

  const submitLogin = async (u, p) => {
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch(`${apiBase}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: u, password: p }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Identifiants invalides.');
        setSubmitting(false);
        return;
      }
      onLoginSuccess(data.token, data.user);
    } catch {
      setError('Impossible de joindre le serveur. Vérifiez votre connexion.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitLogin(username, password);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div className="senegal-ribbon" />
      <div className="login-shell">
        {/* Colonne gauche éditoriale institutionnelle */}
        <section className="login-hero">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div className="sidebar-logo">SE</div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: '-0.02em' }}>SenÉcole CSU</div>
                <div style={{ fontSize: 12, color: '#94A3B8' }}>
                  Ville de Dakar · UDMSDK &amp; MSDD · SenMutuelles
                </div>
              </div>
            </div>

            <div style={{ marginTop: 36 }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 11px',
                  borderRadius: 999,
                  background: 'rgba(16, 185, 129, 0.16)',
                  border: '1px solid rgba(16, 185, 129, 0.35)',
                  color: '#A7F3D0',
                  fontSize: 11.5,
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                }}
              >
                <ShieldCheck size={13} /> Portail Multi-Établissements Sécurisé
              </span>
              <h1>
                La vie scolaire souveraine, reliée à la carte CMU-Élèves.
              </h1>
              <p style={{ color: '#CBD5E1', fontSize: 14.5, maxWidth: 520, lineHeight: 1.65 }}>
                Élémentaire, Collège, Lycée et Daaras modernes : chaque établissement dispose de son espace privé, chaque professeur de ses classes, et chaque élève ou parent de ses identifiants personnels.
              </p>
            </div>

            <div className="login-feature-grid">
              <div className="login-feature-card">
                <Building2 size={18} color="#34D399" />
                <div style={{ fontWeight: 700, fontSize: 13.5, marginTop: 8 }}>Espace isolé par école</div>
                <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 3 }}>
                  Classes, emplois du temps, bulletins officiels et assiduité enseignants.
                </div>
              </div>
              <div className="login-feature-card">
                <BookOpen size={18} color="#60A5FA" />
                <div style={{ fontWeight: 700, fontSize: 13.5, marginTop: 8 }}>Professeurs Mobile-First</div>
                <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 3 }}>
                  Appel en classe en un clic et cahier de notes numérique synchronisé.
                </div>
              </div>
              <div className="login-feature-card">
                <HeartPulse size={18} color="#34D399" />
                <div style={{ fontWeight: 700, fontSize: 13.5, marginTop: 8 }}>Double QR Santé + École</div>
                <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 3 }}>
                  Carte CMU-Élèves 2 000 FCFA avec secret médical protégé (Loi CDP).
                </div>
              </div>
              <div className="login-feature-card">
                <WifiOff size={18} color="#FBBF24" />
                <div style={{ fontWeight: 700, fontSize: 13.5, marginTop: 8 }}>Mode Hors-Ligne PWA</div>
                <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 3 }}>
                  Continuez l’appel et les notes sans réseau, envoi automatique au retour.
                </div>
              </div>
            </div>
          </div>

          <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 28, borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 14 }}>
            Conçu par <strong>Sen-E-Carte / SEN-E-AGENCE</strong> · Dakar, Sénégal · Conforme CDP Loi 2008-12
          </div>
        </section>

        {/* Colonne droite : Formulaire de connexion */}
        <section className="login-panel-wrap">
          <div className="login-card">
            <div style={{ marginBottom: 20 }}>
              <span className="eyebrow">
                <span className="eyebrow-dot" /> Accès Établissement, Prof, Élève &amp; Parent
              </span>
              <h2 style={{ margin: '4px 0 4px', fontSize: '1.45rem' }}>Connexion à votre espace</h2>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                Saisissez l’identifiant et le mot de passe remis par votre établissement.
              </p>
            </div>

            {error && (
              <div
                style={{
                  background: 'var(--crimson-tint)',
                  border: '1px solid rgba(185,28,28,0.25)',
                  color: 'var(--crimson)',
                  padding: '0.68rem 0.85rem',
                  borderRadius: 10,
                  fontSize: 13,
                  fontWeight: 600,
                  marginBottom: 14,
                }}
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              <div className="field">
                <label>Identifiant personnel</label>
                <div style={{ position: 'relative' }}>
                  <User size={15} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
                  <input
                    className="input"
                    style={{ paddingLeft: 36 }}
                    required
                    autoComplete="username"
                    placeholder="ex: dir.dkrllg05, prof.kane, elv.0006, par.0006"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>
              </div>

              <div className="field">
                <label>Mot de passe</label>
                <div style={{ position: 'relative' }}>
                  <Lock size={15} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
                  <input
                    className="input"
                    style={{ paddingLeft: 36 }}
                    type="password"
                    required
                    autoComplete="current-password"
                    placeholder="Votre mot de passe"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-ink"
                style={{ width: '100%', padding: '0.72rem 1rem', marginTop: 4 }}
                disabled={submitting}
              >
                {submitting ? 'Vérification en cours...' : 'Se connecter à mon espace'} <ArrowRight size={15} />
              </button>
            </form>

            {demoAccounts.length > 0 && (
              <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>
                  <KeyRound size={13} /> Comptes de démonstration (clic rapide)
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {demoAccounts.map((acc) => (
                    <button
                      key={acc.username}
                      type="button"
                      className="demo-chip"
                      onClick={() => {
                        setUsername(acc.username);
                        setPassword(acc.password);
                        submitLogin(acc.username, acc.password);
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink)' }}>
                          {ROLE_LABELS[acc.role] || acc.role} · {acc.label}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{acc.school}</div>
                      </div>
                      <span className="mono" style={{ fontSize: 11, fontWeight: 700, color: 'var(--emerald)' }}>
                        {acc.username}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
