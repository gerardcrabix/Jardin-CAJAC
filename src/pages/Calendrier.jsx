import { useMemo, useState } from 'react';
import { useJardin } from '../Jardin.jsx';
import { REGLES, TRAVAUX, MULTIPLICATION } from '../donnees/regles.js';
import { PARASITES } from '../donnees/parasites.js';
import { ciblesDe, numero } from '../moteur/moteur.js';
import { MOIS, MOIS_COURTS } from '../moteur/dates.js';
import { TexteParasite } from '../composants/Tache.jsx';
import { Cibles } from '../composants/Picto.jsx';
import { Bande, EVITER, Frise, Ligne, rangerTaches } from '../composants/Bande.jsx';
import { THEMES } from '../moteur/fiches.js';
import Savoir, { conseil } from '../composants/Savoir.jsx';
import Fiche, { TexteFiche } from '../composants/Fiche.jsx';
import { useFiches } from '../composants/fiches.js';
import LienConseils from '../composants/LienConseils.jsx';
import * as base from '../donnees/base.js';

function AjouterTache({ mois, fermer }) {
  const { agir, arbres } = useJardin();
  const [titre, setTitre] = useState('');
  const [arbreId, setArbreId] = useState('');
  async function valider(e) {
    e.preventDefault();
    if (!titre.trim()) return;
    const t = { id: `T-${base.nouvelId()}`, titre: titre.trim(), mois: [mois], ...(arbreId ? { arbreId: Number(arbreId) } : {}) };
    if (await agir(() => base.ecrire('taches', t), 'Tâche ajoutée')) fermer();
  }
  return (
    <form onSubmit={valider} className="formulaire">
      <label htmlFor="t-titre">Ajouter une tâche en {MOIS[mois - 1]}, chaque année
        <input id="t-titre" value={titre} onChange={(e) => setTitre(e.target.value)} placeholder="Vidanger le récupérateur d'eau" required />
      </label>
      <label htmlFor="t-arbre">Pour
        <select id="t-arbre" value={arbreId} onChange={(e) => setArbreId(e.target.value)}>
          <option value="">Tout le jardin</option>
          {arbres.map((a) => <option key={a.id} value={a.id}>{a.espece} {a.variete}{numero(a)}</option>)}
        </select>
      </label>
      <button className="plein">Ajouter</button>
    </form>
  );
}

// Une ligne des travaux généraux s'ouvre sur ses fiches. Celles du plan qui ne
// sont pas dans la bibliothèque viennent de conseils.json.
function Travail({ x, biblio }) {
  const fiches = x.f.map((id) => biblio.get(id) ?? { ...conseil(id), ...REGLES.find((r) => r.id === id), geste: 'Conseil du plan' });
  return (
    <Ligne titre={x.t}>
      {fiches.length > 1 ? <ul className="liste imbriquee">{fiches.map((f) => <Fiche key={f.id} f={f} />)}</ul> : <TexteFiche f={fiches[0]} />}
    </Ligne>
  );
}

const theme = (id, nom) => ({ ...THEMES.find((t) => t.id === id), nom });

export default function Calendrier() {
  const { regles, ctx, auj, agir, taches } = useJardin();
  const { biblio, erreur } = useFiches();
  const parId = useMemo(() => new Map(biblio?.fiches.map((f) => [f.id, f])), [biblio]);
  const [m, setM] = useState(Number(auj.slice(5, 7)));
  const [ajout, setAjout] = useState(false);
  const du = regles.map((r) => ({ r, c: ciblesDe(r, ctx) })).filter((x) => x.c.length);
  const total = MOIS.map((_, i) => du.filter((x) => x.r.mois.includes(i + 1)).length);
  const max = Math.max(...total, 1);
  const faire = du.filter((x) => x.r.mois.includes(m));
  const interdit = du.filter((x) => x.r.interdit?.includes(m) && !x.r.mois.includes(m));
  const paras = PARASITES.map((p) => ({ p, cibles: ciblesDe(p, ctx) })).filter((x) => x.cibles.length && x.p.mois.includes(m) && !x.p.fond);
  const multi = MULTIPLICATION.filter((x) => x.m.includes(m));
  const supprimer = (r) => {
    const t = taches.find((x) => x.id === r.id);
    agir(() => base.effacer('taches', r.id), 'Tâche supprimée', () => agir(() => base.ecrire('taches', t)));
  };
  const noms = (L) => L.join(', ');
  const tache = ({ r, c }) => (
    <Ligne key={r.id} titre={r.titre} sous={<><Cibles cibles={c} />{r.stade && ` · ${r.stade}`}</>} frise={<Frise mois={r.mois} non={r.interdit} ici={m} />}>
      {r.stade && <p className="condition">À vérifier sur place : {r.stade}</p>}
      {r.perso ? <button className="lien" onClick={() => supprimer(r)}>Supprimer</button> : <Savoir id={r.id} taille={r.type === 'taille'} />}
    </Ligne>
  );
  const travaux = [...TRAVAUX[m], { t: 'Méthode et sources du mois', savoir: `C${String(m).padStart(2, '0')}` }];
  return (
    <main className="page bandeaux">
      <div className="titre"><h1 className="majuscule">{MOIS[m - 1]}</h1><button aria-expanded={ajout} onClick={() => setAjout(!ajout)}>{ajout ? 'Fermer' : '+ Tâche'}</button></div>
      {ajout && <AjouterTache mois={m} fermer={() => setAjout(false)} />}
      <div className="annee" role="group" aria-label="Mois">
        {MOIS_COURTS.map((x, i) => (
          <button key={x} aria-pressed={i + 1 === m} aria-label={`${MOIS[i]}, ${total[i]} tâches`} onClick={() => setM(i + 1)}>
            <span className="barre" style={{ height: `${(total[i] / max) * 100}%` }} />
            <span>{x.length > 4 ? x.replace('.', '').slice(0, x.startsWith('jui') ? 4 : 3) : x.replace('.', '')}</span>
          </button>
        ))}
      </div>
      <div className="compte"><p role="status"><b>{faire.length}</b> tâche{faire.length > 1 && 's'}</p><LienConseils simple filtre={{ mois: m }} /></div>
      <div className="bandes" key={m}>
        {interdit.length > 0 && <Bande theme={EVITER} L={interdit} resume={noms(interdit.map((x) => x.r.titre))} rendre={({ r, c }) => <Ligne key={r.id} titre={r.titre} sous={<Cibles cibles={c} />} frise={<Frise mois={r.mois} non={r.interdit} ici={m} />}><Savoir id={r.id} /></Ligne>} />}
        {rangerTaches(faire, (x) => x.r.type).map(([t, L]) => <Bande key={t.id} theme={t} L={L} ouverte depart={4} rendre={tache} />)}
        {paras.length > 0 && <Bande theme={theme('maladies', 'À surveiller')} L={paras} resume={noms(paras.map((x) => x.p.nom))} rendre={({ p, cibles }) => <Ligne key={p.id} titre={p.nom} sous={<Cibles cibles={cibles} />} frise={<Frise mois={p.mois} ici={m} />}><TexteParasite p={p} /></Ligne>} />}
        {multi.length > 0 && <Bande theme={theme('multiplier', 'Semer, planter, greffer')} L={multi} resume={noms(multi.map((x) => x.t))} rendre={(x) => <Ligne key={x.id} titre={x.t} sous={x.p} frise={<Frise mois={x.m} ici={m} />}>{x.c && <p className="condition">{x.c}</p>}<Savoir id={x.id} /></Ligne>} />}
        <Bande theme={theme('mensuel', 'Travaux généraux')} L={travaux} resume={noms(TRAVAUX[m].map((x) => x.t))} rendre={(x) => (x.savoir ? <Ligne key="methode" titre={x.t}><Savoir id={x.savoir} /></Ligne> : biblio ? <Travail key={x.t} x={x} biblio={parId} /> : <li key={x.t}><p>{x.t}</p></li>)} />
        {erreur && <p className="condition">Les fiches ne se chargent pas. Rouvre l'app avec du réseau.</p>}
      </div>
    </main>
  );
}
