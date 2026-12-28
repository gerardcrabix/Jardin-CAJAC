// Les mois en continu, d'une année à l'autre : six avant, six après au départ,
// le reste en glissant. iOS masque les barres de défilement : on a la nôtre.
import { useLayoutEffect, useRef, useState } from 'react';
import { MOIS_COURTS } from '../moteur/dates.js';

const VISIBLES = 13;

export default function Chronologie({ mois, ici }) {
  const zone = useRef(null);
  const [rang, setRang] = useState(0);
  const max = mois.length - VISIBLES;
  const depart = mois.findIndex((m) => m.cle === ici) - 6;
  const aller = (r) => {
    zone.current.scrollLeft = (r * zone.current.clientWidth) / VISIBLES;
  };
  // Au départ, et si un mois plus ancien vient allonger la liste.
  useLayoutEffect(() => aller(depart), [depart]);
  const haut = Math.max(...mois.map((m) => m.heures)) || 1;
  const annees = [...new Set(mois.map((m) => m.cle.slice(0, 4)))].map((an) => [an, mois.filter((m) => m.cle.startsWith(an))]);
  return (
    <div className="chrono">
      <div className="chrono-zone" ref={zone} aria-hidden="true" onScroll={(e) => setRang((e.currentTarget.scrollLeft / e.currentTarget.clientWidth) * VISIBLES)}>
        {annees.map(([an, L]) => (
          <div key={an} className="chrono-an" style={{ flexBasis: `${(L.length / VISIBLES) * 100}%` }}>
            <b>{an}</b>
            <div style={{ gridTemplateColumns: `repeat(${L.length}, minmax(0, 1fr))` }}>
              {L.map(({ cle, heures, du, jours }) => (
                <div key={cle} className={cle === ici ? 'ici' : ''}>
                  <span className="colonne">
                    {Array.from({ length: Math.min(jours, 4) }, (_, i) => <i key={i} className="jour" />)}
                    <span className="barre" style={{ height: `${(heures / haut) * 100}%` }}>{heures > 0 && <i style={{ height: `${(du / heures) * 100}%` }} />}</span>
                  </span>
                  <span>{MOIS_COURTS[Number(cle.slice(5)) - 1].replace('.', '')}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <input type="range" aria-label="Faire défiler les mois" min="0" max={max} step="any" value={Math.min(rang, max)} onChange={(e) => { setRang(Number(e.target.value)); aller(Number(e.target.value)); }} />
    </div>
  );
}
