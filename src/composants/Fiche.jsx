// Une fiche de la bibliothèque : dépliable dans une liste, ou son texte seul.
import { Contenu, Depliable } from './Savoir.jsx';
import { conflit } from '../moteur/fiches.js';
import { nomCourt } from '../moteur/moteur.js';
import { MOIS, MOIS_COURTS } from '../moteur/dates.js';

export function TexteFiche({ f }) {
  return (
    <>
      {f.reconnaitre && <dl className="soins"><dt>Reconnaître</dt><dd>{f.reconnaitre}</dd><dt>Prévenir</dt><dd>{f.prevenir}</dd><dt>Traiter</dt><dd>{f.traiter}</dd></dl>}
      {conflit(f).map((x) => <p key={x.regle.id} className="condition alerte">Ton calendrier déconseille de tailler en {x.mois.map((m) => MOIS[m - 1]).join(', ')} : {x.especes.map((e) => nomCourt(e).toLowerCase()).join(', ')}. Voir « {x.regle.titre} ».</p>)}
      <Contenu c={f} taille={f.geste === 'Taille'} />
    </>
  );
}

export default function Fiche({ f, amoi, ouvert, sujet = f.geste }) {
  const mois = f.mois.length === 12 ? "toute l'année" : f.mois.map((m) => MOIS_COURTS[m - 1]).join(' ');
  return (
    <li>
      <Depliable ouvert={ouvert} tete={<span><strong>{f.titre}</strong><span className="discret">{amoi && <b className="amoi">Chez toi</b>}{sujet}{mois && ` · ${mois}`}</span></span>}>
        <TexteFiche f={f} />
      </Depliable>
    </li>
  );
}
