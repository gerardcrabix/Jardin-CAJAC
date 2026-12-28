import { useState } from 'react';
import { useJardin } from '../Jardin.jsx';
import { nomCourt } from '../moteur/moteur.js';
import { Entree, SaisieJournal, TYPES } from '../composants/Carnet.jsx';
import { Picto } from '../composants/Picto.jsx';
import { Bande } from '../composants/Bande.jsx';

const RECOLTES = { id: 'recolte', nom: 'Récoltes', icone: 'recolte' };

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
  const total = journal.reduce((t, j) => t + (j.kg || 0), 0);
  const parAn = Object.entries(annees).sort((a, b) => b[0] - a[0]);
  const ans = [...new Set(L.map((j) => j.date.slice(0, 4)))];
  return (
    <main className="page bandeaux">
      <div className="titre"><h1>Journal</h1><button aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)}>{ouvert ? 'Fermer' : '+ Note'}</button></div>
      {ouvert && <SaisieJournal fini={() => setOuvert(false)} />}
      {journal.length > 0 && <label className={`selecteur ${type && 'choisi'}`}><span>Afficher</span><select id="j-filtre" value={type} onChange={(e) => setType(e.target.value)}><option value="">Toutes les notes</option>{TYPES.map((t) => <option key={t} value={t}>{t[0].toUpperCase() + t.slice(1)}</option>)}</select></label>}
      <div className="bandes">
        {parAn.length > 0 && <Bande theme={RECOLTES} L={parAn} n={kg(total)} ouverte resume={parAn.map(([an]) => an).join(', ')} rendre={([an, e]) => <li key={an} className="recolte"><strong>{an}</strong> : {Object.entries(e).sort((a, b) => b[1] - a[1]).map(([n, v], i) => <span key={n}>{i > 0 && ', '}{n !== 'Autre' && <Picto nom={n} />}{n} {kg(v)}</span>)}</li>} />}
        {ans.map((an, i) => {
          const N = L.filter((j) => j.date.startsWith(an));
          return <Bande key={an + type} theme={{ id: 'annee', nom: an, icone: 'carnet' }} L={N} ouverte={!i} resume={`${N.length} note${N.length > 1 ? 's' : ''}`} rendre={(j) => <Entree key={j.id} j={j} avecArbre />} />;
        })}
      </div>
      {!L.length && !ouvert && <p className="vide">{type ? 'Aucune note de ce type.' : "Note ici floraisons, récoltes et maladies : c'est ce qui te permettra de comparer une année à l'autre."}</p>}
    </main>
  );
}
