/* global __VERSION_BUILD__ */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bande } from '../composants/Bande.jsx';
import Retrait from '../composants/Retrait.jsx';
import Synchro from '../composants/Synchro.jsx';
import { useJardin } from '../Jardin.jsx';
import { Picto } from '../composants/Picto.jsx';
import { PLANTES_AJOUTEES, PLANTES_INITIALES } from '../donnees/inventaire.js';
import { dateLongue, ecartJours, iso } from '../moteur/dates.js';
import * as base from '../donnees/base.js';

const POSITIONS = ['mur sud', 'mur nord', 'mur centre', 'isolé', 'potager'];

const T = {
  sauvegarde: { id: 'sauvegarde', nom: 'Sauvegarde', icone: 'sauvegarde' },
  plantes: { id: 'taille', nom: 'Mes autres plantes', icone: 'plantation' },
  climat: { id: 'abri', nom: 'Microclimat', icone: 'thermometre' },
  infos: { id: 'mensuel', nom: 'Météo et conseils', icone: 'livre' },
};

export default function Reglages() {
  const { plantes, offsets, agir, meteo, lieu, auj, sauvegardeLe, journal, nuageEtat } = useJardin();
  const [o, setO] = useState(() => Object.fromEntries(POSITIONS.map((p) => [p, String(offsets[p] ?? 0).replace('.', ',')])));
  const [parti, setParti] = useState(null);
  const retirerPlante = async (fin) => {
    const sans = plantes.filter((x) => x !== parti);
    const ok = await agir(async () => {
      if (fin) await base.ecrire('journal', { id: base.nouvelId(), type: 'retrait', date: fin.date, texte: `${parti} : ${fin.raison === 'autre' ? 'retiré' : fin.raison}.${fin.texte && ` ${fin.texte}`}`, arbreId: null });
      await base.regler('plantes', sans);
    }, `${parti} : retiré`);
    if (ok) setParti(null);
  };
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
      if (!confirm(`Remplacer les données de cet appareil${nuageEtat.connecte ? ' et de la base en ligne' : ''} par cette sauvegarde (${d.arbres.length} arbres, ${d.journal.length} notes) ?`)) return;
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
    <main className="page bandeaux">
      <h1>Réglages</h1>
      <div className="bandes">
      <Synchro />
      <Bande theme={T.sauvegarde} ouverte resume={sauvegardeLe ? `le ${dateLongue(sauvegardeLe)}` : 'jamais faite'}>
        <p>Un fichier avec tes arbres, tes notes et tes photos, à garder en lieu sûr.</p>
        <p className={!sauvegardeLe || ecartJours(sauvegardeLe, auj) > 60 ? 'condition' : 'discret'}>{sauvegardeLe ? `Dernière sauvegarde : ${dateLongue(sauvegardeLe)}.` : journal.length ? 'Jamais sauvegardé.' : 'Aucune sauvegarde pour le moment.'}</p>
        <div className="actions">
          <button className="plein" onClick={sauvegarder}>Sauvegarder</button>
          <label className="bouton" htmlFor="restaurer">Restaurer<input id="restaurer" className="masque" type="file" accept="application/json,.json" onChange={restaurer} /></label>
        </div>
        <p role="status">{msg}</p>
      </Bande>
      <Bande theme={T.plantes} n={plantes.length} resume="fleurs, légumes, petits fruits">
        <p>Décoche ce que tu n'as plus : tu notes la date et la raison, et les conseils correspondants disparaissent. Pour un arbre, ouvre sa fiche.</p>
        <div className="coches">
          {[...PLANTES_INITIALES, ...PLANTES_AJOUTEES].map((p) => (
            <label key={p} className="coche"><input type="checkbox" checked={plantes.includes(p)} onChange={(e) => (e.target.checked ? agir(() => base.regler('plantes', [...plantes, p])) : setParti(p))} /><Picto nom={p} taille={20} /><span>{p}</span></label>
          ))}
        </div>
        {parti && <Retrait key={parti} nom={parti} valider={retirerPlante}><button type="button" onClick={() => retirerPlante(null)}>Je ne l'ai jamais eu</button><button type="button" onClick={() => setParti(null)}>Annuler</button></Retrait>}
      </Bande>
      <Bande theme={T.climat} resume={POSITIONS.filter((p) => offsets[p]).map((p) => `${p} ${String(offsets[p]).replace('.', ',')} °C`).join(', ') || 'aucun écart relevé'}>
        <p>Écart mesuré entre la minimale de chaque endroit et la prévision, en degrés. Laisse 0 tant que tu n'as pas de relevé.</p>
        <form className="formulaire" onSubmit={enregistrerOffsets}>
          <div className="deux">{POSITIONS.map((p, i) => <label key={p} htmlFor={`o-${i}`}>{p}<input id={`o-${i}`} value={o[p]} pattern="[+−\-]?\d{1,2}([.,]\d)?" title="Un nombre, par exemple -1,5" onChange={(e) => setO({ ...o, [p]: e.target.value })} /></label>)}</div>
          <button className="plein">Enregistrer</button>
        </form>
      </Bande>
      <Bande theme={T.infos} resume="d'où viennent les données">
        <p><strong>Météo.</strong> {lieu.nom}, prévision <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>{meteo ? `, reçue le ${dateLongue(iso(new Date(meteo.releveLe)))} à ${new Date(meteo.releveLe).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : ''}. Mise à jour automatique toutes les 3 heures quand l'app est ouverte, ou avec le bouton Actualiser de la page Aujourd'hui.</p>
        <p><strong>Conseils.</strong> De tes documents, relus par Claude en décembre 2026. Chaque conseil cite ses passages. Les seuils météo sont pour la plupart des choix de l'app.</p>
        <Link to="/conseils/documents" className="bouton">Voir les documents</Link>
      </Bande>
      </div>
      <p className="discret">Version du {new Date(__VERSION_BUILD__).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}</p>
    </main>
  );
}
