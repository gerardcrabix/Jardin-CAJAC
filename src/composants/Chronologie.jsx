// Les mois en continu, d'une année à l'autre : treize à la fois, de m-6 à m+6
// au départ. Seuls les mois visibles sont dessinés : aucun défilement natif,
// qui ne se comporte pas pareil sur iPhone.
import { useRef, useState } from 'react';
import { MOIS_COURTS } from '../moteur/dates.js';

const VISIBLES = 13;

export default function Chronologie({ mois, ici }) {
  const [choix, setChoix] = useState(null); // premier mois affiché, si on a glissé
  const geste = useRef(null);
  const max = mois.length - VISIBLES;
  const borner = (r) => Math.min(max, Math.max(0, Math.round(r)));
  const rang = borner(mois.findIndex((m) => m.cle === (choix ?? ici)) - (choix ? 0 : 6));
  const aller = (r) => setChoix(mois[borner(r)].cle);
  // Un glissement au doigt ou à la souris. « parPixel » : mois parcourus par pixel.
  const glisser = (parPixel, toucher) => ({
    onPointerDown: (e) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      geste.current = { x: e.clientX, rang, bouge: false };
    },
    onPointerMove: (e) => {
      const g = geste.current;
      if (!g) return;
      const d = e.clientX - g.x;
      if (Math.abs(d) > 5) g.bouge = true;
      if (g.bouge) aller(g.rang + d * parPixel(e.currentTarget.clientWidth));
    },
    onPointerUp: (e) => {
      if (geste.current && !geste.current.bouge) toucher?.(e);
      geste.current = null;
    },
    onPointerCancel: () => { geste.current = null; },
  });
  const surBarre = (e) => {
    const b = e.currentTarget.getBoundingClientRect();
    aller(((e.clientX - b.left) / b.width) * mois.length - VISIBLES / 2);
  };
  const vus = mois.slice(rang, rang + VISIBLES);
  const haut = Math.max(...mois.map((m) => m.heures)) || 1;
  const annees = [...new Set(vus.map((m) => m.cle.slice(0, 4)))].map((an) => [an, vus.filter((m) => m.cle.startsWith(an))]);
  return (
    <div className="chrono">
      <div className="chrono-zone" aria-hidden="true" {...glisser((l) => -VISIBLES / l)}>
        {annees.map(([an, L]) => (
          <div key={an} className="chrono-an" style={{ gridColumn: `span ${L.length}`, gridTemplateColumns: `repeat(${L.length}, minmax(0, 1fr))` }}>
            <b className={L.length === 1 ? 'seul' : ''}>{an}</b>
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
        ))}
      </div>
      <div className="chrono-barre" {...glisser((l) => mois.length / l, surBarre)}>
        <i style={{ left: `${(rang / mois.length) * 100}%`, width: `${(VISIBLES / mois.length) * 100}%` }} />
        <input type="range" aria-label="Faire défiler les mois" aria-valuetext={`De ${vus[0].cle} à ${vus.at(-1).cle}`} min="0" max={max} value={rang} onChange={(e) => aller(Number(e.target.value))} />
      </div>
    </div>
  );
}
