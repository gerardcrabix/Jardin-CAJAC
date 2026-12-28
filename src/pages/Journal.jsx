import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useJardin } from '../Jardin.jsx';
import { nomCourt } from '../moteur/moteur.js';
import { Entree, SaisieJournal, TYPES } from '../composants/Carnet.jsx';
import { Picto } from '../composants/Picto.jsx';
import { Icone } from '../composants/Icone.jsx';
import { MOIS } from '../moteur/dates.js';
import { JARDINIER, direHeures, direPassages, prevus, recapituler } from '../moteur/passages.js';
import { Bande } from '../composants/Bande.jsx';

const RECOLTES = { id: 'recolte', nom: 'Récoltes', icone: 'recolte' };

export default function Journal() {
  const { journal: tout, tousArbres, auj } = useJardin();
  const journal = tout.filter((j) => j.type !== JARDINIER);
  const ceMois = recapituler(tout.filter((j) => j.date.startsWith(auj.slice(0, 7))))[0];
  const aConfirmer = prevus(tout).filter((j) => j.date <= auj).length;
  const mois = MOIS[Number(auj.slice(5, 7)) - 1];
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
      <section className="bande b-jardinier"><Link className="bande-tete" to="/journal/jardinier"><Icone nom="jardinier" taille={26} /><span>Jardinier<small>{aConfirmer ? `${direPassages(aConfirmer)} à confirmer` : ceMois ? `${direPassages(ceMois.passages.length)} en ${mois}` : `aucun passage noté en ${mois}`}</small></span>{ceMois && <b>{direHeures(ceMois.heures)}</b>}<span className="chevron" aria-hidden="true" /></Link></section>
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
