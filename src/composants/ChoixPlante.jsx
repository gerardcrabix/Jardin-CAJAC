// Choix de la plante, en plein écran : celles du jardin d'un coup, puis toutes
// les autres de A à Z.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icone } from './Icone.jsx';
import { Picto, aUnDessin } from './Picto.jsx';
import { initiale, sansAccent } from '../moteur/fiches.js';

const debut = (nom, r) => sansAccent(nom).split(/[^a-z0-9]+/).some((m) => m.startsWith(r)) || sansAccent(nom).startsWith(r);

export default function ChoixPlante({ plantes: { miennes, groupes, autres }, valeur, choisir, fermer }) {
  const boite = useRef(null);
  const corps = useRef(null);
  const [q, setQ] = useState('');
  const chezMoi = miennes.some((p) => p.cle === valeur);
  const [onglet, setOnglet] = useState(valeur && valeur !== 'miennes' && !chezMoi ? 'autres' : 'miennes');
  useEffect(() => {
    const d = boite.current;
    d.showModal();
    return () => d.close();
  }, []);
  useEffect(() => {
    corps.current.scrollTop = 0;
  }, [onglet, q]);

  const parLettre = useMemo(() => {
    const G = new Map();
    for (const p of autres) G.set(initiale(p.nom), [...(G.get(initiale(p.nom)) ?? []), p]);
    return [...G];
  }, [autres]);
  const r = sansAccent(q.trim());
  const garder = (L) => L.filter((p) => debut(p.nom, r));
  const cases = (L, classe = '') => (
    <div className={`cases ${classe}`}>
      {L.map((p) => <button key={p.cle} aria-pressed={p.cle === valeur} onClick={() => choisir(p.cle)}>{aUnDessin(p.nom) && <Picto nom={p.nom} />}<span className="nom">{p.nom}</span>{!classe && <span className="nb">{p.n}</span>}</button>)}
    </div>
  );
  const aller = (l) => corps.current.querySelector(`[data-lettre="${l}"]`)?.scrollIntoView({ block: 'start' });
  const index = !r && onglet === 'autres';
  const trouvees = r ? [['Chez toi', garder(miennes)], ['Autres plantes', garder(autres)], ['Groupes', garder(groupes)]].filter(([, L]) => L.length) : [];

  return (
    <dialog ref={boite} className="choix" aria-labelledby="choix-titre" onCancel={(e) => { e.preventDefault(); fermer(); }}>
      <div className="choix-tete">
        <div className="titre"><h2 id="choix-titre">Quelle plante ?</h2><button className="lien" onClick={fermer}>Fermer</button></div>
        <div className="recherche"><Icone nom="loupe" taille={22} /><input type="search" enterKeyHint="search" aria-label="Nom de la plante" placeholder="Nom de la plante" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {!r && (
          <div className="choix-onglets">
            <button aria-pressed={onglet === 'miennes'} onClick={() => setOnglet('miennes')}>Chez toi · {miennes.length}</button>
            <button aria-pressed={onglet === 'autres'} onClick={() => setOnglet('autres')}>Autres · {autres.length}</button>
          </div>
        )}
      </div>
      <div ref={corps} className={index ? 'choix-corps index' : 'choix-corps'}>
        {valeur && !r && <button className="lien" onClick={() => choisir('')}>Revenir à toutes les plantes</button>}
        {r ? trouvees.map(([t, L]) => [<h3 key={t}>{t}</h3>, <div key={`${t}-l`}>{cases(L)}</div>]) : onglet === 'miennes' ? (
          <>
            {valeur !== 'miennes' && <button className="lien" onClick={() => choisir('miennes')}>Voir toutes mes plantes ensemble</button>}
            {cases(miennes, 'miennes')}
          </>
        ) : (
          <>
            {groupes.length > 0 && <><h3>Groupes</h3>{cases(groupes)}</>}
            {parLettre.map(([l, L]) => <section key={l} data-lettre={l}><h3>{l}</h3>{cases(L)}</section>)}
          </>
        )}
        {r && !trouvees.length && <p className="vide">Aucune plante de ce nom dans les conseils.</p>}
      </div>
      {index && (
        <nav className="lettres" aria-label="Aller à la lettre" onPointerMove={(e) => { const l = e.buttons && document.elementFromPoint(e.clientX, e.clientY)?.dataset?.aller; if (l) aller(l); }}>
          {parLettre.map(([l]) => <button key={l} data-aller={l} onClick={() => aller(l)}>{l}</button>)}
        </nav>
      )}
    </dialog>
  );
}
