import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useFiches } from '../composants/fiches.js';
import ChoixPlante from '../composants/ChoixPlante.jsx';
import { TexteFiche } from '../composants/Fiche.jsx';
import { Icone } from '../composants/Icone.jsx';
import { Bande, Frise, Ligne } from '../composants/Bande.jsx';
import { Picto, aUnDessin } from '../composants/Picto.jsx';
import { THEMES, cleDe, estAMoi, plantesDesFiches, sansAccent, themeDe } from '../moteur/fiches.js';
import { nomCourt } from '../moteur/moteur.js';
import { useJardin } from '../Jardin.jsx';
import { MOIS } from '../moteur/dates.js';

const EXTRAIT = 4;
const ordre = (a, b) => sansAccent(a).localeCompare(sansAccent(b));
// Derniers filtres, repris au retour d'un autre onglet.
let derniers = '';

export default function Conseils() {
  const { biblio, erreur, contexte, trouver } = useFiches();
  const { arbres, plantes } = useJardin();
  const [params, setParams] = useSearchParams();
  const [choix, setChoix] = useState(false);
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
    // Lien suivi ou onglet touché : la page reprend ce que dit l'adresse.
    if (voulu.current.toString() === cle) enRoute.current.clear();
    else if (!enRoute.current.has(cle)) {
      voulu.current = new URLSearchParams(cle);
      setTexte(voulu.current.get('q') ?? '');
    }
    derniers = /(^|&)(doc|id)=/.test(cle) ? '' : cle;
  }, [cle]);

  const { gestes, noms, plantesFiches } = useMemo(() => {
    const noms = new Map([...arbres.map((a) => a.espece), ...plantes].map((n) => [cleDe(n), nomCourt(n)]));
    // Neuf agrumes, une seule famille de conseils.
    if (noms.has('agrume')) noms.set('agrume', 'Agrumes');
    const fiches = biblio?.fiches ?? [];
    return { gestes: [...new Set(fiches.map((f) => f.geste))].sort(ordre), noms, plantesFiches: plantesDesFiches(fiches, noms) };
  }, [biblio, arbres, plantes]);

  const q = v('q').trim();
  const geste = v('geste');
  const plante = v('plante');
  const mois = Number(v('mois'));
  const doc = params.has('doc') ? Number(v('doc')) : undefined;
  const id = v('id');
  const filtre = { q, geste, plante, mois, doc, id };
  const ici = contexte.moisActuel;
  // La recherche garde son ordre de pertinence ; sinon, le mois en cours puis A à Z.
  const bandes = useMemo(() => {
    const G = new Map(q ? [] : THEMES.map((t) => [t, []]));
    for (const f of trouver(filtre)) {
      const t = themeDe(f.geste);
      if (!G.has(t)) G.set(t, []);
      G.get(t).push(f);
    }
    if (!q) for (const L of G.values()) L.sort((a, b) => b.mois.includes(ici) - a.mois.includes(ici) || ordre(a.titre, b.titre));
    return [...G].filter(([, L]) => L.length);
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [biblio, contexte, cle]);
  const total = bandes.reduce((n, [, L]) => n + L.length, 0);
  const ailleurs = biblio && !total && plante ? trouver({ ...filtre, plante: '' }).length : 0;

  const uneSeule = plante && plante !== 'miennes';
  const nomPlante = !plante ? 'Toutes' : plante === 'miennes' ? 'Miennes' : Object.values(plantesFiches).flat().find((p) => p.cle === plante)?.nom ?? plante;
  const sousTitre = (f) => (uneSeule ? '' : [...new Set(f.cles.map((k) => noms.get(k)).filter(Boolean).concat(f.plantes.filter((p) => !noms.has(cleDe(p)))))].slice(0, 3).map((n, i) => <span key={n}>{i > 0 && ', '}{aUnDessin(n) && <Picto nom={n} taille={18} />}{n}</span>));
  const amoi = (f) => !plante && estAMoi(f, contexte.miennes);
  return (
    <main className="page conseils">
      <h1 className="masque">Conseils</h1>
      <form role="search" className="recherche" onSubmit={(e) => { e.preventDefault(); document.activeElement?.blur(); }}>
        <Icone nom="loupe" taille={22} />
        <input id="c-q" type="search" enterKeyHint="search" aria-label="Chercher un conseil" value={texte} onChange={(e) => changer({ q: e.target.value })} placeholder="Cherche un conseil" autoComplete="off" />
        <Link to="/conseils/documents">Documents</Link>
      </form>
      <div className="selecteurs">
        <label className={`selecteur ${geste && 'choisi'}`}><span>Geste</span><select id="c-geste" value={geste} onChange={(e) => changer({ geste: e.target.value })}><option value="">Tous</option>{gestes.map((g) => <option key={g}>{g}</option>)}</select></label>
        <div className={`selecteur ${plante && 'choisi'}`}><span aria-hidden="true">Plante</span><button id="c-plante" aria-label={`Plante : ${nomPlante}`} aria-haspopup="dialog" disabled={!biblio} onClick={() => setChoix(true)}>{uneSeule && aUnDessin(nomPlante) && <Picto nom={nomPlante} />}{nomPlante}</button></div>
        <label className={`selecteur ${v('mois') && 'choisi'}`}><span>Mois</span><select id="c-mois" value={v('mois')} onChange={(e) => changer({ mois: e.target.value })}><option value="">Tous</option>{MOIS.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}</select></label>
      </div>
      {choix && <ChoixPlante plantes={plantesFiches} valeur={plante} fermer={() => setChoix(false)} choisir={(k) => { setChoix(false); changer({ plante: k }); window.scrollTo(0, 0); }} />}
      {doc != null && biblio?.documents[doc] && <p>Tirés de <cite>{biblio.documents[doc].titre}</cite></p>}
      {erreur && <p role="alert">Conseils illisibles. Vérifie la connexion, puis rouvre l'app.</p>}
      {!biblio && !erreur && <p aria-busy="true">Ouverture des conseils…</p>}
      {biblio && (
        <>
          <div className="compte">
            <p role="status">{total ? <><b>{total}</b> conseil{total > 1 && 's'}</> : ailleurs ? 'Rien pour cette plante avec ces choix.' : 'Aucun conseil ne correspond. Essaie un seul mot, ou retire un filtre.'}</p>
            {cle && <button className="lien" onClick={effacer}>Tout effacer</button>}
          </div>
          {ailleurs > 0 && <button onClick={() => changer({ plante: '' })}>Chercher dans toutes les plantes ({ailleurs})</button>}
          <div className="bandes" key={cle}>
            {bandes.map(([t, L]) => <Bande key={t.id} theme={t} L={L} ouverte={!!cle} depart={cle && bandes.length > 1 ? EXTRAIT : undefined} rendre={(f) => <Ligne key={f.id} titre={f.titre} marque={amoi(f) && 'Chez toi'} sous={sousTitre(f)} frise={<Frise mois={f.mois} ici={ici} />} ouvert={!!id}><TexteFiche f={f} /></Ligne>} />)}
          </div>
        </>
      )}
    </main>
  );
}
