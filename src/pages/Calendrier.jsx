import { useMemo, useState } from 'react';
import { useJardin } from '../Jardin.jsx';
import { REGLES, TRAVAUX, MULTIPLICATION } from '../donnees/regles.js';
import { PARASITES } from '../donnees/parasites.js';
import { ciblesDe, numero, resumeCibles } from '../moteur/moteur.js';
import { MOIS, MOIS_COURTS } from '../moteur/dates.js';
import { Parasite } from '../composants/Tache.jsx';
import { Icone } from '../composants/Icone.jsx';
import Savoir, { Depliable, conseil } from '../composants/Savoir.jsx';
import Fiche, { TexteFiche } from '../composants/Fiche.jsx';
import { useFiches } from '../composants/fiches.js';
import LienConseils from '../composants/LienConseils.jsx';
import * as base from '../donnees/base.js';

const Entete = ({ r, c }) => (
  <>
    <span className="pastille"><Icone nom={r.type} /></span>
    <span>
      <strong>{r.titre}</strong>
      <span className="discret">{resumeCibles(c)}{r.stade && ` · ${r.stade}`}</span>
    </span>
  </>
);

function AjouterTache({ mois }) {
  const { agir, arbres } = useJardin();
  const [titre, setTitre] = useState('');
  const [arbreId, setArbreId] = useState('');
  async function valider(e) {
    e.preventDefault();
    if (!titre.trim()) return;
    const t = { id: `T-${base.nouvelId()}`, titre: titre.trim(), mois: [mois], ...(arbreId ? { arbreId: Number(arbreId) } : {}) };
    if (await agir(() => base.ecrire('taches', t), 'Tâche ajoutée')) setTitre('');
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
    <Depliable tete={<span>{x.t}</span>}>
      {fiches.length > 1 ? <ul className="liste imbriquee">{fiches.map((f) => <Fiche key={f.id} f={f} />)}</ul> : <TexteFiche f={fiches[0]} />}
    </Depliable>
  );
}

export default function Calendrier() {
  const { regles, ctx, auj, agir, taches } = useJardin();
  const { biblio, erreur } = useFiches();
  const parId = useMemo(() => new Map(biblio?.fiches.map((f) => [f.id, f])), [biblio]);
  const [m, setM] = useState(Number(auj.slice(5, 7)));
  const du = regles.map((r) => ({ r, c: ciblesDe(r, ctx) })).filter((x) => x.c.length);
  const total = MOIS.map((_, i) => du.filter((x) => x.r.mois.includes(i + 1)).length);
  const max = Math.max(...total, 1);
  const faire = du.filter((x) => x.r.mois.includes(m));
  const interdit = du.filter((x) => x.r.interdit?.includes(m) && !x.r.mois.includes(m));
  const paras = PARASITES.map((p) => ({ p, cibles: ciblesDe(p, ctx) })).filter((x) => x.cibles.length && x.p.mois.includes(m) && !x.p.fond);
  const multi = MULTIPLICATION.filter((x) => x.m.includes(m));
  return (
    <main className="page">
      <h1>Calendrier</h1>
      <div className="annee" role="group" aria-label="Mois">
        {MOIS_COURTS.map((x, i) => (
          <button key={x} aria-pressed={i + 1 === m} aria-label={`${MOIS[i]}, ${total[i]} tâches`} onClick={() => setM(i + 1)}>
            <span className="barre" style={{ height: `${(total[i] / max) * 100}%` }} />
            <span>{x.length > 4 ? x.replace('.', '').slice(0, x.startsWith('jui') ? 4 : 3) : x.replace('.', '')}</span>
          </button>
        ))}
      </div>
      <h2 className="mois">{MOIS[m - 1]}</h2>
      <LienConseils filtre={{ mois: m }} suite={`${/^[ao]/.test(MOIS[m - 1]) ? "d'" : 'de '}${MOIS[m - 1]}`} />
      <section>
        <ul className="liste">
          {faire.map(({ r, c }) => (
            <li key={r.id} className={r.perso ? 'ligne' : ''}>
              {r.perso ? <Entete r={r} c={c} /> : <Depliable tete={<Entete r={r} c={c} />}><Savoir id={r.id} taille={r.type === 'taille'} /></Depliable>}
              {r.perso && <button className="lien" onClick={() => { const t = taches.find((x) => x.id === r.id); agir(() => base.effacer('taches', r.id), 'Tâche supprimée', () => agir(() => base.ecrire('taches', t))); }}>Supprimer</button>}
            </li>
          ))}
        </ul>
      </section>
      {interdit.length > 0 && (
        <section><h2>À éviter</h2><ul className="liste">{interdit.map(({ r, c }) => <li key={r.id}><Depliable tete={<Entete r={{ ...r, stade: '' }} c={c} />}><Savoir id={r.id} /></Depliable></li>)}</ul></section>
      )}
      <section><h2>Travaux généraux</h2><ul className={biblio ? 'liste travaux' : 'liste simple travaux'}>{TRAVAUX[m].map((x) => <li key={x.t}>{biblio ? <Travail x={x} biblio={parId} /> : x.t}</li>)}</ul>{erreur && <p className="condition">Les fiches ne se chargent pas. Rouvre l'app avec du réseau.</p>}<div className="liste"><Depliable tete={<span>Méthode et sources</span>}><Savoir id={`C${String(m).padStart(2, '0')}`} /></Depliable></div></section>
      {multi.length > 0 && (
        <section><h2>Semer, planter, greffer</h2>
          <ul className="liste">{multi.map((x) => <li key={x.id}><Depliable tete={<span><strong>{x.t}</strong><span className="discret">{x.p}</span>{x.c && <span className="discret">{x.c}</span>}</span>}><Savoir id={x.id} /></Depliable></li>)}</ul>
        </section>
      )}
      {paras.length > 0 && <section><h2>Maladies et ravageurs</h2><div className="liste">{paras.map((x) => <Parasite key={x.p.id} {...x} />)}</div></section>}
      <section><AjouterTache mois={m} /></section>
    </main>
  );
}
