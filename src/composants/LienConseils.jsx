import { Link } from 'react-router-dom';
import { Icone } from './Icone.jsx';
import { useFiches } from './fiches.js';

export default function LienConseils({ filtre, suite }) {
  // Même tri que la page Conseils : les plantes du jardin par défaut.
  const { biblio, trouver } = useFiches();
  const n = trouver({ plante: 'miennes', ...filtre }).length;
  if (biblio && !n) return null;
  return (
    <Link to={`/conseils?${new URLSearchParams(filtre)}`} className="bouton vers-conseils">
      <Icone nom="livre" taille={20} /> {n > 1 ? `Les ${n} conseils` : n ? 'Le conseil' : 'Les conseils'} {suite}
    </Link>
  );
}
