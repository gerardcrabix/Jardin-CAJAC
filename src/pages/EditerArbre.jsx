import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useJardin } from '../Jardin.jsx';
import { REGLES } from '../donnees/regles.js';
import { NUM_ORNEMENT } from '../donnees/inventaire.js';
import { estHaie, famille, normaliserEspece } from '../moteur/moteur.js';
import * as base from '../donnees/base.js';

const POSITIONS = ['mur sud', 'mur nord', 'mur centre', 'centre', 'isolé', 'potager', 'en pot'];
const GROUPES = { noyau: 'Fruits à noyau', pepins: 'Fruits à pépins', autre: 'Autres fruitiers' };
const uniq = (a) => [...new Set(a.filter(Boolean))].sort((x, y) => x.localeCompare(y, 'fr'));

export default function EditerArbre() {
  const { id } = useParams();
  const { tousArbres: arbres, journal, agir } = useJardin();
  const nav = useNavigate();
  const initial = arbres.find((a) => String(a.id) === id);
  const [f, setF] = useState(() => initial ?? { espece: '', variete: '', zone: '', position: 'mur sud', forme: 'libre', plantation: '' });
  const connues = uniq([...REGLES.flatMap((r) => r.especes ?? []), ...arbres.map((a) => a.espece)]);
  const zones = uniq(arbres.map((a) => a.zone));
  if (id && !initial) return <main className="page"><p>Cet arbre n'existe plus.</p><Link to="/arbres">Retour aux arbres</Link></main>;
  const champ = (k) => ({ id: `f-${k}`, value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  async function valider(e) {
    e.preventDefault();
    const espece = normaliserEspece(f.espece, connues);
    // Le numéro d'un arbre supprimé n'est pas réutilisé tant que le journal le cite.
    const nid = initial?.id ?? Math.max(0, ...[...arbres.map((a) => a.id), ...journal.map((j) => j.arbreId ?? 0)].filter((n) => n < NUM_ORNEMENT)) + 1;
    const fam = famille(espece);
    const a = { ...f, id: nid, espece, groupe: initial?.espece === espece ? initial.groupe : estHaie({ espece }) ? 'Buis et haies' : GROUPES[fam], variete: f.variete.trim(), zone: normaliserEspece(f.zone, zones), plantation: String(f.plantation).trim() };
    if (await agir(() => base.ecrire('arbres', a), 'Enregistré')) nav(`/arbres/${nid}`, { replace: true });
  }
  async function supprimer() {
    if (!confirm(`Effacer ${f.espece} ${f.variete} pour de bon ? À garder pour une erreur de saisie. Pour un arbre mort, utilise plutôt « Retirer du jardin » sur sa fiche.`)) return;
    if (await agir(() => base.effacer('arbres', initial.id), 'Arbre supprimé', () => agir(() => base.ecrire('arbres', initial)))) nav('/arbres', { replace: true });
  }
  return (
    <main className="page">
      <h1>{initial ? 'Modifier' : 'Nouvel arbre'}</h1>
      <form className="formulaire" onSubmit={valider}>
        <label htmlFor="f-espece">Espèce<input {...champ('espece')} list="especes" required autoComplete="off" /></label>
        <datalist id="especes">{connues.map((e) => <option key={e} value={e} />)}</datalist>
        <label htmlFor="f-variete">{estHaie(f) ? 'Essence ou variété (laurier, thuya, charmille…)' : 'Variété'}<input {...champ('variete')} /></label>
        <label htmlFor="f-zone">Zone<input {...champ('zone')} list="zones" required autoComplete="off" /></label>
        <datalist id="zones">{zones.map((z) => <option key={z} value={z} />)}</datalist>
        <label htmlFor="f-position">Position<select {...champ('position')}>{uniq([...POSITIONS, f.position]).map((p) => <option key={p}>{p}</option>)}</select></label>
        <label htmlFor="f-forme">Forme<select {...champ('forme')}>{['libre', 'palissé', 'à préciser'].map((p) => <option key={p}>{p}</option>)}</select></label>
        <label htmlFor="f-plantation">Année de plantation<input {...champ('plantation')} placeholder="2026 ou >20 ans" pattern="\s*(\d{4}|>\s?\d+ ans)\s*" title="Une année (2026) ou un âge (>20 ans)" /></label>
        <label className="coche"><input type="checkbox" checked={!!f.aPlanter} onChange={(e) => setF({ ...f, aPlanter: e.target.checked })} /><span>Pas encore planté</span></label>
        <div className="actions">
          <button className="plein">Enregistrer</button>
          <Link className="bouton" to={initial ? `/arbres/${initial.id}` : '/arbres'}>Annuler</Link>
          {initial && <button type="button" className="danger" onClick={supprimer}>Supprimer (erreur de saisie)</button>}
        </div>
      </form>
    </main>
  );
}
