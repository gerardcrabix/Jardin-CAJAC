import { Link } from 'react-router-dom';
import { useJardin } from '../Jardin.jsx';
import { alertesMeteo } from '../moteur/alertes.js';
import Temps from './Temps.jsx';

const PICTO = { gel: 'gel', chaud: 'soleil', vent: 'vent', neige: 'neige', pluie: 'pluie' };
const Consignes = ({ titre, classe, L }) => L.length > 0 && (
  <div className={classe}>
    <h3>{titre}</h3>
    <ul>{L.map((c) => <li key={c.texte}>{c.texte}{c.src && <> <Link to={`/conseils?id=${c.src}`} aria-label={`Source : ${c.texte}`}>Source</Link></>}</li>)}</ul>
  </div>
);

export default function Alertes() {
  const { ctx } = useJardin();
  const A = alertesMeteo(ctx);
  if (!A.length) return null;
  return (
    <section aria-label="Alertes météo">
      <h2 className="masque">Alertes de la semaine</h2>
      <div className="alertes">
        {A.map((a) => (
          <details key={a.type} className={`alerte-meteo ${a.type}`}>
            <summary>
              <Temps nom={PICTO[a.type]} />
              <span><strong>{a.titre}</strong><span>{a.quand}</span><span>{a.court}.</span></span>
              <span className="chevron" aria-hidden="true" />
            </summary>
            <Consignes titre="À ne pas faire" classe="non" L={a.eviter} />
            <Consignes titre="À faire" classe="oui" L={a.faire} />
            <p className="sans-source">Sans lien « Source » : conseil de bon sens, absent de tes livres.</p>
          </details>
        ))}
      </div>
    </section>
  );
}
