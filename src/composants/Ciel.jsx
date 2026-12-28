// En-tête : 15 jours à faire glisser ; leurs températures dessinent le relief.
// Colline lointaine = maximales, premier plan = minimales.
import { Link } from 'react-router-dom';
import { Icone } from './Icone.jsx';
import { useJardin } from '../Jardin.jsx';
import Temps from './Temps.jsx';
import { ciel, picto } from '../moteur/meteo.js';
import { dateCourte, dateLongue, ecartJours, iso, jourSemaine, versDate } from '../moteur/dates.js';

const signe = (v) => String(Math.round(v)).replace(/^-0$/, '0').replace('-', '−');

function relief(vals, y) {
  const n = vals.length;
  const P = vals.map((v, i) => [i * 100 + 50, y(v)]);
  let s = `M0 ${P[0][1]}L${P[0][0]} ${P[0][1]}`;
  for (let i = 1; i < n; i++) {
    const m = (P[i - 1][0] + P[i][0]) / 2;
    s += `C${m} ${P[i - 1][1]} ${m} ${P[i][1]} ${P[i][0]} ${P[i][1]}`;
  }
  return `${s}L${n * 100} ${P[n - 1][1]}V200H0Z`;
}

export default function Ciel() {
  const { jours, auj, meteo, meteoEtat, actualiserMeteo, lieu } = useJardin();
  const J = jours.filter((j) => j.d >= auj && j.tmin != null && j.tmax != null).slice(0, 15);
  const vieux = meteo ? ecartJours(meteo.jour, auj) : 0;
  const heure = meteo && new Date(meteo.releveLe).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const j0 = J[0]?.d === auj ? J[0] : null;

  let corps = null;
  if (J.length >= 3) {
    const bas = Math.min(-1, ...J.map((j) => j.tmin));
    const haut = Math.max(8, ...J.map((j) => j.tmax));
    const y = (v) => 175 - ((v - bas) / (haut - bas)) * 150;
    corps = (
      <div className="previsions" role="region" aria-label={`Météo sur ${J.length} jours`} tabIndex={0}>
        <svg viewBox={`0 0 ${J.length * 100} 200`} preserveAspectRatio="none" aria-hidden="true">
          <path className="loin" d={relief(J.map((j) => j.tmax), y)} />
          <path className="pres" d={relief(J.map((j) => j.tmin), y)} />
        </svg>
        <ol>
          {J.map((j) => (
            <li key={j.d} className={j.tmin <= 0 ? 'gel' : ''} aria-label={`${dateCourte(j.d)} : ${ciel(j.code) && `${ciel(j.code)}, `}${signe(j.tmin)} à ${signe(j.tmax)} °C, ${j.pluie >= 1 ? `${Math.round(j.pluie)} mm de pluie` : 'sec'}`}>
              <span>{j.d === auj ? 'auj.' : `${jourSemaine(j.d).slice(0, 3)} ${versDate(j.d).getDate()}`}</span>
              <Temps nom={picto(j.code)} />
              <b>{signe(j.tmax)}°</b>
              <i>{signe(j.tmin)}°</i>
              <small>{j.pluie >= 1 ? `${Math.round(j.pluie)} mm` : '\u00a0'}</small>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <header className="ciel">
      <div className="ciel-texte">
        <p>
          <strong>{jourSemaine(auj)} {versDate(auj).getDate()} {dateLongue(auj).split(' ')[1]}, {lieu.nom}</strong>
          <span>{j0 && ciel(j0.code) && `${ciel(j0.code)}, `}{meteoEtat.occupe ? 'mise à jour…' : meteo ? `météo reçue ${iso(new Date(meteo.releveLe)) === auj ? 'à' : `le ${dateCourte(iso(new Date(meteo.releveLe)))} à`} ${heure}` : 'pas encore de météo'}</span>
        </p>
        <button aria-label="Actualiser la météo" disabled={meteoEtat.occupe} onClick={() => actualiserMeteo(lieu)}><Icone nom="actualiser" /></button>
        <Link to="/journal/jardinier" aria-label="Passage du jardinier"><Icone nom="jardinier" /></Link>
        <Link to="/reglages" aria-label="Réglages"><Icone nom="reglages" /></Link>
      </div>
      {corps}
      {(!corps || meteoEtat.erreur || vieux > 1) && (
        <p className="ciel-etat" role="status">
          {meteoEtat.occupe ? 'Récupération de la météo…' : meteoEtat.erreur || (meteo ? '' : 'Pas encore de prévision.')}
          {!meteoEtat.occupe && meteo && ` Prévision du ${dateLongue(meteo.jour)}.`}
        </p>
      )}
    </header>
  );
}
