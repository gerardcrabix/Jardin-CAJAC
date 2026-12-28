import { useEffect, useState } from 'react';
import { useJardin } from '../Jardin.jsx';
import { Bande } from './Bande.jsx';
import * as nuage from '../donnees/nuage.js';

const THEME = { id: 'synchro', nom: 'Synchronisation', icone: 'nuage' };

export default function Synchro() {
  const { nuageEtat, synchroniser, deconnecter, nuageLe, nbAttente } = useJardin();
  const { connecte, occupe, erreur } = nuageEtat;
  const [email, setEmail] = useState('');
  const [mdp, setMdp] = useState('');
  const [compte, setCompte] = useState('');
  const [msg, setMsg] = useState('');
  const [attente, setAttente] = useState(false);
  useEffect(() => {
    if (connecte) nuage.compte().then(setCompte, () => {});
  }, [connecte]);

  async function faire(fn) {
    setAttente(true);
    setMsg('');
    try {
      await fn();
    } catch (e) {
      setMsg(`Échec : ${e.message}.`);
    }
    setAttente(false);
  }
  const connexion = (e) => {
    e.preventDefault();
    faire(async () => {
      await nuage.connecter(email.trim(), mdp);
      setMdp('');
      await synchroniser();
    });
  };
  const importer = (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (f)
      faire(async () => {
        const n = await nuage.importerLot(await f.text(), setMsg);
        await synchroniser();
        setMsg(`${n} fiches importées.`);
      });
  };

  if (!connecte)
    return (
      <Bande theme={THEME} ouverte resume="pas connecté">
        <p>Connecte-toi pour copier ton jardin en ligne et le retrouver sur tes autres appareils. Avant la première connexion, fais une sauvegarde ci-dessous.</p>
        <form className="formulaire" onSubmit={connexion}>
          <label htmlFor="n-email">E-mail<input id="n-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label htmlFor="n-mdp">Mot de passe<input id="n-mdp" type="password" autoComplete="current-password" required value={mdp} onChange={(e) => setMdp(e.target.value)} /></label>
          <button className="plein" disabled={attente}>{attente ? 'Connexion…' : 'Se connecter'}</button>
        </form>
        <p role="status" className="condition">{msg || (erreur && `Synchronisation impossible : ${erreur}.`)}</p>
      </Bande>
    );
  const etat = occupe
    ? 'Synchronisation en cours…'
    : erreur
      ? `Synchronisation impossible : ${erreur}.`
      : nuageLe && `À jour, le ${new Date(nuageLe).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}.`;
  return (
    <Bande theme={THEME} ouverte resume={erreur ? 'impossible' : nbAttente ? `${nbAttente} en attente` : 'à jour'}>
      <p>Connecté{compte && ` : ${compte}`}. Tes changements partent tout seuls, et attendent ici quand tu es hors ligne.</p>
      <p role="status" className={erreur ? 'condition' : 'discret'}>{etat}{nbAttente > 0 && !occupe && ` ${nbAttente} changement${nbAttente > 1 ? 's' : ''} en attente.`}</p>
      <div className="actions">
        <button className="plein" disabled={occupe || attente} onClick={synchroniser}>Synchroniser</button>
        <label className="bouton" htmlFor="lot">Importer des fiches<input id="lot" className="masque" type="file" accept="application/json,.json" disabled={attente} onChange={importer} /></label>
        <button disabled={attente} onClick={() => faire(deconnecter)}>Se déconnecter</button>
      </div>
      <p role="status">{msg}</p>
    </Bande>
  );
}
