import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useJardin } from '../Jardin.jsx';
import { resumeCibles } from '../moteur/moteur.js';
import { Icone } from './Icone.jsx';

export default function Tache({ t }) {
  const { marquerFait, demarquer, reporter } = useJardin();
  const [ouvert, setOuvert] = useState(false);
  const { regle, cibles, restantes, statut } = t;
  const faites = cibles.length - restantes.length;
  const actif = statut === 'faire' || statut === 'attente';
  const idd = `detail-${regle.id}`;
  return (
    <article className={`tache ${statut} ${t.urgent ? 'urgent' : ''}`}>
      <button className="tache-tete" aria-expanded={ouvert} aria-controls={idd} onClick={() => setOuvert(!ouvert)}>
        <span className="pastille"><Icone nom={regle.type} /></span>
        <span>
          {t.quand && <span className="quand">{t.quand}</span>}
          <strong>{regle.titre}</strong>
          <span className="discret">{resumeCibles(restantes.length ? restantes : cibles)}</span>
          {statut === 'attente' && <span className="discret">{t.why}</span>}
          {statut === 'faire' && regle.stade && <span className="condition">À vérifier sur place : {regle.stade}</span>}
        </span>
        <span className="chevron" aria-hidden="true" />
      </button>
      {faites > 0 && statut !== 'fait' && (
        <div className="avancement">
          <progress value={faites} max={cibles.length} aria-label="Avancement" /> {faites} sur {cibles.length}
        </div>
      )}
      {statut === 'faire' && (
        <div className="actions">
          <button className="plein" onClick={() => marquerFait(t, restantes)}>{restantes.length > 1 ? 'Tout est fait' : 'Fait'}</button>
          {!t.urgent && <button onClick={() => reporter(t)}>Dans 7 jours</button>}
        </div>
      )}
      {ouvert && (
        <div className="detail" id={idd}>
          {actif || statut === 'fait' ? (
            <fieldset>
              <legend>{statut === 'fait' ? 'Fait (décocher pour corriger)' : "Cocher au fur et à mesure"}</legend>
              {cibles.map((c) => {
                const fait = !restantes.some((r) => r.cle === c.cle);
                return (
                  <label key={c.cle} className="coche">
                    <input type="checkbox" checked={fait} onChange={() => (fait ? demarquer(t, c) : marquerFait(t, [c]))} />
                    <span>{c.label}{c.arbre && <small> n° {c.arbre.id}, {c.arbre.zone}, {c.arbre.position}</small>}</span>
                  </label>
                );
              })}
            </fieldset>
          ) : (
            <ul>{cibles.map((c) => <li key={c.cle}>{c.arbre ? <Link to={`/arbres/${c.arbre.id}`}>{c.label}, n° {c.arbre.id}</Link> : c.label}</li>)}</ul>
          )}
          {t.why && statut === 'faire' && <p>Météo : {t.why}.</p>}
          {!regle.perso && <p className="discret">Source : {regle.src.replace(/\.$/, '')}. Confiance : {regle.conf.toLowerCase()}.</p>}
        </div>
      )}
    </article>
  );
}

export function Parasite({ p, cibles, why, quand }) {
  return (
    <details className="parasite">
      <summary>
        <span>
          {quand && <span className="quand">{quand}</span>}
          <strong>{p.nom}</strong>
          {cibles && <span className="discret">{resumeCibles(cibles)}</span>}
        </span>
        <span className="chevron" aria-hidden="true" />
      </summary>
      <dl>
        <dt>Reconnaître</dt><dd>{p.symp}</dd>
        <dt>Prévenir</dt><dd>{p.prev}</dd>
        <dt>Traiter</dt><dd>{p.trait}</dd>
      </dl>
      <p className="discret">{why && `Pourquoi maintenant : ${why}. `}Confiance : {p.conf.toLowerCase()}. Source : connaissance générale, à recouper dans tes livres.</p>
    </details>
  );
}
