import { Link } from 'react-router-dom';
import { useJardin } from '../Jardin.jsx';
import Ciel from '../composants/Ciel.jsx';
import Alertes from '../composants/Alertes.jsx';
import Tache, { TexteParasite } from '../composants/Tache.jsx';
import Savoir from '../composants/Savoir.jsx';
import { Bande, EVITER, Frise, Ligne, rangerTaches } from '../composants/Bande.jsx';
import { THEMES } from '../moteur/fiches.js';
import { Cibles } from '../composants/Picto.jsx';
import { ciblesDe } from '../moteur/moteur.js';
import { MOIS } from '../moteur/dates.js';

const VITE = { id: 'vite', nom: 'À faire vite', icone: 'horloge' };
const SURVEILLER = { ...THEMES.find((t) => t.id === 'maladies'), nom: 'À surveiller' };
const ATTENTE = { id: 'attente', nom: 'En attente', icone: 'horloge' };
const FAIT = { id: 'fait', nom: 'Déjà fait', icone: 'perso' };

export default function Aujourdhui() {
  const { plan, alertes, regles, ctx, auj, nuageEtat } = useJardin();
  const par = (s) => plan.filter((p) => p.statut === s);
  const [faire, attente, interdit, fait] = ['faire', 'attente', 'interdit', 'fait'].map(par);
  const vite = faire.filter((t) => t.urgent);
  const m = Number(auj.slice(5, 7));
  const suivant = (m % 12) + 1;
  const bientot = regles.filter((r) => r.mois.includes(suivant) && !r.mois.includes(m) && ciblesDe(r, ctx).length);
  const frise = (r) => <Frise mois={r.mois} non={r.interdit} ici={m} />;
  const titres = (L) => L.map((t) => t.regle.titre).join(', ');
  const tache = (t) => <li key={t.regle.id}><Tache t={t} /></li>;
  return (
    <>
      <Ciel />
      <main className="page bandeaux accueil">
        {nuageEtat.erreur && nuageEtat.erreur !== 'hors ligne' && <p className="condition" role="alert">Synchronisation impossible : {nuageEtat.erreur}. <Link to="/reglages">Réglages</Link></p>}
        <Alertes />
        <h1>{faire.length === 0 ? 'Rien à faire au jardin' : faire.length === 1 ? 'Une tâche possible' : `${faire.length} tâches possibles`}</h1>
        {interdit.length > 0 && <Bande theme={EVITER} L={interdit} resume={titres(interdit)} rendre={(t) => <li key={t.regle.id}><Tache t={t} frise={frise(t.regle)} /></li>} />}
        {faire.length ? (
          <section aria-label="À faire" className="bandes">
            {vite.length > 0 && <Bande theme={VITE} L={vite} resume={titres(vite)} ouverte rendre={tache} />}
            {rangerTaches(faire.filter((t) => !t.urgent), (t) => t.regle.type).map(([th, L]) => <Bande key={th.id} theme={th} L={L} resume={titres(L)} ouverte rendre={tache} />)}
          </section>
        ) : <p className="vide">Aucune tâche ne réunit les bonnes conditions pour l'instant. Regarde ce qui attend, plus bas.</p>}
        <div className="bandes">
          {alertes.length > 0 && <Bande theme={SURVEILLER} L={alertes} ouverte resume={alertes.map((a) => a.p.nom).join(', ')} rendre={({ p, cibles, why, quand }) => <Ligne key={p.id} titre={p.nom} quand={quand} sous={cibles && <Cibles cibles={cibles} />} frise={<Frise mois={p.mois} ici={m} />}><TexteParasite p={p} why={why} /></Ligne>} />}
          {attente.length > 0 && <Bande theme={ATTENTE} L={attente} resume={titres(attente)} rendre={tache} />}
          {bientot.length > 0 && <Bande theme={{ id: 'mensuel', nom: `À partir de ${MOIS[suivant - 1]}`, icone: 'calendrier' }} L={bientot} resume={bientot.map((r) => r.titre).join(', ')} rendre={(r) => <Ligne key={r.id} titre={r.titre} sous={<Cibles cibles={ciblesDe(r, ctx)} />} frise={frise(r)}>{r.perso ? <p className="discret">Ta tâche, à modifier dans le calendrier.</p> : <Savoir id={r.id} taille={r.type === 'taille'} />}</Ligne>} />}
          {fait.length > 0 && <Bande theme={FAIT} L={fait} resume={titres(fait)} rendre={tache} />}
        </div>
      </main>
    </>
  );
}
