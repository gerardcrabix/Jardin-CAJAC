import { useState } from 'react';
import { useJardin } from '../Jardin.jsx';

export const RAISONS = ['mort', 'arraché', 'donné', 'autre'];

// Date, raison et explication, pour un arbre ou une autre plante.
export default function Retrait({ nom, valider, children }) {
  const { auj } = useJardin();
  const [f, setF] = useState({ raison: 'mort', date: auj, texte: '' });
  const champ = (k) => ({ id: `r-${k}`, value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  return (
    <form className="formulaire retrait" onSubmit={(e) => { e.preventDefault(); valider({ ...f, texte: f.texte.trim() }); }}>
      <div className="deux">
        <label htmlFor="r-raison">Raison<select {...champ('raison')}>{RAISONS.map((r) => <option key={r}>{r}</option>)}</select></label>
        <label htmlFor="r-date">Date<input type="date" {...champ('date')} max={auj} required /></label>
      </div>
      <label htmlFor="r-texte">Explication<textarea {...champ('texte')} placeholder="Racines noyées après un hiver très humide…" /></label>
      <div className="actions"><button className="plein">Retirer {nom}</button>{children}</div>
    </form>
  );
}
