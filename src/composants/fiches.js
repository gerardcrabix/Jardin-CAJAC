// Bibliothèque des conseils : chargée à la première demande, une seule fois.
import { useEffect, useMemo, useState } from 'react';
import { useJardin } from '../Jardin.jsx';
import { assembler, chercher, clesDuJardin } from '../moteur/fiches.js';
import { CONSEILS } from './Savoir.jsx';

let promesse;
const charger = () =>
  (promesse ??= import('../donnees/fiches.json')
    .then(({ default: d }) => ({ documents: d.documents, fiches: assembler(d, CONSEILS) }))
    .catch((e) => {
      promesse = undefined;
      throw e;
    }));

export function useFiches() {
  const { arbres, plantes, auj } = useJardin();
  const [biblio, setBiblio] = useState(null);
  const [erreur, setErreur] = useState(false);
  useEffect(() => {
    let actif = true;
    charger().then((b) => actif && setBiblio(b), () => actif && setErreur(true));
    return () => {
      actif = false;
    };
  }, []);
  const contexte = useMemo(() => ({ miennes: clesDuJardin(arbres, plantes), moisActuel: Number(auj.slice(5, 7)) }), [arbres, plantes, auj]);
  return { biblio, erreur, contexte, trouver: (filtre) => (biblio ? chercher(biblio.fiches, filtre, contexte) : []) };
}
