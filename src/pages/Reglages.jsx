/* global __VERSION_BUILD__ */
import { useState } from 'react';
import { useJardin } from '../Jardin.jsx';
import { PLANTES_INITIALES } from '../donnees/inventaire.js';
import { dateLongue, ecartJours, iso } from '../moteur/dates.js';
import { DOCUMENTS } from '../composants/Savoir.jsx';
import * as base from '../donnees/base.js';

const POSITIONS = ['mur sud', 'mur nord', 'mur centre', 'isolé', 'potager'];

export default function Reglages() {
  const { plantes, offsets, agir, meteo, meteoEtat, actualiserMeteo, lieu, auj, sauvegardeLe, journal } = useJardin();
  const [o, setO] = useState(() => Object.fromEntries(POSITIONS.map((p) => [p, String(offsets[p] ?? 0).replace('.', ',')])));
  const [msg, setMsg] = useState('');

  async function sauvegarder() {
    try {
      const url = URL.createObjectURL(new Blob([await base.exporter()], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `cajac-jardin-${auj}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 6e4);
      await agir(() => base.regler('sauvegardeLe', auj));
      setMsg('');
    } catch (e) {
      setMsg(`Échec : ${e.message}.`);
    }
  }
  async function restaurer(e) {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const d = base.lireSauvegarde(await f.text());
      if (!confirm(`Remplacer les données de cet appareil par cette sauvegarde (${d.arbres.length} arbres, ${d.journal.length} notes) ?`)) return;
      if (await agir(() => base.restaurer(d), 'Sauvegarde restaurée')) location.reload();
    } catch (err) {
      setMsg(`Rien n'a été modifié : ${err.message}.`);
    }
  }
  function enregistrerOffsets(e) {
    e.preventDefault();
    agir(() => base.regler('offsets', Object.fromEntries(POSITIONS.map((p) => [p, Number(o[p].replace(',', '.').replace('−', '-')) || 0]))), 'Microclimat enregistré');
  }
  return (
    <main className="page">
      <h1>Réglages</h1>
      <section>
        <h2>Sauvegarde</h2>
        <p>Les données restent sur cet appareil. Elles ne sont ni partagées ni copiées ailleurs : une sauvegarde sert à les garder ou à les passer sur un autre téléphone.</p>
        <p className={!sauvegardeLe || ecartJours(sauvegardeLe, auj) > 60 ? 'condition' : 'discret'}>{sauvegardeLe ? `Dernière sauvegarde : ${dateLongue(sauvegardeLe)}.` : journal.length ? 'Jamais sauvegardé.' : 'Aucune sauvegarde pour le moment.'}</p>
        <div className="actions">
          <button className="plein" onClick={sauvegarder}>Sauvegarder</button>
          <label className="bouton" htmlFor="restaurer">Restaurer<input id="restaurer" className="masque" type="file" accept="application/json,.json" onChange={restaurer} /></label>
        </div>
        <p role="status">{msg}</p>
      </section>
      <section>
        <h2>Mes autres plantes</h2>
        <p>Décoche ce que tu n'as pas : les conseils correspondants disparaissent.</p>
        <div className="coches">
          {PLANTES_INITIALES.map((p) => (
            <label key={p} className="coche"><input type="checkbox" checked={plantes.includes(p)} onChange={(e) => agir(() => base.regler('plantes', e.target.checked ? [...plantes, p] : plantes.filter((x) => x !== p)))} /><span>{p}</span></label>
          ))}
        </div>
      </section>
      <section>
        <h2>Microclimat</h2>
        <p>Écart mesuré entre la minimale de chaque endroit et la prévision, en degrés. Laisse 0 tant que tu n'as pas de relevé.</p>
        <form className="formulaire" onSubmit={enregistrerOffsets}>
          <div className="deux">{POSITIONS.map((p, i) => <label key={p} htmlFor={`o-${i}`}>{p}<input id={`o-${i}`} value={o[p]} pattern="[+−\-]?\d{1,2}([.,]\d)?" title="Un nombre, par exemple -1,5" onChange={(e) => setO({ ...o, [p]: e.target.value })} /></label>)}</div>
          <button className="plein">Enregistrer</button>
        </form>
      </section>
      <section>
        <h2>Météo</h2>
        <p>{lieu.nom}, prévision <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>{meteo ? `, reçue le ${dateLongue(iso(new Date(meteo.releveLe)))} à ${new Date(meteo.releveLe).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : ''}. Mise à jour automatique toutes les 3 heures quand l'app est ouverte.</p>
        <button disabled={meteoEtat.occupe} onClick={() => actualiserMeteo(lieu)}>{meteoEtat.occupe ? 'Mise à jour…' : 'Actualiser'}</button>
        <p role="status">{meteoEtat.erreur}</p>
      </section>
      <section>
        <h2>D'où viennent les conseils</h2>
        <p>De tes documents, relus par Claude en décembre 2026. Chaque conseil cite son passage, ou dit qu'il n'y figure pas. Les seuils météo sont pour la plupart des choix de l'app.</p>
        <ul className="liste simple">{DOCUMENTS.map((d) => <li key={d.titre}><cite>{d.titre}</cite><span className="discret">{d.auteur}. {d.annee_ou_numero}</span></li>)}</ul>
      </section>
      <p className="discret">Version du {new Date(__VERSION_BUILD__).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}</p>
    </main>
  );
}
