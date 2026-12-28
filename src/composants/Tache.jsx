import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useJardin } from '../Jardin.jsx';
import { Cibles, Picto } from './Picto.jsx';
import { lieuDe, numero } from '../moteur/moteur.js';
import { joursAEviter } from '../moteur/alertes.js';
import Savoir, { conseil } from './Savoir.jsx';

const Dessin = ({ c }) => (c.arbre || c.cle.startsWith('p:')) && <Picto nom={c.arbre?.espece ?? c.label} variete={c.arbre?.variete} taille={24} />;

// Une tâche dans une bande : « Fait » reste visible, le reste s'ouvre au toucher.
export default function Tache({ t, frise }) {
  const { marquerFait, demarquer, reporter, ctx } = useJardin();
  const [ouvert, setOuvert] = useState(false);
  const { regle, cibles, restantes, statut } = t;
  const faites = cibles.length - restantes.length;
  const actif = statut === 'faire' || statut === 'attente';
  const eviter = statut === 'faire' ? joursAEviter(regle, ctx) : [];
  const idd = `detail-${regle.id}`;
  return (
    <article className="tache">
      <button className="tache-tete" aria-expanded={ouvert} aria-controls={idd} onClick={() => setOuvert(!ouvert)}>
        <span>
          {t.quand && t.quand !== "Dès aujourd'hui" && <span className="quand">{t.quand}</span>}
          <strong>{regle.titre}</strong>
          <span className="discret"><Cibles cibles={restantes.length ? restantes : cibles} /></span>
          {statut === 'attente' && <span className="discret">{t.why}</span>}
          {statut === 'faire' && regle.stade && <span className="condition">À vérifier : {regle.stade}</span>}
          {eviter.length > 0 && <span className="eviter">Pas ces jours-là : {eviter.map((x) => `${x.quand} (${x.raison})`).join(' ; ')}</span>}
        </span>
        {frise}
      </button>
      {statut === 'faire' && <button className="plein" onClick={() => marquerFait(t, restantes)}>{restantes.length > 1 ? 'Tout fait' : 'Fait'}</button>}
      {faites > 0 && statut !== 'fait' && (
        <div className="avancement">
          <progress value={faites} max={cibles.length} aria-label="Avancement" /> {faites} sur {cibles.length}
        </div>
      )}
      {ouvert && (
        <div className="detail" id={idd}>
          {statut === 'faire' && !t.urgent && <button onClick={() => reporter(t)}>Reporter de 7 jours</button>}
          {!regle.perso && <Savoir id={regle.id} taille={regle.type === 'taille'} />}
          {actif || statut === 'fait' ? (
            <fieldset>
              <legend>{statut === 'fait' ? 'Fait (décocher pour corriger)' : "Cocher au fur et à mesure"}</legend>
              {cibles.map((c) => {
                const fait = !restantes.some((r) => r.cle === c.cle);
                return (
                  <label key={c.cle} className="coche">
                    <input type="checkbox" checked={fait} onChange={() => (fait ? demarquer(t, c) : marquerFait(t, [c]))} />
                    <Dessin c={c} /><span>{c.label}{c.arbre && <small> {lieuDe(c.arbre)}</small>}</span>
                  </label>
                );
              })}
            </fieldset>
          ) : (
            <ul>{cibles.map((c) => <li key={c.cle}><Dessin c={c} /> {c.arbre ? <Link to={`/arbres/${c.arbre.id}`}>{c.label}{numero(c.arbre)}</Link> : c.label}</li>)}</ul>
          )}
          {t.why && statut === 'faire' && <p>Météo : {t.why}.</p>}
        </div>
      )}
    </article>
  );
}

export function TexteParasite({ p, why }) {
  const c = conseil(p.id);
  return (
    <>
      <dl className="soins">
        <dt>Reconnaître</dt><dd>{c.reconnaitre}</dd>
        <dt>Prévenir</dt><dd>{c.prevenir}</dd>
        <dt>Traiter</dt><dd>{c.traiter}</dd>
      </dl>
      {why && <p className="discret">Pourquoi maintenant : {why}.</p>}
      <Savoir id={p.id} />
    </>
  );
}
