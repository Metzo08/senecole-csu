import { useState, useEffect, useCallback } from 'react';
import { KeyRound, Printer, RefreshCw, Building2, ShieldCheck } from 'lucide-react';

const ROLE_BADGE = {
  SCHOOL_ADMIN: { label: 'Direction Établissement', cls: 'pill-blue' },
  TEACHER: { label: 'Professeur / Enseignant', cls: 'pill-green' },
  STUDENT: { label: 'Élève (Lecteur)', cls: 'pill-amber' },
  PARENT: { label: 'Parent d’élève', cls: 'pill-blue' },
};

export default function AccessCredentialsView({ apiBase, token, user, onRefresh, notify }) {
  const [credentials, setCredentials] = useState([]);
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [newSchool, setNewSchool] = useState({
    name: '',
    cycle: 'LYCEE',
    schoolType: 'Lycée public',
    commune: 'Dakar Plateau',
    directorName: '',
    phone: '',
  });
  const [createdSchoolCreds, setCreatedSchoolCreds] = useState(null);

  const loadCreds = useCallback(async () => {
    try {
      const res = await fetch(`${apiBase}/access-credentials`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setCredentials(data.credentials || []);
      }
    } catch {
      notify?.('Impossible de charger les fiches d’accès.');
    }
  }, [apiBase, token, notify]);

  useEffect(() => {
    loadCreds();
  }, [loadCreds]);

  const handleRegenerate = async (userId) => {
    try {
      const res = await fetch(`${apiBase}/access-credentials/regenerate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) return notify?.('Erreur lors de la régénération.');
      const updated = await res.json();
      notify?.(`Nouveau mot de passe généré pour ${updated.fullName} : ${updated.password}`);
      loadCreds();
    } catch {
      notify?.('Erreur réseau.');
    }
  };

  const handleCreateSchool = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${apiBase}/schools`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newSchool),
      });
      const data = await res.json();
      if (!res.ok) return notify?.(data.error || 'Erreur création établissement.');
      setCreatedSchoolCreds({ school: data.school, ...data.credentials });
      setNewSchool({ name: '', cycle: 'LYCEE', schoolType: 'Lycée public', commune: 'Dakar Plateau', directorName: '', phone: '' });
      notify?.(`Établissement créé avec son compte d’accès Directeur : ${data.credentials.username}`);
      loadCreds();
      onRefresh?.();
    } catch {
      notify?.('Erreur réseau.');
    }
  };

  const printSlip = (cred) => {
    const badge = ROLE_BADGE[cred.role]?.label || cred.role;
    const win = window.open('', '_blank', 'width=640,height=440');
    if (!win) return;
    win.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"/><title>Fiche d'accès ${cred.fullName}</title></head>
      <body style="font-family:Inter,Arial,sans-serif;padding:30px;color:#0d1b2a;background:#faf9f6">
        <div style="border:2px solid #0d1b2a;border-radius:14px;padding:22px;background:#fff;max-width:520px;margin:0 auto">
          <div style="font-size:11px;font-weight:800;letter-spacing:.08em;color:#065f46;text-transform:uppercase">SENÉCOLE CSU · FICHE D'ACCÈS PERSONNELLE</div>
          <h2 style="margin:6px 0 4px;font-size:18px">${cred.schoolName}</h2>
          <div style="font-size:13px;color:#475569;margin-bottom:16px">Profil : <strong>${badge}</strong> · Titulaire : <strong>${cred.fullName}</strong></div>
          <div style="background:#f4f3ef;border:1px solid #cbd5e1;border-radius:10px;padding:14px;font-size:14px;line-height:1.8">
            <div><strong>Portail web :</strong> https://senmutuelles.cloud/senecole/</div>
            <div><strong>Identifiant :</strong> <span style="font-family:monospace;font-size:16px;font-weight:800;color:#1e3a8a">${cred.username}</span></div>
            <div><strong>Mot de passe :</strong> <span style="font-family:monospace;font-size:16px;font-weight:800;color:#065f46">${cred.password}</span></div>
          </div>
          <p style="font-size:11.5px;color:#64748b;margin-top:14px">Conservez cette fiche en lieu sûr. Elle permet d'accéder à l'emploi du temps, aux notes, au bulletin officiel et au suivi CMU-Élèves.</p>
          <div style="text-align:center;margin-top:16px"><button onclick="window.print()" style="padding:9px 20px;background:#0d1b2a;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer">Imprimer cette fiche d'accès</button></div>
        </div>
      </body></html>`);
    win.document.close();
  };

  const filtered = credentials.filter((c) => roleFilter === 'ALL' || c.role === roleFilter);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {user?.role === 'SUPER_ADMIN' && (
        <form className="panel" onSubmit={handleCreateSchool}>
          <span className="eyebrow">Déploiement Multi-Établissements · Ville de Dakar</span>
          <h3 className="panel-title" style={{ marginTop: 4 }}>
            <Building2 size={17} style={{ display: 'inline', marginRight: 8 }} />
            Enrôler un nouvel établissement et générer son accès Directeur
          </h3>
          <div className="grid-2" style={{ marginTop: 14 }}>
            <div className="field">
              <label>Nom de l’établissement</label>
              <input
                className="input"
                required
                placeholder="ex: Lycée Blaise Diagne, CEM Sacré-Cœur..."
                value={newSchool.name}
                onChange={(e) => setNewSchool({ ...newSchool, name: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Cycle</label>
              <select
                className="select"
                value={newSchool.cycle}
                onChange={(e) => setNewSchool({ ...newSchool, cycle: e.target.value })}
              >
                <option value="ELEMENTAIRE">Élémentaire (CI - CM2)</option>
                <option value="COLLEGE">Moyen / Collège (6e - 3e)</option>
                <option value="LYCEE">Lycée (2nde - Terminale)</option>
                <option value="DAARA">Daara moderne</option>
              </select>
            </div>
            <div className="field">
              <label>Commune</label>
              <input
                className="input"
                value={newSchool.commune}
                onChange={(e) => setNewSchool({ ...newSchool, commune: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Directeur / Proviseur</label>
              <input
                className="input"
                placeholder="Nom du responsable"
                value={newSchool.directorName}
                onChange={(e) => setNewSchool({ ...newSchool, directorName: e.target.value })}
              />
            </div>
          </div>
          <button type="submit" className="btn btn-emerald" style={{ marginTop: 14 }}>
            <ShieldCheck size={15} /> Créer l’établissement &amp; générer ses identifiants
          </button>

          {createdSchoolCreds && (
            <div className="info-box" style={{ marginTop: 14, borderColor: '#059669', background: '#ECFDF5' }}>
              <strong>Accès Directeur généré pour {createdSchoolCreds.school.name} :</strong> Identifiant{' '}
              <span className="mono">{createdSchoolCreds.username}</span> · Mot de passe{' '}
              <span className="mono">{createdSchoolCreds.password}</span>
            </div>
          )}
        </form>
      )}

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <div>
            <span className="eyebrow">Fiches d’accès générées automatiquement</span>
            <h3 className="panel-title" style={{ marginTop: 4 }}>
              <KeyRound size={17} style={{ display: 'inline', marginRight: 8 }} />
              Identifiants &amp; Mots de passe ({filtered.length})
            </h3>
          </div>
          <select
            className="select"
            style={{ width: 'auto' }}
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="ALL">Tous les profils</option>
            {user?.role === 'SUPER_ADMIN' && <option value="SCHOOL_ADMIN">Directeurs d’établissements</option>}
            <option value="TEACHER">Professeurs / Enseignants</option>
            <option value="STUDENT">Élèves (Lecteurs)</option>
            <option value="PARENT">Parents d’élèves</option>
          </select>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Titulaire</th>
                <th>Rôle</th>
                <th>Établissement</th>
                <th>Identifiant</th>
                <th>Mot de passe</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => {
                const b = ROLE_BADGE[c.role] || { label: c.role, cls: 'pill-blue' };
                return (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 700 }}>{c.fullName}</td>
                    <td>
                      <span className={`pill-badge ${b.cls}`}>{b.label}</span>
                    </td>
                    <td style={{ fontSize: 12.5 }}>{c.schoolName}</td>
                    <td className="mono" style={{ fontWeight: 700, color: '#1E3A8A' }}>
                      {c.username}
                    </td>
                    <td className="mono" style={{ fontWeight: 700, color: '#065F46' }}>
                      {c.password}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-outline" onClick={() => printSlip(c)} title="Imprimer la fiche à remettre">
                          <Printer size={14} /> Fiche
                        </button>
                        <button className="btn btn-outline" onClick={() => handleRegenerate(c.id)} title="Nouveau mot de passe">
                          <RefreshCw size={14} />
                        </button>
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
  );
}
