import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFiches } from '../composants/fiches.js';
import { sansAccent } from '../moteur/fiches.js';

export default function Documents() {
  const { biblio, erreur } = useFiches();
  const [q, setQ] = useState('');
  const n = new Map();
  biblio?.fiches.forEach((f) => new Set(f.sources.map((s) => s.doc)).forEach((d) => n.set(d, (n.get(d) ?? 0) + 1)));
  const docs = (biblio?.documents ?? []).map((d, i) => ({ ...d, i, n: n.get(i) ?? 0 })).filter((d) => sansAccent(`${d.titre} ${d.auteur} ${d.annee}`).includes(sansAccent(q.trim())));
  const Groupe = ({ titre, L }) => L.length > 0 && (
    <section>
      <h2>{titre} <span className="nb">{L.length}</span></h2>
      <ul className="liste simple">{L.map((d) => <li key={d.i}><Link to={`/conseils?doc=${d.i}`}>{d.titre}</Link><span className="discret">{d.auteur === 'Rustica (hebdomadaire)' ? '' : `${d.auteur}. `}{d.annee}. {d.n > 1 ? `${d.n} conseils` : `${d.n} conseil`}</span></li>)}</ul>
    </section>
  );
  const revue = (d) => d.titre.startsWith('Rustica n°');
  return (
    <main className="page">
      <div className="titre"><Link to="/conseils" className="retour">Conseils</Link></div>
      <h1>Documents</h1>
      {erreur && <p role="alert">Liste illisible. Vérifie la connexion, puis rouvre l'app.</p>}
      <form className="formulaire" role="search" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor="d-q">Chercher un titre, un auteur ou un numéro<input id="d-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" /></label>
      </form>
      {Groupe({ titre: 'Livres et fiches', L: docs.filter((d) => !revue(d) && !d.url) })}
      {Groupe({ titre: 'Rustica', L: docs.filter(revue) })}
      {Groupe({ titre: 'Pages web, hors de tes livres', L: docs.filter((d) => d.url && d.n) })}
      {biblio && !docs.length && <p className="vide">Aucun document ne correspond.</p>}
    </main>
  );
}
