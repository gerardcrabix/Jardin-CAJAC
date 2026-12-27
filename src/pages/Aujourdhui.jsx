import { Link } from 'react-router-dom';
import { useJardin } from '../Jardin.jsx';
import Ciel from '../composants/Ciel.jsx';
import Alertes from '../composants/Alertes.jsx';
import Tache, { Parasite } from '../composants/Tache.jsx';
import { ciblesDe } from '../moteur/moteur.js';
import { MOIS } from '../moteur/dates.js';

const Bloc = ({ titre, n, children }) => (
  <details className="bloc">
    <summary><h2>{titre} <span className="nb">{n}</span></h2><span className="chevron" aria-hidden="true" /></summary>
    {children}
  </details>
);

export default function Aujourdhui() {
  const { plan, alertes, regles, ctx, auj, nuageEtat } = useJardin();
  const par = (s) => plan.filter((p) => p.statut === s);
  const [faire, attente, interdit, fait] = ['faire', 'attente', 'interdit', 'fait'].map(par);
  const m = Number(auj.slice(5, 7));
  const suivant = (m % 12) + 1;
  const bientot = regles.filter((r) => r.mois.includes(suivant) && !r.mois.includes(m) && ciblesDe(r, ctx).length);
  const liste = (L) => L.map((t) => <Tache key={t.regle.id} t={t} />);
  return (
    <>
      <Ciel />
      <main className="page">
        {nuageEtat.erreur && nuageEtat.erreur !== 'hors ligne' && <p className="condition" role="alert">Synchronisation impossible : {nuageEtat.erreur}. <Link to="/reglages">Réglages</Link></p>}
        <Alertes />
        {faire.length ? <section aria-label="À faire">{liste(faire)}</section> : <p className="vide">Aucune tâche ne réunit les bonnes conditions pour l'instant. Regarde ce qui attend, plus bas.</p>}
        {alertes.length > 0 && (
          <section>
            <h2>À surveiller</h2>
            <div className="liste">{alertes.map((a) => <Parasite key={a.p.id} {...a} />)}</div>
          </section>
        )}
        {attente.length > 0 && <Bloc titre="En attente" n={attente.length}>{liste(attente)}</Bloc>}
        {interdit.length > 0 && <Bloc titre="À ne pas faire en ce moment" n={interdit.length}>{liste(interdit)}</Bloc>}
        {fait.length > 0 && <Bloc titre="Déjà fait" n={fait.length}>{liste(fait)}</Bloc>}
        {bientot.length > 0 && (
          <Bloc titre={`À partir de ${MOIS[suivant - 1]}`} n={bientot.length}>
            <ul className="liste simple">{bientot.map((r) => <li key={r.id}>{r.titre}</li>)}</ul>
          </Bloc>
        )}
      </main>
    </>
  );
}
