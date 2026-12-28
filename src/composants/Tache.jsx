import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useJardin } from '../Jardin.jsx';
import { lieuDe, numero, resumeCibles } from '../moteur/moteur.js';
import { joursAEviter } from '../moteur/alertes.js';
import { Icone } from './Icone.jsx';
import Savoir, { conseil } from './Savoir.jsx';

export default function Tache({ t }) {
  const { marquerFait, demarquer, reporter, ctx } = useJardin();
  const [ouvert, setOuvert] = useState(false);
  const { regle, cibles, restantes, statut } = t;
  const faites = cibles.length - restantes.length;
  const actif = statut === 'faire' || statut === 'attente';
  const eviter = statut === 'faire' ? joursAEviter(regle, ctx) : [];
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
          {eviter.length > 0 && <span className="eviter">Pas ces jours-là : {eviter.map((x) => `${x.quand} (${x.raison})`).join(' ; ')}</span>}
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
          {!regle.perso && <Savoir id={regle.id} taille={regle.type === 'taille'} />}
          {actif || statut === 'fait' ? (
            <fieldset>
              <legend>{statut === 'fait' ? 'Fait (décocher pour corriger)' : "Cocher au fur et à mesure"}</legend>
              {cibles.map((c) => {
                const fait = !restantes.some((r) => r.cle === c.cle);
                return (
                  <label key={c.cle} className="coche">
                    <input type="checkbox" checked={fait} onChange={() => (fait ? demarquer(t, c) : marquerFait(t, [c]))} />
                    <span>{c.label}{c.arbre && <small> {lieuDe(c.arbre)}</small>}</span>
                  </label>
                );
              })}
            </fieldset>
          ) : (
            <ul>{cibles.map((c) => <li key={c.cle}>{c.arbre ? <Link to={`/arbres/${c.arbre.id}`}>{c.label}{numero(c.arbre)}</Link> : c.label}</li>)}</ul>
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
      <TexteParasite p={p} why={why} />
    </details>
  );
}
