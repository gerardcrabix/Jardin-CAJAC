// Les passages du jardinier : noter le jour et les heures, relire par mois.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useJardin } from '../Jardin.jsx';
import { Bande } from '../composants/Bande.jsx';
import { MOIS, dateCourte } from '../moteur/dates.js';
import { JARDINIER, direHeures, direPassages, lireHeures, recapituler } from '../moteur/passages.js';
import * as base from '../donnees/base.js';

function Saisie({ entree, defaut, fini }) {
  const { agir, auj, journal } = useJardin();
  const [f, setF] = useState({ date: entree?.date ?? auj, heures: entree ? direHeures(entree.heures) : defaut ? direHeures(defaut) : '', texte: entree?.texte ?? '' });
  const [occupe, setOccupe] = useState(false);
  const p = entree?.id ?? 'p';
  const h = lireHeures(f.heures);
  const deja = journal.filter((j) => j.type === JARDINIER && j.date === f.date && j.id !== entree?.id);
  const pas = (n) => setF({ ...f, heures: direHeures(Math.min(24, Math.max(0.5, (h ?? 0) + n))) });
  async function valider(e) {
    e.preventDefault();
    if (!h) return;
    setOccupe(true);
    const id = entree?.id ?? base.nouvelId();
    const ok = await agir(
      () => base.ecrire('journal', { id, type: JARDINIER, date: f.date, heures: h, texte: f.texte.trim(), arbreId: null }),
      `Noté : ${direHeures(h)}, ${dateCourte(f.date)}`,
      entree ? undefined : () => agir(() => base.effacer('journal', id)),
    );
    setOccupe(false);
    if (!ok) return;
    if (fini) return fini();
    setF({ ...f, date: auj, texte: '' });
  }
  return (
    <form className={`formulaire ${entree ? '' : 'carte'}`} onSubmit={valider}>
      <div className="deux">
        <label htmlFor={`${p}-date`}>Jour<input id={`${p}-date`} type="date" value={f.date} max={auj} required onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
        <div className="champ">
          <label htmlFor={`${p}-heures`}>Heures</label>
          <div className="pas">
            <button type="button" aria-label="Une demi-heure de moins" onClick={() => pas(-0.5)}>−</button>
            <input id={`${p}-heures`} value={f.heures} required placeholder="3 h 30" autoComplete="off" onChange={(e) => setF({ ...f, heures: e.target.value })} />
            <button type="button" aria-label="Une demi-heure de plus" onClick={() => pas(0.5)}>+</button>
          </div>
        </div>
      </div>
      <label htmlFor={`${p}-texte`}>Travail fait (facultatif)<input id={`${p}-texte`} value={f.texte} placeholder="Tonte, haie…" autoComplete="off" onChange={(e) => setF({ ...f, texte: e.target.value })} /></label>
      {f.heures && !h && <p className="condition" role="alert">Écris les heures comme 3, 3,5 ou 3 h 30.</p>}
      {deja.length > 0 && <p className="condition">Déjà noté ce jour-là : {deja.map((j) => direHeures(j.heures)).join(' et ')}.</p>}
      <div className="actions">
        <button className="plein" disabled={occupe || !h || !f.date}>{entree ? 'Enregistrer' : h && f.date ? `${deja.length ? 'Ajouter' : 'Noter'} ${direHeures(h)}, ${dateCourte(f.date)}` : 'Noter ce passage'}</button>
        {fini && <button type="button" onClick={fini}>Annuler</button>}
      </div>
    </form>
  );
}

function Passage({ j }) {
  const { agir } = useJardin();
  const [edition, setEdition] = useState(false);
  if (edition) return <li className="edition"><Saisie entree={j} fini={() => setEdition(false)} /></li>;
  return (
    <li>
      <details className="depliable passage">
        <summary><span><strong className="majuscule">{dateCourte(j.date)}</strong>{j.texte && <span className="discret">{j.texte}</span>}</span><b>{direHeures(j.heures)}</b></summary>
        <div className="actions">
          <button className="lien" onClick={() => setEdition(true)}>Modifier</button>
          <button className="lien" onClick={() => agir(() => base.effacer('journal', j.id), 'Passage supprimé', () => agir(() => base.ecrire('journal', j)))}>Supprimer</button>
        </div>
      </details>
    </li>
  );
}

const nomMois = (cle) => MOIS[Number(cle.slice(5)) - 1];

export default function Jardinier() {
  const { journal } = useJardin();
  const annees = recapituler(journal);
  const [choix, setChoix] = useState('');
  const an = annees.find((a) => a.cle === choix) ?? annees[0];
  const parMois = MOIS.map((nom, i) => ({ nom, heures: an?.mois.find((m) => Number(m.cle.slice(5)) === i + 1)?.heures ?? 0 }));
  const haut = Math.max(...parMois.map((m) => m.heures));
  return (
    <main className="page bandeaux">
      <div className="titre"><h1>Jardinier</h1><Link to="/journal" className="retour">Journal</Link></div>
      <Saisie defaut={annees[0]?.passages[0].heures} key={journal.length ? 'suite' : 'debut'} />
      {an ? (
        <>
          <div className="compte bilan">
            {annees.length > 1 ? <label className="selecteur"><span>Année</span><select id="p-annee" value={an.cle} onChange={(e) => setChoix(e.target.value)}>{annees.map((a) => <option key={a.cle}>{a.cle}</option>)}</select></label> : <h2>{an.cle}</h2>}
            <p><b>{direHeures(an.heures)}</b> en {direPassages(an.passages.length)}</p>
          </div>
          <div className="annee heures" aria-hidden="true">
            {parMois.map(({ nom, heures }) => <div key={nom}><span className="barre" style={{ height: `${(heures / haut) * 100}%` }} /><span>{nom.length > 5 ? nom.slice(0, nom === 'juillet' || nom === 'janvier' ? 4 : 3) : nom}</span></div>)}
          </div>
          <div className="bandes">
            {an.mois.map((m, i) => <Bande key={m.cle} theme={{ id: 'jardinier', nom: <span className="majuscule bloc">{nomMois(m.cle)}</span>, icone: 'calendrier' }} L={m.passages} n={direHeures(m.heures)} resume={direPassages(m.passages.length)} ouverte={!i} rendre={(j) => <Passage key={j.id} j={j} />} />)}
          </div>
        </>
      ) : <p className="vide">Note son premier passage : le total de chaque mois s'affichera ici.</p>}
    </main>
  );
}
