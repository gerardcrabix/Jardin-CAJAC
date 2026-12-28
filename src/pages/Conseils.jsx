import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useFiches } from '../composants/fiches.js';
import Fiche from '../composants/Fiche.jsx';
import { Icone } from '../composants/Icone.jsx';
import { GENERAL, THEMES, cleDe, estAMoi, sansAccent, themeDe } from '../moteur/fiches.js';
import { nomCourt } from '../moteur/moteur.js';
import { useJardin } from '../Jardin.jsx';
import { MOIS, MOIS_COURTS } from '../moteur/dates.js';

const PAGE = 40;
const ordre = (a, b) => sansAccent(a).localeCompare(sansAccent(b));
const alpha = (a, b) => ordre(a[1], b[1]);
const pluriel = (n) => `${n} conseil${n > 1 ? 's' : ''}`;
const enMois = (m) => `En ${MOIS[m - 1]}`;
// Derniers filtres, repris au retour d'un autre onglet.
let derniers = '';

const Puces = ({ titre, children }) => <section className="puces-groupe"><h2>{titre}</h2><div className="puces">{children}</div></section>;
const Puce = ({ actif, n, onClick, children }) => <button className="puce" aria-pressed={!!actif} onClick={onClick}>{children}{n != null && <span className="nb">{n}</span>}</button>;

export default function Conseils() {
  const { biblio, erreur, contexte, trouver } = useFiches();
  const { arbres, plantes } = useJardin();
  const [params, setParams] = useSearchParams();
  const [max, setMax] = useState(PAGE);
  const [toutes, setToutes] = useState(false);
  const v = (k) => params.get(k) ?? '';
  // L'adresse suit avec un léger retard : le texte tapé et le dernier choix sont
  // gardés ici, pour ne perdre ni lettre ni filtre quand on va vite.
  const [texte, setTexte] = useState(v('q'));
  const voulu = useRef(params);
  const enRoute = useRef(new Set());
  const poser = (p) => {
    voulu.current = p;
    enRoute.current.add(p.toString());
    setTexte(p.get('q') ?? '');
    setParams(p, { replace: true });
  };
  const effacer = () => poser(new URLSearchParams());
  const changer = (x) => {
    const p = new URLSearchParams(voulu.current);
    p.delete('id');
    for (const [k, val] of Object.entries(x)) {
      if (val) p.set(k, val);
      else p.delete(k);
    }
    poser(p);
  };
  const cle = params.toString();
  useEffect(() => {
    if (!cle && derniers) poser(new URLSearchParams(derniers));
    // Au premier affichage seulement : ensuite, une adresse vide veut dire « tout effacer ».
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    setMax(PAGE);
    // Lien suivi ou onglet touché : la page reprend ce que dit l'adresse.
    if (voulu.current.toString() === cle) enRoute.current.clear();
    else if (!enRoute.current.has(cle)) {
      voulu.current = new URLSearchParams(cle);
      setTexte(voulu.current.get('q') ?? '');
    }
    derniers = /(^|&)(doc|id)=/.test(cle) ? '' : cle;
  }, [cle]);

  const { gestes, noms, siennes, autres } = useMemo(() => {
    const noms = new Map([...arbres.map((a) => a.espece), ...plantes].map((n) => [cleDe(n), nomCourt(n)]));
    // Neuf agrumes, une seule famille de conseils.
    if (noms.has('agrume')) noms.set('agrume', 'Agrumes');
    const reste = new Map();
    for (const f of biblio?.fiches ?? []) for (const p of f.plantes) if (!noms.has(cleDe(p)) && !reste.has(cleDe(p))) reste.set(cleDe(p), p);
    return { gestes: [...new Set((biblio?.fiches ?? []).map((f) => f.geste))].sort(ordre), noms, siennes: [...noms].sort(alpha), autres: [...reste].sort(alpha) };
  }, [biblio, arbres, plantes]);

  const q = v('q').trim();
  const geste = v('geste');
  const mois = Number(v('mois'));
  const doc = params.has('doc') ? Number(v('doc')) : undefined;
  const id = v('id');
  // Un document ou une fiche précise se montre en entier, même hors du jardin.
  const plante = v('plante') || (doc != null || id ? 'toutes' : 'miennes');
  const precise = plante !== 'miennes' && plante !== 'toutes';
  const filtre = { q, geste, mois, doc, id, plante: plante === 'toutes' ? '' : plante };
  const liste = trouver(filtre);
  const theme = geste && themeDe(THEMES.some((t) => t.nom === geste) ? THEMES.find((t) => t.nom === geste).gestes[0] : geste);
  const accueil = !geste && !q && !mois && doc == null && !id;
  const m = contexte.moisActuel;

  const sansGeste = accueil ? liste : [];
  const compte = (t) => sansGeste.filter((f) => themeDe(f.geste) === t.nom);
  const ouTout = !liste.length && plante !== 'toutes' ? trouver({ ...filtre, plante: '' }).length : 0;

  // Choix suivants proposés sous le thème : la technique, puis la plante.
  const techniques = geste === 'Multiplier' ? THEMES[6].gestes.map((g) => [g, liste.filter((f) => f.geste === g).length]).filter((x) => x[1]) : [];
  const parPlante = useMemo(() => {
    if (!biblio || !geste || precise) return [];
    const L = trouver({ q, geste, mois, plante: 'miennes' });
    const n = [...noms].map(([k, nom]) => [k, nom, L.filter((f) => f.cles.includes(k)).length]);
    return [...n.filter((x) => x[2]).sort((a, b) => b[2] - a[2] || alpha(a, b)), [GENERAL, 'Conseils généraux', trouver({ q, geste, mois, plante: GENERAL }).length]].filter((x) => x[2]);
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [biblio, noms, cle]);
  const visibles = toutes ? parPlante : parPlante.slice(0, 9);

  // Un titre par thème, ou par saison une fois le thème choisi.
  const groupes = useMemo(() => {
    const G = new Map();
    if (geste && !mois) G.set(enMois(m), []).set('Les autres mois', []);
    else if (!q && !geste) for (const t of THEMES) G.set(t.nom, []);
    for (const f of liste) {
      const g = geste ? (mois ? enMois(mois) : f.mois.includes(m) ? enMois(m) : 'Les autres mois') : themeDe(f.geste);
      if (!G.has(g)) G.set(g, []);
      G.get(g).push(f);
    }
    if (!q) for (const L of G.values()) L.sort((a, b) => (geste ? 0 : b.mois.includes(m) - a.mois.includes(m)) || ordre(a.titre, b.titre));
    return [...G].filter(([, L]) => L.length);
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [biblio, contexte, cle]);
  let reste = max;

  const sujet = (f) => (precise ? f.geste : [...new Set(f.cles.map((k) => noms.get(k)).filter(Boolean))].slice(0, 3).join(', ') || f.plantes.slice(0, 3).join(', '));
  const option = ([k, n]) => <option key={k} value={k}>{n}</option>;
  const choisi = (x) => (x ? 'choisi' : undefined);
  return (
    <main className="page conseils">
      <div className="titre"><h1>Conseils</h1><Link to="/conseils/documents" className="bouton">Documents</Link></div>
      <form className="formulaire" role="search" onSubmit={(e) => { e.preventDefault(); document.activeElement?.blur(); }}>
        <label htmlFor="c-q"><span className="masque">Chercher</span>
          <input id="c-q" type="search" enterKeyHint="search" value={texte} onChange={(e) => changer({ q: e.target.value })} placeholder="Chercher : cochenilles, bouture…" autoComplete="off" />
        </label>
        <div className="trois">
          <label htmlFor="c-geste">Thème<select id="c-geste" className={choisi(geste)} value={geste} onChange={(e) => changer({ geste: e.target.value })}><option value="">Tous</option><optgroup label="Thèmes">{THEMES.map((t) => <option key={t.nom} value={t.nom}>{t.court}</option>)}</optgroup><optgroup label="Gestes précis">{gestes.map((g) => <option key={g}>{g}</option>)}</optgroup></select></label>
          <label htmlFor="c-plante">Plante<select id="c-plante" className={choisi(precise)} value={plante} onChange={(e) => changer({ plante: e.target.value })}><option value="miennes">Miennes</option><option value="toutes">Toutes</option><option value={GENERAL}>Conseils généraux</option><optgroup label="Chez toi">{siennes.map(option)}</optgroup><optgroup label="Autres">{autres.map(option)}</optgroup></select></label>
          <label htmlFor="c-mois">Mois<select id="c-mois" className={choisi(mois)} value={v('mois')} onChange={(e) => changer({ mois: e.target.value })}><option value="">Tous</option>{MOIS.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}</select></label>
        </div>
      </form>
      {doc != null && biblio?.documents[doc] && <p>Tirés de <cite>{biblio.documents[doc].titre}</cite></p>}
      {erreur && <p role="alert">Conseils illisibles. Vérifie la connexion, puis rouvre l'app.</p>}
      {!biblio && !erreur && <p aria-busy="true">Ouverture des conseils…</p>}

      {biblio && accueil && (
        <section>
          <div className="titre">
            <p className="discret" role="status">{pluriel(liste.length)}{plante === 'miennes' ? ' pour ton jardin' : ''}</p>
            {plante !== 'miennes' && <button className="lien" onClick={effacer}>Tout effacer</button>}
          </div>
          <div className="tuiles">
            {THEMES.map((t) => [t, compte(t)]).filter(([, L]) => L.length).map(([t, L]) => {
              const n = L.filter((f) => f.mois.includes(m)).length;
              return (
                <button key={t.nom} className="tuile" onClick={() => changer({ geste: t.nom })}>
                  <span className="pastille"><Icone nom={t.icone} /></span>
                  <strong>{t.nom}</strong>
                  <span className="discret">{pluriel(L.length)}</span>
                  {n > 0 && <span className="condition">{n} en {MOIS_COURTS[m - 1]}</span>}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {biblio && geste && doc == null && !id && (
        <nav className="puces rangee" aria-label="Thèmes">
          {THEMES.map((t) => <button key={t.nom} className="puce" aria-pressed={t.nom === theme} onClick={() => changer({ geste: t.nom })}><Icone nom={t.icone} taille={20} />{t.court}</button>)}
        </nav>
      )}
      {techniques.length > 1 && <Puces titre="Quelle technique ?">{techniques.map(([g, n]) => <Puce key={g} n={n} onClick={() => changer({ geste: g })}>{g}</Puce>)}</Puces>}
      {parPlante.length > 1 && doc == null && !id && (
        <Puces titre="Quelle plante ?">
          {visibles.map(([k, nom, n]) => <Puce key={k} n={n} onClick={() => changer({ plante: k })}>{nom}</Puce>)}
          {parPlante.length > visibles.length && <Puce onClick={() => setToutes(true)}>Autres…</Puce>}
        </Puces>
      )}

      {biblio && !accueil && (
        <section>
          <div className="titre">
            <p role="status">{liste.length ? pluriel(liste.length) : ouTout ? 'Rien pour tes plantes avec ces choix.' : 'Aucun conseil ne correspond. Essaie un seul mot, ou retire un filtre.'}</p>
            <button className="lien" onClick={effacer}>Tout effacer</button>
          </div>
          {ouTout > 0 && <button onClick={() => changer({ plante: 'toutes' })}>Voir {ouTout > 1 ? `les ${ouTout} conseils` : 'le conseil'} pour d'autres plantes</button>}
          {groupes.map(([titre, L]) => {
            const vus = L.slice(0, Math.max(0, reste));
            reste -= L.length;
            return vus.length > 0 && (
              <div key={titre} className="groupe">
                {!id && <h2>{titre} <span className="nb">{L.length}</span></h2>}
                <ul className="liste">{vus.map((f) => <Fiche key={f.id} f={f} ouvert={!!id} sujet={sujet(f)} amoi={plante === 'toutes' && estAMoi(f, contexte.miennes)} />)}</ul>
              </div>
            );
          })}
          {liste.length > max && <button onClick={() => setMax(max + PAGE)}>Afficher plus</button>}
        </section>
      )}
    </main>
  );
}
