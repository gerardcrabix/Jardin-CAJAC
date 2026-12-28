import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useJardin } from '../Jardin.jsx';
import { age, estHaie, famille, lieuDe, nomCourt, numero } from '../moteur/moteur.js';
import { dateLongue } from '../moteur/dates.js';
import { Icone, Silhouette } from '../composants/Icone.jsx';
import { Bande } from '../composants/Bande.jsx';
import { cleDe } from '../moteur/fiches.js';

const ORDRE = ['Devant', 'terrasse', 'gloriette', 'milieu jardin', 'fin jardin', 'potager'];
const COL = { 'mur nord': 0, 'mur sud': 2 };
// Mêmes couleurs que les silhouettes du plan.
const FAMILLES = [
  { id: 'pepins', nom: 'Fruits à pépins', icone: 'arbre' },
  { id: 'noyau', nom: 'Fruits à noyau', icone: 'arbre' },
  { id: 'agrumes', nom: 'Agrumes', icone: 'arbre' },
  { id: 'autre', nom: 'Autres arbres', icone: 'arbre' },
  { id: 'haies', nom: 'Buis et haies', icone: 'arbre' },
];
const familleDe = (a) => (estHaie(a) ? 'haies' : cleDe(a.espece) === 'agrume' ? 'agrumes' : famille(a.espece));
const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function Arbres() {
  const { arbres, tousArbres, plan, auj } = useJardin();
  const [q, setQ] = useState('');
  const [vue, setVue] = useState('plan');
  const annee = Number(auj.slice(0, 4));
  const dus = new Set(plan.filter((p) => p.statut === 'faire').flatMap((p) => p.restantes.map((c) => c.cle)));
  const trouve = (a) => norm(`${a.espece} ${a.variete} ${a.zone} ${a.position} ${a.id}`).includes(norm(q.trim()));
  const presents = arbres.filter(trouve);
  const L = presents.filter((a) => !a.aPlanter);
  const aPlanter = presents.filter((a) => a.aPlanter);
  const partis = tousArbres.filter((a) => a.fin && trouve(a)).sort((a, b) => b.fin.date.localeCompare(a.fin.date));
  const haies = L.filter(estHaie);
  const zones = [...new Set([...ORDRE, ...arbres.map((a) => a.zone)])].filter((z) => L.some((a) => a.zone === z && !estHaie(a)));
  const parEspece = [...L].sort((a, b) => norm(a.espece).localeCompare(norm(b.espece)) || norm(a.variete ?? '').localeCompare(norm(b.variete ?? '')));
  const Arbre = ({ a, complet }) => (
    <Link to={`/arbres/${a.id}`} className="arbre">
      <Silhouette famille={famille(a.espece)} age={age(a, annee)} taille={complet ? 40 : 30} />
      <span>
        <b>{nomCourt(a.espece)}{complet && a.variete && <span> {a.variete}</span>}</b>
        <small>{complet ? lieuDe(a) : a.variete || (estHaie(a) ? 'à préciser' : numero(a).slice(2))}</small>
      </span>
      {dus.has(`a${a.id}`) && <em aria-label="tâche en cours" />}
    </Link>
  );
  return (
    <main className="page bandeaux">
      <div className="titre"><h1>{arbres.filter((a) => !estHaie(a) && !a.aPlanter).length} arbres</h1><Link className="bouton plein" to="/arbres/nouveau">Ajouter</Link></div>
      <div className="recherche"><Icone nom="loupe" taille={22} /><input id="recherche" type="search" enterKeyHint="search" aria-label="Rechercher un arbre" placeholder="Prunier, mur nord, 27…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="choix-onglets" role="group" aria-label="Affichage">
        <button aria-pressed={vue === 'plan'} onClick={() => setVue('plan')}>Plan</button>
        <button aria-pressed={vue === 'liste'} onClick={() => setVue('liste')}>Espèces</button>
      </div>
      {!L.length && !aPlanter.length && !partis.length && <p className="vide">Aucun arbre ne correspond.</p>}
      {vue === 'plan' && L.length > 0 && (
        <>
          <div className="plan">
            <div className="plan-tete"><span>Mur nord</span><span>Centre</span><span>Mur sud</span></div>
            {zones.map((z) => (
              <section key={z}>
                <h2>{z}</h2>
                <div className="rang">
                  {[0, 1, 2].map((c) => (
                    <div key={c}>{L.filter((a) => a.zone === z && !estHaie(a) && (COL[a.position] ?? 1) === c).map((a) => <Arbre key={a.id} a={a} />)}</div>
                  ))}
                </div>
              </section>
            ))}
          </div>
          {haies.length > 0 && <section><h2>Buis et haies</h2><div className="liste">{haies.map((a) => <Arbre key={a.id} a={a} />)}</div></section>}
          <p className="discret">Schéma établi d'après les zones et positions saisies, pas à l'échelle. Point orange : une tâche est possible.</p>
        </>
      )}
      {vue === 'liste' && L.length > 0 && (
        <div className="bandes">
          {FAMILLES.map((t) => [t, parEspece.filter((a) => familleDe(a) === t.id)]).filter(([, G]) => G.length).map(([t, G]) => <Bande key={t.id} theme={t} L={G} ouverte rendre={(a) => <li key={a.id}><Arbre a={a} complet /></li>} />)}
        </div>
      )}
      {aPlanter.length > 0 && <section><h2>À planter</h2><div className="liste">{aPlanter.map((a) => <Arbre key={a.id} a={a} />)}</div></section>}
      {partis.length > 0 && <section><h2>Disparus</h2><ul className="liste simple">{partis.map((a) => <li key={a.id}><Link to={`/arbres/${a.id}`}>{nomCourt(a.espece)} {a.variete}</Link><span className="discret">{a.fin.raison === 'autre' ? 'retiré' : a.fin.raison} le {dateLongue(a.fin.date)}{a.fin.texte && `. ${a.fin.texte}`}</span></li>)}</ul></section>}
    </main>
  );
}
