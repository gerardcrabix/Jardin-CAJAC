// Les bandes de couleur, communes à toutes les pages.
import { useState } from 'react';
import { Icone } from './Icone.jsx';
import { Depliable } from './Savoir.jsx';
import { MOIS } from '../moteur/dates.js';
import { THEMES } from '../moteur/fiches.js';

const PAGE = 40;
const theme = (id) => THEMES.find((t) => t.id === id);
export const EVITER = { id: 'eviter', nom: 'À éviter', icone: 'interdit' };

// Les tâches du calendrier, rangées dans les thèmes des conseils.
const BANDE_DE = { taille: 'taille', soin: 'entretien', eau: 'entretien', abri: 'abri', plantation: 'plantation', recolte: 'recolte' };
const ORDRE = ['taille', 'entretien', 'abri', 'plantation', 'recolte'];
const PERSO = { id: 'perso', nom: 'Mes tâches', icone: 'perso' };
export function rangerTaches(L, typeDe) {
  const range = (x) => BANDE_DE[typeDe(x)] ?? 'perso';
  return [...ORDRE.map(theme), PERSO].map((t) => [t, L.filter((x) => range(x) === t.id)]).filter(([, l]) => l.length);
}

// Les douze mois : en couleur à faire, en rouge à éviter ; le trait haut est « ici ».
export function Frise({ mois, non = [], ici }) {
  const dire = (L) => L.map((m) => MOIS[m - 1]).join(', ');
  return (
    <span className="mois12">
      <span className="masque">{mois.length === 12 ? "toute l'année" : dire(mois)}{non.length > 0 && ` ; à éviter : ${dire(non)}`}</span>
      {MOIS.map((n, i) => <i key={n} className={`${mois.includes(i + 1) ? 'oui' : non.includes(i + 1) ? 'non' : ''}${i + 1 === ici ? ' ici' : ''}`} />)}
    </span>
  );
}

export function Bande({ theme: t, resume, L = [], n = L.length || null, rendre, ouverte = false, depart = PAGE, children }) {
  const [ouvert, setOuvert] = useState(ouverte);
  const [max, setMax] = useState(depart);
  const suite = L.length - max;
  const sous = resume ?? t.aide;
  return (
    <section className={`bande b-${t.id}`} aria-label={children ? t.nom : undefined}>
      <h2><button className="bande-tete" aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)}>
        <Icone nom={t.icone} taille={26} /><span>{t.nom}{!ouvert && sous && <small>{sous}</small>}</span>{n != null && <b>{n}</b>}<span className="chevron" aria-hidden="true" />
      </button></h2>
      {ouvert && (children ? <div className="bande-corps">{children}</div> : <ul>{L.slice(0, max).map(rendre)}</ul>)}
      {ouvert && suite > 0 && <button className="bande-tout" onClick={() => setMax(max + PAGE)}>{suite > PAGE ? `Voir ${PAGE} de plus (reste ${suite})` : suite > 1 ? `Voir les ${suite} autres` : 'Voir le dernier'}</button>}
    </section>
  );
}

// Une ligne : titre et précision à gauche, frise à droite, texte au toucher.
export const Ligne = ({ titre, sous, marque, quand, frise, ouvert, children }) => (
  <li>
    <Depliable ouvert={ouvert} tete={<><span>{quand && <span className="quand">{quand}</span>}<strong>{titre}</strong>{(marque || sous) && <span className="discret">{marque && <b className="amoi">{marque}</b>}{sous}</span>}</span>{frise}</>}>
      {children}
    </Depliable>
  </li>
);
