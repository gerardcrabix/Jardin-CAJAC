import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bande } from '../composants/Bande.jsx';
import { Icone } from '../composants/Icone.jsx';
import { useFiches } from '../composants/fiches.js';
import { sansAccent } from '../moteur/fiches.js';

const revue = (d) => d.titre.startsWith('Rustica n°');
const GROUPES = [
  [{ id: 'livres', nom: 'Livres et fiches', icone: 'livre' }, (d) => !revue(d) && !d.url],
  [{ id: 'revues', nom: 'Rustica', icone: 'carnet' }, revue],
  [{ id: 'web', nom: 'Pages web', icone: 'web' }, (d) => d.url && d.n],
];

export default function Documents() {
  const { biblio, erreur } = useFiches();
  const [q, setQ] = useState('');
  const n = new Map();
  biblio?.fiches.forEach((f) => new Set(f.sources.map((s) => s.doc)).forEach((d) => n.set(d, (n.get(d) ?? 0) + 1)));
  const cherche = sansAccent(q.trim());
  const docs = (biblio?.documents ?? []).map((d, i) => ({ ...d, i, n: n.get(i) ?? 0 })).filter((d) => sansAccent(`${d.titre} ${d.auteur} ${d.annee}`).includes(cherche));
  const groupes = GROUPES.map(([t, garder]) => [t, docs.filter(garder)]).filter(([, L]) => L.length);
  const ligne = (d) => (
    <li key={d.i}>
      <Link className="rangee" to={`/conseils?doc=${d.i}`}>
        <span><strong>{d.titre}</strong><span className="discret">{revue(d) ? /\((.+)\)/.exec(d.annee)?.[1] ?? d.annee : [d.auteur, d.annee].filter(Boolean).join(', ')}</span></span>
        <span className="nb">{d.n > 1 ? `${d.n} conseils` : `${d.n} conseil`}</span>
      </Link>
    </li>
  );
  return (
    <main className="page bandeaux">
      <div className="titre"><h1>Documents</h1><Link to="/conseils" className="retour">Conseils</Link></div>
      {erreur && <p role="alert">Liste illisible. Vérifie la connexion, puis rouvre l'app.</p>}
      <form role="search" className="recherche" onSubmit={(e) => { e.preventDefault(); document.activeElement?.blur(); }}>
        <Icone nom="loupe" taille={22} />
        <input id="d-q" type="search" enterKeyHint="search" aria-label="Chercher un document" placeholder="Titre, auteur ou numéro" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
      </form>
      <div className="bandes">
        {groupes.map(([t, L], i) => <Bande key={`${t.id}${cherche && 'q'}`} theme={t} L={L} ouverte={!!cherche || !i} resume={t.id === 'web' ? 'hors de tes livres' : L.map((d) => d.titre.replace('Rustica ', '')).join(', ')} rendre={ligne} />)}
      </div>
      {biblio && !docs.length && <p className="vide">Aucun document ne correspond.</p>}
    </main>
  );
}
