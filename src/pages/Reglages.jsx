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
import * as nuage from '../donnees/nuage.js';
import { charger } from '../composants/fiches.js';
import { CONSEILS } from '../composants/Savoir.jsx';
import { remettre } from '../moteur/classeur.js';
import { versLot } from '../moteur/fiches.js';
import { JARDINIER } from '../moteur/passages.js';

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
  const [fichier, setExport] = useState(null);

  // Tout dans un fichier. Connecté, on relit d'abord la base en ligne, et on
  // vérifie au passage que tout le jardin s'y trouve.
  async function preparer() {
    setExport({ occupe: true });
    setMsg('');
    try {
      let enLigne;
      let controle = 'Pas connecté à Supabase : le fichier contient ce que cet appareil a en mémoire.';
      if (nuageEtat.connecte)
        try {
          await nuage.synchroniser();
          enLigne = await nuage.toutRelire();
          const cles = await base.clesDuJardin();
          const absents = cles.filter((c) => !enLigne.cles.has(c)).length;
          controle = absents ? `Attention : ${absents} éléments de ton jardin sur ${cles.length} ne sont pas dans Supabase. Touche Synchroniser.` : `Vérifié : les ${cles.length} éléments de ton jardin sont tous dans Supabase.`;
        } catch (e) {
          enLigne = undefined;
          controle = `Supabase n'a pas pu être relu (${e.message}) : le fichier contient ce que cet appareil a en mémoire.`;
        }
      const lot = versLot(await charger((await base.toutLire()).fichesLe), enLigne);
      const texte = await base.exporter({ ...lot, conseils: CONSEILS });
      const d = JSON.parse(texte);
      const passages = d.journal.filter((j) => j.type === JARDINIER).length;
      const n = (x, mot) => `${x} ${mot}${x > 1 ? 's' : ''}`;
      const blob = new Blob([texte], { type: 'application/json' });
      setExport({
        blob,
        controle,
        contenu: [n(d.arbres.length, 'arbre') + ' et pots', n(d.plantes.length, 'autre plante').replace('autre ', d.plantes.length > 1 ? 'autres ' : 'autre '), n(passages, 'jour') + ' du jardinier', n(d.journal.length - passages, 'note'), n(d.journal.filter((j) => j.photo).length, 'photo'), n(d.faits.length, 'geste') + ' cochés', n(d.taches.length, 'tâche') + ' à toi', n(d.fiches.length, 'fiche'), n(d.documents.length, 'document'), n(d.planches.filter((p) => p.image).length, 'image') + ' de livres'].join(', '),
        taille: `${(blob.size / 1e6).toFixed(1).replace('.', ',')} Mo`,
      });
    } catch (e) {
      setExport(null);
      setMsg(`Échec : ${e.message}.`);
    }
  }
  async function enregistrer() {
    if (await remettre(fichier.blob, `cajac-jardin-${auj}.json`)) await agir(() => base.regler('sauvegardeLe', auj));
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
        <p>Un seul fichier JSON avec tout : arbres, plantes, jardinier, notes, photos, gestes cochés, fiches, documents et images des livres. Garde-le hors de l'app, dans Fichiers ou iCloud.</p>
        <p className={!sauvegardeLe || ecartJours(sauvegardeLe, auj) > 60 ? 'condition' : 'discret'}>{sauvegardeLe ? `Dernière sauvegarde : ${dateLongue(sauvegardeLe)}.` : journal.length ? 'Jamais sauvegardé.' : 'Aucune sauvegarde pour le moment.'}</p>
        <div className="actions">
          {fichier?.blob ? <button className="plein" onClick={enregistrer}>Enregistrer le fichier ({fichier.taille})</button> : <button className="plein" disabled={fichier?.occupe} onClick={preparer}>{fichier?.occupe ? 'Préparation…' : 'Tout exporter (JSON)'}</button>}
          <label className="bouton" htmlFor="restaurer">Restaurer<input id="restaurer" className="masque" type="file" accept="application/json,.json" onChange={restaurer} /></label>
        </div>
        <div role="status">{msg && <p>{msg}</p>}{fichier?.blob && <><p><strong>Dans le fichier :</strong> {fichier.contenu}.</p><p>{fichier.controle}</p></>}</div>
        <p className="discret">Restaurer remet ton jardin. Pour les fiches et les images, choisis le même fichier avec « Importer des fiches », plus haut.</p>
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
