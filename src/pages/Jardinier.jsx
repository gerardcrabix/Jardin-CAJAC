// Les passages du jardinier : noter le jour et les heures, relire par mois.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useJardin } from '../Jardin.jsx';
import { Bande } from '../composants/Bande.jsx';
import { MOIS, dateCourte } from '../moteur/dates.js';
import { JARDINIER, direHeures, direPassages, exporterPassages, lireHeures, prevus, recapituler } from '../moteur/passages.js';
import { remettre } from '../moteur/classeur.js';
import * as base from '../donnees/base.js';

// Une date hors de l'année en cours porte son année.
const jour = (d, auj) => `${dateCourte(d)}${d.slice(0, 4) === auj.slice(0, 4) ? '' : ` ${d.slice(0, 4)}`}`;

// Un jour à venir est une prévision, sans heures. « confirme » : il est venu,
// on complète les heures et le paiement.
function Saisie({ entree, confirme, defaut, fini, note }) {
  const { agir, auj, journal } = useJardin();
  const [f, setF] = useState({ date: entree?.date ?? auj, heures: entree?.heures ? direHeures(entree.heures) : defaut ? direHeures(defaut) : '', texte: entree?.texte ?? '', paye: !!entree?.paye });
  const [occupe, setOccupe] = useState(false);
  const p = entree?.id ?? 'p';
  const prevision = !confirme && (entree ? !!entree.prevu : f.date > auj);
  const h = lireHeures(f.heures);
  const deja = journal.filter((j) => j.type === JARDINIER && j.date === f.date && j.id !== entree?.id);
  // Saisir un passage un jour prévu confirme la prévision, sans doublon.
  const prevu = !entree && !prevision && deja.find((j) => j.prevu);
  const autres = deja.filter((j) => j !== prevu);
  const pret = f.date && (prevision ? !deja.some((j) => j.prevu) : h);
  const pas = (n) => setF({ ...f, heures: direHeures(Math.min(24, Math.max(0.5, (h ?? 0) + n))) });
  async function valider(e) {
    e.preventDefault();
    if (!pret) return;
    setOccupe(true);
    const avant = entree ?? prevu;
    const id = avant ? avant.id : base.nouvelId();
    const commun = { id, type: JARDINIER, date: f.date, texte: f.texte.trim() || (prevu ? prevu.texte : ''), arbreId: null };
    const ok = await agir(
      () => base.ecrire('journal', prevision ? { ...commun, prevu: true } : { ...commun, heures: h, paye: f.paye }),
      prevision ? `Prévu : ${jour(f.date, auj)}` : `Noté : ${direHeures(h)}, ${dateCourte(f.date)}`,
      () => agir(() => (avant ? base.ecrire('journal', avant) : base.effacer('journal', id))),
    );
    setOccupe(false);
    if (!ok) return;
    if (!prevision) note?.(f.date.slice(0, 4));
    if (fini) return fini();
    // Après une prévision, la date reste : souvent, on en saisit plusieurs.
    setF({ ...f, date: prevision ? f.date : auj, texte: '' });
  }
  return (
    <form className={`formulaire ${entree ? '' : 'carte'}`} onSubmit={valider}>
      <div className="deux">
        <label htmlFor={`${p}-date`}>Jour<input id={`${p}-date`} type="date" value={f.date} max={confirme || (entree && !entree.prevu) ? auj : undefined} required onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
        {prevision ? <p className="discret">Les heures seront demandées après sa venue.</p> : (
          <div className="champ">
            <label htmlFor={`${p}-heures`}>Heures</label>
            <div className="pas">
              <button type="button" aria-label="Une demi-heure de moins" onClick={() => pas(-0.5)}>−</button>
              <input id={`${p}-heures`} value={f.heures} required placeholder="3 h 30" autoComplete="off" onChange={(e) => setF({ ...f, heures: e.target.value })} />
              <button type="button" aria-label="Une demi-heure de plus" onClick={() => pas(0.5)}>+</button>
            </div>
          </div>
        )}
      </div>
      <label htmlFor={`${p}-texte`}>{prevision ? 'Travail prévu' : 'Travail fait'} (facultatif)<input id={`${p}-texte`} value={f.texte} placeholder="Tonte, haie…" autoComplete="off" onChange={(e) => setF({ ...f, texte: e.target.value })} /></label>
      {confirme && <label className="coche"><input type="checkbox" checked={f.paye} onChange={(e) => setF({ ...f, paye: e.target.checked })} /><span>Déjà payé</span></label>}
      {!prevision && f.heures && !h && <p className="condition" role="alert">Écris les heures comme 3, 3,5 ou 3 h 30.</p>}
      {prevu && <p className="discret">Ce passage était prévu : l'enregistrer le confirme.</p>}
      {autres.length > 0 && <p className="condition">Déjà noté ce jour-là : {autres.map((j) => (j.prevu ? 'passage prévu' : j.absent ? 'pas venu' : direHeures(j.heures))).join(' et ')}.</p>}
      <div className="actions">
        <button className="plein" disabled={occupe || !pret}>{entree ? 'Enregistrer' : prevision ? `Prévoir ${jour(f.date, auj)}` : h && f.date ? `${autres.length ? 'Ajouter' : 'Noter'} ${direHeures(h)}, ${dateCourte(f.date)}` : 'Noter ce passage'}</button>
        {fini && <button type="button" onClick={fini}>Annuler</button>}
      </div>
    </form>
  );
}

// Une ligne : passage fait, absence, ou prévision à confirmer le jour venu.
function Passage({ j, defaut, note }) {
  const { agir, auj } = useJardin();
  const [edition, setEdition] = useState('');
  const ecrire = (o, message) => agir(() => base.ecrire('journal', o), message, message && (() => agir(() => base.ecrire('journal', j))));
  if (edition) return <li className="edition"><Saisie entree={j} confirme={edition === 'venu'} defaut={defaut} note={note} fini={() => setEdition('')} /></li>;
  const aConfirmer = j.prevu && j.date <= auj;
  return (
    <li className="passage">
      <details className="depliable">
        <summary><span><strong className="majuscule">{j.prevu ? jour(j.date, auj) : dateCourte(j.date)}</strong>{j.texte && <span className="discret">{j.texte}</span>}</span>{j.heures > 0 && <b>{direHeures(j.heures)}</b>}</summary>
        <div className="actions">
          {j.absent ? <button className="lien" onClick={() => setEdition('venu')}>Il est venu</button> : <button className="lien" onClick={() => setEdition('modifier')}>Modifier</button>}
          <button className="lien" onClick={() => agir(() => base.effacer('journal', j.id), 'Passage supprimé', () => agir(() => base.ecrire('journal', j)))}>Supprimer</button>
        </div>
      </details>
      {j.prevu || j.absent ? !aConfirmer && <span className="etat">{j.absent ? 'Pas venu' : 'Prévu'}</span> : (
        <label className={`paiement ${j.paye ? 'paye' : ''}`}><input type="checkbox" checked={!!j.paye} aria-label={`Payé, ${dateCourte(j.date)}`} onChange={() => ecrire({ ...j, paye: !j.paye })} /><span aria-hidden="true">Payé</span></label>
      )}
      {aConfirmer && (
        <div className="venu" role="group" aria-label={`Venu le ${dateCourte(j.date)} ?`}>
          <span>Il est venu ?</span>
          <button className="plein" onClick={() => setEdition('venu')}>Oui</button>
          <button onClick={() => ecrire({ id: j.id, type: j.type, date: j.date, texte: j.texte, arbreId: null, absent: true }, `Pas venu : ${dateCourte(j.date)}`)}>Non</button>
        </div>
      )}
    </li>
  );
}

const nomMois = (cle) => MOIS[Number(cle.slice(5)) - 1];

export default function Jardinier() {
  const { journal, auj, agir } = useJardin();
  const annees = recapituler(journal);
  const P = prevus(journal);
  const aConfirmer = P.filter((j) => j.date <= auj).length;
  const defaut = annees.flatMap((a) => a.passages)[0]?.heures;
  const ligne = (j) => <Passage key={j.id} j={j} defaut={defaut} note={setChoix} />;
  const [choix, setChoix] = useState('');
  const an = annees.find((a) => a.cle === choix) ?? annees[0];
  const rang = annees.indexOf(an);
  const [avant, apres] = [annees[rang + 1], annees[rang - 1]];
  const parMois = MOIS.map((nom, i) => ({ nom, ...(an?.mois.find((m) => Number(m.cle.slice(5)) === i + 1) ?? { heures: 0, du: 0 }) }));
  const haut = Math.max(...parMois.map((m) => m.heures)) || 1;
  return (
    <main className="page bandeaux">
      <div className="titre"><h1>Jardinier</h1><Link to="/journal" className="retour">Journal</Link></div>
      <Saisie key={defaut ? 'suite' : 'debut'} defaut={defaut} note={setChoix} />
      {P.length > 0 && <Bande theme={{ id: 'prevus', nom: 'Passages prévus', icone: 'horloge' }} L={P} ouverte resume={aConfirmer ? `${aConfirmer} à confirmer` : `le prochain ${jour(P[0].date, auj)}`} rendre={ligne} />}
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
            {an.mois.map((m, i) => <Bande key={m.cle} theme={{ id: m.du ? 'vite' : m.passages.length ? 'fait' : 'mensuel', nom: <span className="majuscule bloc">{nomMois(m.cle)} {an.cle}</span>, icone: 'calendrier' }} L={m.lignes} n={direHeures(m.heures)} resume={m.passages.length ? `${direPassages(m.passages.length)}, ${m.du ? `${direHeures(m.du)} à payer` : 'tout payé'}` : 'pas venu'} ouverte={!i} rendre={ligne} />)}
          </div>
        </>
      ) : !P.length && <p className="vide">Note son premier passage : le total de chaque mois s'affichera ici.</p>}
    </main>
  );
}
