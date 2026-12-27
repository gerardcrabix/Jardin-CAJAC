import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useFiches } from '../composants/fiches.js';
import { Contenu, Depliable } from '../composants/Savoir.jsx';
import { cleDe, conflit, estAMoi, sansAccent } from '../moteur/fiches.js';
import { nomCourt } from '../moteur/moteur.js';
import { useJardin } from '../Jardin.jsx';
import { MOIS, MOIS_COURTS } from '../moteur/dates.js';

const PAGE = 40;
const alpha = (a, b) => sansAccent(a[1]).localeCompare(sansAccent(b[1]));

function Fiche({ f, amoi, ouvert }) {
  const c = conflit(f);
  const mois = f.mois.length === 12 ? "toute l'année" : f.mois.map((m) => MOIS_COURTS[m - 1]).join(' ');
  return (
    <li>
      <Depliable ouvert={ouvert} tete={<span><strong>{f.titre}</strong><span className="discret">{amoi && <b className="amoi">Chez toi</b>}{f.geste}{mois && ` · ${mois}`}</span></span>}>
        <>
          {f.reconnaitre && <dl className="soins"><dt>Reconnaître</dt><dd>{f.reconnaitre}</dd><dt>Prévenir</dt><dd>{f.prevenir}</dd><dt>Traiter</dt><dd>{f.traiter}</dd></dl>}
          {c.map((x) => <p key={x.regle.id} className="condition alerte">Ton calendrier déconseille de tailler en {x.mois.map((m) => MOIS[m - 1]).join(', ')} : {x.especes.map((e) => nomCourt(e).toLowerCase()).join(', ')}. Voir « {x.regle.titre} ».</p>)}
          <Contenu c={f} taille={f.geste === 'Taille'} />
        </>
      </Depliable>
    </li>
  );
}

export default function Conseils() {
  const { biblio, erreur, contexte, trouver } = useFiches();
  const { arbres, plantes } = useJardin();
  const [params, setParams] = useSearchParams();
  const [max, setMax] = useState(PAGE);
  const v = (k) => params.get(k) ?? '';
  const changer = (k, x) => {
    const p = new URLSearchParams(params);
    if (x) p.set(k, x);
    else p.delete(k);
    setParams(p, { replace: true });
  };
  const cle = params.toString();
  useEffect(() => setMax(PAGE), [cle]);

  const { gestes, siennes, autres } = useMemo(() => {
    if (!biblio) return { gestes: [], siennes: [], autres: [] };
    const noms = new Map([...arbres.map((a) => a.espece), ...plantes].map((n) => [cleDe(n), nomCourt(n)]));
    const reste = new Map();
    for (const f of biblio.fiches) for (const p of f.plantes) if (!noms.has(cleDe(p)) && !reste.has(cleDe(p))) reste.set(cleDe(p), p);
    return { gestes: [...new Set(biblio.fiches.map((f) => f.geste))].sort((a, b) => a.localeCompare(b, 'fr')), siennes: [...noms].sort(alpha), autres: [...reste].sort(alpha) };
  }, [biblio, arbres, plantes]);

  const doc = params.has('doc') ? Number(v('doc')) : undefined;
  const liste = trouver({ q: v('q'), geste: v('geste'), plante: v('plante'), mois: Number(v('mois')), doc, id: v('id') });
  const option = ([k, n]) => <option key={k} value={k}>{n}</option>;
  return (
    <main className="page">
      <div className="titre"><h1>Conseils</h1><Link to="/conseils/documents" className="bouton">Documents</Link></div>
      <form className="formulaire" role="search" onSubmit={(e) => { e.preventDefault(); document.activeElement?.blur(); }}>
        <label htmlFor="c-q">Chercher
          <input id="c-q" type="search" enterKeyHint="search" value={v('q')} onChange={(e) => changer('q', e.target.value)} placeholder="bouture figuier" autoComplete="off" />
        </label>
        <div className="trois">
          <label htmlFor="c-geste">Geste<select id="c-geste" value={v('geste')} onChange={(e) => changer('geste', e.target.value)}><option value="">Tous</option>{gestes.map((g) => <option key={g}>{g}</option>)}</select></label>
          <label htmlFor="c-plante">Plante<select id="c-plante" value={v('plante')} onChange={(e) => changer('plante', e.target.value)}><option value="">Toutes</option><optgroup label="Chez toi">{siennes.map(option)}</optgroup><optgroup label="Autres">{autres.map(option)}</optgroup></select></label>
          <label htmlFor="c-mois">Mois<select id="c-mois" value={v('mois')} onChange={(e) => changer('mois', e.target.value)}><option value="">Tous</option>{MOIS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></label>
        </div>
      </form>
      {doc != null && biblio?.documents[doc] && <p>Tirés de <cite>{biblio.documents[doc].titre}</cite></p>}
      {erreur && <p role="alert">Conseils illisibles. Vérifie la connexion, puis rouvre l'app.</p>}
      {!biblio && !erreur && <p aria-busy="true">Ouverture des conseils…</p>}
      {biblio && (
        <section>
          <div className="titre">
            <p role="status">{liste.length ? `${liste.length} conseil${liste.length > 1 ? 's' : ''}` : 'Aucun conseil ne correspond. Essaie un seul mot, ou retire un filtre.'}</p>
            {cle && <button className="lien" onClick={() => setParams({}, { replace: true })}>Tout effacer</button>}
          </div>
          {liste.length > 0 && <ul className="liste">{liste.slice(0, max).map((f) => <Fiche key={f.id} f={f} ouvert={!!v('id')} amoi={estAMoi(f, contexte.miennes)} />)}</ul>}
          {liste.length > max && <button onClick={() => setMax(max + PAGE)}>Afficher plus</button>}
        </section>
      )}
    </main>
  );
}
