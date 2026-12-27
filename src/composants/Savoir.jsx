// Méthode, limites, désaccords et sources d'un conseil.
import savoir from '../donnees/conseils.json';

export const DOCUMENTS = savoir.documents;
export const conseil = (id) => savoir.conseils[id] ?? { sources: [] };
const page = (p) => (/^\d/.test(p) ? `p.\u00a0${p}` : p.charAt(0).toLowerCase() + p.slice(1));

export default function Savoir({ id, taille }) {
  const c = conseil(id);
  return (
    <div className="savoir">
      {c.methode && <p>{c.methode}</p>}
      {taille && <p>Avant de couper : lames propres et désinfectées à l'alcool, et de nouveau entre deux arbres.</p>}
      {c.produit && <p className="condition">Produit : les livres sont anciens. Vérifie sur l'étiquette l'autorisation actuelle, l'usage et la dose.</p>}
      {c.desaccord && <p><b>Les auteurs divergent.</b> {c.desaccord}</p>}
      {c.sources.length > 0 ? (
        <details className="sources">
          <summary>{c.sources.length > 1 ? `${c.sources.length} passages dans tes livres` : '1 passage dans tes livres'}<span className="chevron" aria-hidden="true" /></summary>
          <ul>
            {c.sources.map((s) => <li key={s.titre + s.page}><cite>{s.titre}</cite>, {page(s.page)}<span className="discret">{s.resume}</span></li>)}
          </ul>
        </details>
      ) : <p className="condition">Non trouvé dans tes livres : simple connaissance générale.</p>}
      {c.limites && <p className="discret">{c.limites}</p>}
    </div>
  );
}
