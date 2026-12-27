import { useState } from 'react';
import { useJardin } from '../Jardin.jsx';
import { nomCourt } from '../moteur/moteur.js';
import { Entree, SaisieJournal, TYPES } from '../composants/Carnet.jsx';

export default function Journal() {
  const { journal, tousArbres } = useJardin();
  const [ouvert, setOuvert] = useState(false);
  const [type, setType] = useState('');
  const L = journal.filter((j) => !type || j.type === type).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const annees = {};
  for (const j of journal) {
    if (!j.kg) continue;
    const a = tousArbres.find((x) => x.id === j.arbreId);
    const nom = a ? nomCourt(a.espece) : 'Autre';
    const an = (annees[j.date.slice(0, 4)] ??= {});
    an[nom] = (an[nom] ?? 0) + j.kg;
  }
  const kg = (v) => `${v.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} kg`;
  return (
    <main className="page">
      <div className="titre"><h1>Journal</h1>{!ouvert && <button className="plein" onClick={() => setOuvert(true)}>Nouvelle note</button>}</div>
      {ouvert && <SaisieJournal fini={() => setOuvert(false)} />}
      {Object.keys(annees).length > 0 && (
        <section><h2>Récoltes</h2>
          <ul className="liste simple">{Object.entries(annees).sort((a, b) => b[0] - a[0]).map(([an, e]) => <li key={an}><strong>{an}</strong> : {Object.entries(e).sort((a, b) => b[1] - a[1]).map(([n, v]) => `${n} ${kg(v)}`).join(', ')}</li>)}</ul>
        </section>
      )}
      {journal.length > 0 && <label htmlFor="j-filtre" className="filtre">Afficher <select id="j-filtre" value={type} onChange={(e) => setType(e.target.value)}><option value="">toutes les notes</option>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>}
      {L.map((j) => <Entree key={j.id} j={j} avecArbre />)}
      {!L.length && !ouvert && <p className="vide">{type ? 'Aucune note de ce type.' : "Note ici floraisons, récoltes et maladies : c'est ce qui te permettra de comparer une année à l'autre."}</p>}
    </main>
  );
}
