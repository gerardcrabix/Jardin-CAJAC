// Méthode, limites, désaccords et sources d'un conseil.
import { useEffect, useState } from 'react';
import * as base from '../donnees/base.js';
import Planches from './Planches.jsx';
import savoir from '../donnees/conseils.json';

export const CONSEILS = savoir.conseils;
export const conseil = (id) => savoir.conseils[id] ?? { sources: [] };
const page = (p) => (/^\d/.test(p) ? `p.\u00a0${p}` : p.charAt(0).toLowerCase() + p.slice(1));

const compter = (S) => {
  const w = S.filter((s) => s.url).length;
  const l = S.length - w;
  return [l && `${l} passage${l > 1 ? 's' : ''} dans tes livres`, w && `${w} page${w > 1 ? 's' : ''} web, hors de tes livres`].filter(Boolean).join(', ');
};

export default function Savoir({ id, taille }) {
  const [detail, setDetail] = useState(null);
  useEffect(() => {
    base.lireFiche(id).then((f) => setDetail(f ?? null), () => {});
  }, [id]);
  return <Contenu id={id} c={detail ?? conseil(id)} taille={taille} />;
}

const Liste = ({ titre, L, ordre }) => {
  const B = ordre ? 'ol' : 'ul';
  return L?.length > 0 && <div><b>{titre}</b><B>{L.map((x) => <li key={x}>{x}</li>)}</B></div>;
};

export function Contenu({ id, c, taille }) {
  return (
    <div className="savoir">
      <Planches id={id} />
      {c.methode && <p>{c.methode}</p>}
      {c.pourquoi && <p><b>Pourquoi.</b> {c.pourquoi}</p>}
      {c.varietes?.length > 0 && <p><b>Variétés citées.</b> {c.varietes.join(', ')}.</p>}
      <Liste titre="Matériel" L={c.materiel} />
      <Liste titre="Étapes" L={c.etapes} ordre />
      <Liste titre="Doses et mesures" L={c.doses} />
      <Liste titre="À éviter" L={c.erreurs} />
      {c.suivi && <p><b>Ensuite.</b> {c.suivi}</p>}
      {c.condition && <p><b>Condition.</b> {c.condition.replace(/\.$/, '')}.</p>}
      {c.delai && <p><b>Délai.</b> {c.delai.replace(/\.$/, '')}.</p>}
      {taille && <p>Avant de couper : lames propres et désinfectées à l'alcool, et de nouveau entre deux arbres.</p>}
      {c.produit && <p className="condition">Produit : une partie des livres est ancienne. Vérifie sur l'étiquette l'autorisation actuelle, l'usage et la dose.</p>}
      {c.desaccord && <p><b>Les auteurs divergent.</b> {c.desaccord}</p>}
      {c.sources.length > 0 ? (
        <details className="sources">
          <summary>{compter(c.sources)}<span className="chevron" aria-hidden="true" /></summary>
          <ul>
            {c.sources.map((s) => <li key={s.titre + s.page + s.resume}>{s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.titre}</a> : <cite>{s.titre}</cite>}, {page(s.page)}{s.article && ` (${s.article})`}<span className="discret">{s.resume}{s.citation && ` « ${s.citation} »`}</span></li>)}
          </ul>
        </details>
      ) : <p className="condition">Non trouvé dans tes livres : simple connaissance générale.</p>}
      {c.limites && <p className="discret">{c.limites}</p>}
    </div>
  );
}

export const Depliable = ({ tete, ouvert, children }) => (
  <details className="depliable" open={ouvert}>
    <summary>{tete}<span className="chevron" aria-hidden="true" /></summary>
    {children}
  </details>
);
