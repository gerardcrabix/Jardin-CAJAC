// Les passages du jardinier : noter le jour et les heures, relire par mois.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useJardin } from '../Jardin.jsx';
import { Bande } from '../composants/Bande.jsx';
import { MOIS, dateCourte } from '../moteur/dates.js';
import { JARDINIER, direHeures, direPassages, exporterPassages, lireHeures, recapituler } from '../moteur/passages.js';
import { remettre } from '../moteur/classeur.js';
import * as base from '../donnees/base.js';

function Saisie({ entree, defaut, fini, note }) {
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
      () => base.ecrire('journal', { ...entree, id, type: JARDINIER, date: f.date, heures: h, texte: f.texte.trim(), arbreId: null }),
      `Noté : ${direHeures(h)}, ${dateCourte(f.date)}`,
      entree ? undefined : () => agir(() => base.effacer('journal', id)),
    );
    setOccupe(false);
    if (!ok) return;
    note?.(f.date.slice(0, 4));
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
    <li className="passage">
      <details className="depliable">
        <summary><span><strong className="majuscule">{dateCourte(j.date)}</strong>{j.texte && <span className="discret">{j.texte}</span>}</span><b>{direHeures(j.heures)}</b></summary>
        <div className="actions">
          <button className="lien" onClick={() => setEdition(true)}>Modifier</button>
          <button className="lien" onClick={() => agir(() => base.effacer('journal', j.id), 'Passage supprimé', () => agir(() => base.ecrire('journal', j)))}>Supprimer</button>
        </div>
      </details>
      <button className={`paiement ${j.paye ? 'paye' : ''}`} aria-pressed={!!j.paye} aria-label={`Payé, ${dateCourte(j.date)}`} onClick={() => agir(() => base.ecrire('journal', { ...j, paye: !j.paye }))}><span aria-hidden="true">{j.paye ? 'Payé' : 'À payer'}</span></button>
    </li>
  );
}

const nomMois = (cle) => MOIS[Number(cle.slice(5)) - 1];

export default function Jardinier() {
  const { journal, auj, agir } = useJardin();
  const annees = recapituler(journal);
  const [choix, setChoix] = useState('');
  const an = annees.find((a) => a.cle === choix) ?? annees[0];
  const rang = annees.indexOf(an);
  const [avant, apres] = [annees[rang + 1], annees[rang - 1]];
  const parMois = MOIS.map((nom, i) => ({ nom, ...(an?.mois.find((m) => Number(m.cle.slice(5)) === i + 1) ?? { heures: 0, du: 0 }) }));
  const haut = Math.max(...parMois.map((m) => m.heures));
  return (
    <main className="page bandeaux">
      <div className="titre"><h1>Jardinier</h1><Link to="/journal" className="retour">Journal</Link></div>
      <Saisie defaut={annees[0]?.passages[0].heures} note={setChoix} />
      {an ? (
        <>
          <div className="compte bilan">
            <div className="annees">
              {annees.length > 1 && <button aria-label="Année précédente" disabled={!avant} onClick={() => setChoix(avant.cle)}>‹</button>}
              <h2 aria-live="polite">{an.cle}</h2>
              {annees.length > 1 && <button aria-label="Année suivante" disabled={!apres} onClick={() => setChoix(apres.cle)}>›</button>}
            </div>
            <p><b>{direHeures(an.heures)}</b> en {direPassages(an.passages.length)}</p>
          </div>
          <div className="annee heures" aria-hidden="true">
            {parMois.map(({ nom, heures, du }) => <div key={nom}><span className="barre" style={{ height: `${(heures / haut) * 100}%` }}>{heures > 0 && <i style={{ height: `${(du / heures) * 100}%` }} />}</span><span>{nom.length > 5 ? nom.slice(0, nom === 'juillet' || nom === 'janvier' ? 4 : 3) : nom}</span></div>)}
          </div>
          <div className="legende">
            <p><span className="cle paye">Payé <b>{direHeures(an.heures - an.du)}</b></span><span className="cle">À payer <b>{direHeures(an.du)}</b></span></p>
            <button onClick={() => agir(() => remettre(exporterPassages(journal), `jardinier-${auj}.xlsx`))}>Export Excel</button>
          </div>
          <div className="bandes">
            {an.mois.map((m, i) => <Bande key={m.cle} theme={{ id: m.du ? 'vite' : 'fait', nom: <span className="majuscule bloc">{nomMois(m.cle)} {an.cle}</span>, icone: 'calendrier' }} L={m.passages} n={direHeures(m.heures)} resume={`${direPassages(m.passages.length)}, ${m.du ? `${direHeures(m.du)} à payer` : 'tout payé'}`} ouverte={!i} rendre={(j) => <Passage key={j.id} j={j} />} />)}
          </div>
        </>
      ) : <p className="vide">Note son premier passage : le total de chaque mois s'affichera ici.</p>}
    </main>
  );
}
