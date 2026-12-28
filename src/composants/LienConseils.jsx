import { Link } from 'react-router-dom';
import { Icone } from './Icone.jsx';
import { useFiches } from './fiches.js';

export default function LienConseils({ filtre, suite, simple }) {
  const { biblio, trouver } = useFiches();
  const n = trouver(filtre).length;
  if (biblio && !n) return null;
  if (simple) return <Link to={`/conseils?${new URLSearchParams(filtre)}`} className="lien-simple">{biblio ? `${n} conseil${n > 1 ? 's' : ''}` : 'Conseils'} ›</Link>;
  return (
    <Link to={`/conseils?${new URLSearchParams(filtre)}`} className="bouton vers-conseils">
      <Icone nom="livre" taille={20} /> {n > 1 ? `Les ${n} conseils` : n ? 'Le conseil' : 'Les conseils'} {suite}
    </Link>
  );
}
