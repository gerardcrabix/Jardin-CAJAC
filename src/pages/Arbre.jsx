import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useJardin } from '../Jardin.jsx';
import { PARASITES } from '../donnees/parasites.js';
import { age, ciblesDe, estHaie, famille, lieuDe, nomCourt } from '../moteur/moteur.js';
import { dateCourte, dateLongue, MOIS, MOIS_COURTS } from '../moteur/dates.js';
import { Silhouette } from '../composants/Icone.jsx';
import { Parasite } from '../composants/Tache.jsx';
import Retrait from '../composants/Retrait.jsx';
import { Depliable } from '../composants/Savoir.jsx';
import * as base from '../donnees/base.js';
import LienConseils from '../composants/LienConseils.jsx';
import { cleDe } from '../moteur/fiches.js';
import { Entree, SaisieJournal } from '../composants/Carnet.jsx';

function Question({ a, regles }) {
  const { jours, auj, journal, lieu } = useJardin();
  const [q, setQ] = useState('');
  const [etat, setEtat] = useState('');
  const texte = () =>
    [
      `Tu conseilles un jardinier amateur exigeant à ${lieu.nom} (France). Réponds en français : constat, hypothèses avec niveau de confiance, action concrète et quand la faire selon la météo. N'invente pas de source ; dis quand tu n'es pas sûr.`,
      `Arbre : ${a.espece} ${a.variete || ''}, zone ${a.zone}, ${a.position}, forme ${a.forme}, planté ${a.plantation || 'date inconnue'}.`,
      `Travaux prévus dans l'année : ${regles.map((r) => `${r.titre} (${r.mois.map((m) => MOIS[m - 1]).join(', ')})`).join(' ; ') || 'aucun'}.`,
      `Prévision :\n${jours.filter((j) => j.d >= auj).slice(0, 10).map((j) => `${dateCourte(j.d)} : ${j.tmin} à ${j.tmax} °C, pluie ${j.pluie} mm`).join('\n') || 'indisponible'}`,
      `Journal :\n${journal.filter((j) => j.arbreId === a.id).map((j) => `${j.date} ${j.type} : ${j.texte}`).join('\n') || 'vide'}`,
      `Question : ${q.trim()}`,
    ].join('\n\n');
  async function copier(e) {
    e.preventDefault();
    try {
      await navigator.clipboard.writeText(texte());
      setEtat('ok');
    } catch {
      setEtat('ko');
    }
  }
  return (
    <form className="formulaire" onSubmit={copier}>
      <label htmlFor="q">Une question sur cet arbre ?
        <textarea id="q" value={q} onChange={(e) => { setQ(e.target.value); setEtat(''); }} placeholder="Feuilles tachées de brun, que faire ?" required />
      </label>
      <button className="plein">Copier pour Claude</button>
      <p className="discret" role="status">
        {etat === 'ok' ? <>Copié avec la fiche, la météo et le journal. <a href="https://claude.ai/new" target="_blank" rel="noreferrer">Ouvrir Claude</a> et coller, avec une photo si utile.</> : etat === 'ko' ? 'Copie refusée par le navigateur.' : ''}
      </p>
    </form>
  );
}

export default function Arbre() {
  const { id } = useParams();
  const { tousArbres, regles, ctx, auj, plan, journal, agir } = useJardin();
  const nav = useNavigate();
  const a = tousArbres.find((x) => String(x.id) === id);
  if (!a) return <main className="page"><p>Cet arbre n'existe plus.</p><Link to="/arbres">Retour aux arbres</Link></main>;
  const cle = `a${a.id}`;
  const siens = regles.filter((r) => ciblesDe(r, ctx).some((c) => c.cle === cle));
  const paras = PARASITES.filter((p) => ciblesDe(p, ctx).some((c) => c.cle === cle));
  const now = plan.filter((p) => p.statut === 'faire' && p.restantes.some((c) => c.cle === cle));
  const notes = journal.filter((j) => j.arbreId === a.id).sort((x, y) => y.date.localeCompare(x.date));
  const m = Number(auj.slice(5, 7));
  const retirer = async (fin) => {
    if (await agir(() => base.ecrire('arbres', { ...a, fin }), 'Retiré du jardin', () => agir(() => base.ecrire('arbres', a)))) nav('/arbres', { replace: true });
  };
  if (a.fin) {
    const { fin, ...vivant } = a;
    return (
      <main className="page">
        <div className="titre"><Link to="/arbres" className="retour">Arbres</Link></div>
        <h1>{nomCourt(a.espece)}</h1>
        <p>{a.variete && `${a.variete}, `}{lieuDe(a)}</p>
        <p className="condition">{fin.raison === 'autre' ? 'Retiré' : fin.raison[0].toUpperCase() + fin.raison.slice(1)} le {dateLongue(fin.date)}.</p>
        {fin.texte && <p className="texte">{fin.texte}</p>}
        <button onClick={() => agir(() => base.ecrire('arbres', vivant), 'Remis dans le jardin')}>Remettre dans le jardin</button>
        <section><h2>Journal</h2>{notes.map((j) => <Entree key={j.id} j={j} />)}<SaisieJournal arbreId={a.id} /></section>
      </main>
    );
  }
  return (
    <main className="page">
      <div className="titre"><Link to="/arbres" className="retour">Arbres</Link><Link to={`/arbres/${a.id}/modifier`} className="bouton">Modifier</Link></div>
      <header className="fiche">
        <Silhouette famille={famille(a.espece)} age={age(a, Number(auj.slice(0, 4)))} taille={92} />
        <div>
          <h1>{nomCourt(a.espece)}</h1>
          <p>{a.variete || (estHaie(a) ? 'Essence à préciser' : 'Variété inconnue')}</p>
          <p className="discret">{a.aPlanter ? 'À planter. Une fois en terre, touche Modifier : indique où, et décoche « Pas encore planté ».' : a.zone === 'à préciser' ? `Touche Modifier pour indiquer ${estHaie(a) ? 'où, quoi et depuis quand' : "où il est et son espèce"}.` : `${lieuDe(a)}. Forme : ${a.forme}.`} {a.plantation ? (String(a.plantation).startsWith('>') ? `Plus de ${String(a.plantation).slice(1)}.` : `Planté en ${a.plantation}.`) : ''}</p>
        </div>
      </header>
      <LienConseils filtre={{ plante: cleDe(a.espece) }} suite={`pour : ${nomCourt(a.espece).toLowerCase()}`} />
      {now.length > 0 && <section><h2>En ce moment</h2><ul className="liste simple">{now.map((t) => <li key={t.regle.id}><Link to="/">{t.regle.titre}</Link>{t.quand && ` : ${t.quand.toLowerCase()}`}</li>)}</ul></section>}
      <section>
        <h2>Son année</h2>
        {siens.length ? (
          <div className="frise">
            <div className="frise-mois" aria-hidden="true">{MOIS_COURTS.map((x, i) => <span key={x} className={i + 1 === m ? 'actuel' : ''}>{x[0].toUpperCase()}</span>)}</div>
            {siens.map((r) => (
              <div key={r.id}>
                <p>{r.titre}<span className="masque"> : {r.mois.map((x) => MOIS[x - 1]).join(', ')}</span></p>
                <div className="frise-ligne" aria-hidden="true">{MOIS.map((x, i) => <i key={x} className={r.mois.includes(i + 1) ? 'oui' : r.interdit?.includes(i + 1) ? 'non' : ''} />)}</div>
              </div>
            ))}
            <p className="discret">Vert : à faire. Rouge : à éviter.</p>
          </div>
        ) : <p className="vide">Aucune règle connue pour cette espèce. Tu peux ajouter tes propres tâches depuis le calendrier.</p>}
      </section>
      <section><h2>Journal</h2>{notes.map((j) => <Entree key={j.id} j={j} />)}<SaisieJournal arbreId={a.id} /></section>
      {paras.length > 0 && <section><h2>Maladies et ravageurs</h2><div className="liste">{paras.map((p) => <Parasite key={p.id} p={p} />)}</div></section>}
      <section><Question a={a} regles={siens} /></section>
      <section><div className="liste"><Depliable tete={<span><strong>Retirer du jardin</strong><span className="discret">Mort, arraché, donné : avec la date et l'explication</span></span>}><Retrait nom="cet arbre" valider={retirer} /></Depliable></div></section>
    </main>
  );
}
