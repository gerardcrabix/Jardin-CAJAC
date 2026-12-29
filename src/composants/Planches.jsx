// Images des livres jointes à une fiche. Elles viennent de l'espace privé en
// ligne, jamais du site public, et ne se montrent qu'une fois connecté.
import { useEffect, useRef, useState } from 'react';
import { useJardin } from '../Jardin.jsx';
import * as base from '../donnees/base.js';

export default function Planches({ id }) {
  const { planches, nuageEtat, nuageLe } = useJardin();
  const L = nuageEtat.connecte ? planches.filter((p) => id in p.fiches) : [];
  const fichiers = L.map((p) => p.fichier).join(' ');
  const [adresses, setAdresses] = useState({});
  const [vue, setVue] = useState(null);
  useEffect(() => {
    if (!fichiers) return;
    let actif = true;
    const faites = [];
    Promise.all(fichiers.split(' ').map(async (f) => [f, await base.lireImage(f)])).then((R) => {
      if (!actif) return;
      setAdresses(Object.fromEntries(R.filter(([, b]) => b).map(([f, b]) => {
        faites.push(URL.createObjectURL(b));
        return [f, faites.at(-1)];
      })));
    }, () => {});
    return () => {
      actif = false;
      faites.forEach((a) => URL.revokeObjectURL(a));
    };
  }, [fichiers, nuageLe]);
  if (!L.length) return null;
  const recues = L.filter((p) => adresses[p.fichier]);
  return (
    <div>
      {recues.length < L.length && <p className="discret">Images pas encore reçues : elles arrivent avec la synchronisation.</p>}
      <ul className={recues.length > 1 ? 'planches plusieurs' : 'planches'}>
        {recues.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => setVue(p)}><img src={adresses[p.fichier]} alt={`${p.titre}, agrandir`} /></button>
            <span className="discret">{p.source}</span>
          </li>
        ))}
      </ul>
      {L.map((p) => p.fiches[id] && <p key={p.id} className="discret">{p.fiches[id]}</p>)}
      {vue && <Agrandie p={vue} src={adresses[vue.fichier]} fermer={() => setVue(null)} />}
    </div>
  );
}

function Agrandie({ p, src, fermer }) {
  const ref = useRef(null);
  const [grand, setGrand] = useState(false);
  useEffect(() => ref.current.showModal(), []);
  return (
    <dialog ref={ref} className="planche-vue" aria-label={p.titre} onClose={fermer}>
      <header><span><strong>{p.titre}</strong><span className="discret">{p.source}</span></span><button type="button" onClick={() => ref.current.close()}>Fermer</button></header>
      <div className="planche-cadre"><button type="button" className={grand ? 'grand' : ''} aria-label={grand ? 'Voir en entier' : 'Agrandir encore'} onClick={() => setGrand(!grand)}><img src={src} alt={p.titre} /></button></div>
    </dialog>
  );
}
