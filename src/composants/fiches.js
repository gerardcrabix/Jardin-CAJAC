// Bibliothèque des conseils : chargée à la première demande, une seule fois.
import { useEffect, useMemo, useState } from 'react';
import { useJardin } from '../Jardin.jsx';
import * as base from '../donnees/base.js';
import { assembler, fusionner, chercher, clesDuJardin } from '../moteur/fiches.js';
import { CONSEILS } from './Savoir.jsx';

let promesse;
let version;
// « le » : date des dernières fiches reçues de la base en ligne.
export const charger = (le) => {
  if (le !== version) promesse = undefined;
  version = le;
  return (promesse ??= Promise.all([import('../donnees/fiches.json'), base.lireBiblio()])
    .then(([{ default: locale }, distante]) => fusionner(locale, distante))
    .then((d) => ({ documents: d.documents, fiches: assembler(d, CONSEILS) }))
    .catch((e) => {
      promesse = undefined;
      throw e;
    }));
};

export function useFiches() {
  const { arbres, plantes, auj, fichesLe } = useJardin();
  const [biblio, setBiblio] = useState(null);
  const [erreur, setErreur] = useState(false);
  useEffect(() => {
    let actif = true;
    charger(fichesLe).then((b) => actif && setBiblio(b), () => actif && setErreur(true));
    return () => {
      actif = false;
    };
  }, [fichesLe]);
  const contexte = useMemo(() => ({ miennes: clesDuJardin(arbres, plantes), moisActuel: Number(auj.slice(5, 7)) }), [arbres, plantes, auj]);
  return { biblio, erreur, contexte, trouver: (filtre) => (biblio ? chercher(biblio.fiches, filtre, contexte) : []) };
}
