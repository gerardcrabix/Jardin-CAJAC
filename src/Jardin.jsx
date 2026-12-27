// État partagé : données en mémoire + actions. Chaque action écrit d'abord en
// base puis relit, pour que l'écran ne montre jamais une donnée non enregistrée.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as base from './donnees/base.js';
import * as nuage from './donnees/nuage.js';
import { REGLES } from './donnees/regles.js';
import { PARASITES } from './donnees/parasites.js';
import { couvre, planifier, surveiller } from './moteur/moteur.js';
import { chargerMeteo, LIEU_DEFAUT } from './moteur/meteo.js';
import { ajouterJours, iso } from './moteur/dates.js';

const Ctx = createContext(null);
export const useJardin = () => useContext(Ctx);
const PERIME = 3 * 36e5;

export function FournisseurJardin({ children }) {
  const [d, setD] = useState(null);
  const [erreur, setErreur] = useState('');
  const [auj, setAuj] = useState(() => iso(new Date()));
  const [meteoEtat, setMeteoEtat] = useState({ occupe: false, erreur: '' });
  const [toast, setToast] = useState(null);
  const [nuageEtat, setNuageEtat] = useState(() => ({ connecte: nuage.connecte(), occupe: false, erreur: '' }));
  const enCours = useRef(false);
  const minuterie = useRef(null);

  const relire = useCallback(async () => setD(await base.toutLire()), []);

  const synchroniser = useCallback(async () => {
    if (!nuage.connecte()) return;
    setNuageEtat({ connecte: true, occupe: true, erreur: '' });
    let erreur = '';
    try {
      await nuage.synchroniser();
    } catch (e) {
      erreur = e.message;
    }
    await relire();
    setNuageEtat({ connecte: nuage.connecte(), occupe: false, erreur });
  }, [relire]);
  // Petit délai : plusieurs gestes d'affilée partent ensemble.
  const bientot = useCallback(() => {
    clearTimeout(minuterie.current);
    minuterie.current = setTimeout(synchroniser, 1500);
  }, [synchroniser]);

  // Toute action passe ici : un échec d'écriture est montré, jamais avalé.
  const agir = useCallback(
    async (fn, message, annuler) => {
      try {
        await fn();
        await relire();
        if (message) setToast({ message, annuler, id: Date.now() });
        bientot();
        return true;
      } catch (e) {
        setToast({ message: `Échec de l'enregistrement : ${e.message}`, id: Date.now() });
        return false;
      }
    },
    [relire, bientot],
  );

  const actualiserMeteo = useCallback(
    async (lieu) => {
      if (enCours.current) return;
      enCours.current = true;
      setMeteoEtat({ occupe: true, erreur: '' });
      try {
        await base.regler('meteo', await chargerMeteo(lieu));
        await relire();
        setMeteoEtat({ occupe: false, erreur: '' });
      } catch (e) {
        setMeteoEtat({ occupe: false, erreur: navigator.onLine ? `Météo injoignable (${e.message}).` : 'Hors ligne.' });
      } finally {
        enCours.current = false;
      }
    },
    [relire],
  );

  useEffect(() => {
    relire().catch((e) => setErreur(e.message));
    navigator.storage?.persist?.().catch(() => {});
  }, [relire]);

  const ref = useRef(null);
  ref.current = d;
  const pret = !!d;
  // Au démarrage et à chaque retour au premier plan : jour courant et météo.
  useEffect(() => {
    if (!pret) return;
    const verifier = () => {
      if (document.visibilityState !== 'visible') return;
      setAuj(iso(new Date()));
      const { meteo, lieu } = ref.current;
      if (!meteo || Date.now() - meteo.releveLe > PERIME) actualiserMeteo(lieu ?? LIEU_DEFAUT);
      synchroniser();
    };
    verifier();
    document.addEventListener('visibilitychange', verifier);
    window.addEventListener('online', verifier);
    const t = setInterval(verifier, 10 * 6e4);
    return () => {
      document.removeEventListener('visibilitychange', verifier);
      window.removeEventListener('online', verifier);
      clearInterval(t);
    };
  }, [pret, actualiserMeteo, synchroniser]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const valeur = useMemo(() => {
    if (!d) return null;
    const regles = [...REGLES, ...d.taches.map((t) => ({ ...t, perso: true, type: 'perso' }))];
    const ctx = { auj, jours: d.meteo?.jours ?? [], arbres: d.arbres.filter((a) => !a.fin), plantes: d.plantes, faits: d.faits, offsets: d.offsets, reports: d.reports };
    return {
      ...d,
      ...ctx,
      tousArbres: d.arbres,
      lieu: d.lieu ?? LIEU_DEFAUT,
      regles,
      ctx,
      plan: planifier(regles, ctx),
      alertes: surveiller(PARASITES, ctx),
      meteoEtat,
      nuageEtat,
      synchroniser,
      async deconnecter() {
        await nuage.deconnecter();
        setNuageEtat({ connecte: false, occupe: false, erreur: '' });
      },
      actualiserMeteo,
      agir,
      marquerFait(tache, cibles) {
        const faits = cibles.map((c) => ({ id: base.nouvelId(), regleId: tache.regle.id, cle: c.cle, date: auj }));
        return agir(() => base.ecrire('faits', ...faits), cibles.length === 1 ? `Fait : ${cibles[0].label}` : 'Noté comme fait', () =>
          agir(() => base.effacer('faits', ...faits.map((f) => f.id))),
        );
      },
      demarquer(tache, cible) {
        // Remplace un éventuel fait « global » par ses équivalents par cible.
        const global = d.faits.filter((f) => f.regleId === tache.regle.id && f.cle !== cible.cle && couvre(f, cible));
        const reste = global.flatMap((f) => tache.cibles.filter((c) => c.cle !== cible.cle).map((c) => ({ ...f, id: base.nouvelId(), cle: c.cle })));
        const aOter = d.faits.filter((f) => f.regleId === tache.regle.id && couvre(f, cible));
        return agir(async () => {
          if (reste.length) await base.ecrire('faits', ...reste);
          await base.effacer('faits', ...aOter.map((f) => f.id));
        });
      },
      reporter(tache) {
        const avant = d.reports;
        return agir(() => base.regler('reports', { ...avant, [tache.regle.id]: ajouterJours(auj, 7) }), 'Reporté de 7 jours', () => agir(() => base.regler('reports', avant)));
      },
    };
  }, [d, auj, meteoEtat, actualiserMeteo, agir, nuageEtat, synchroniser]);

  if (erreur)
    return (
      <main className="page">
        <h1>Le stockage de cet appareil est inaccessible</h1>
        <p>{erreur}</p>
        <p>La navigation privée ou un réglage de confidentialité peut en être la cause.</p>
      </main>
    );
  if (!valeur) return <main className="page" aria-busy="true"><p>Ouverture du jardin…</p></main>;
  return (
    <Ctx.Provider value={valeur}>
      {children}
      <div className="toast" role="status" hidden={!toast}>
        {toast && (
          <>
            <span>{toast.message}</span>
            {toast.annuler && (
              <button onClick={() => { toast.annuler(); setToast(null); }}>Annuler</button>
            )}
          </>
        )}
      </div>
    </Ctx.Provider>
  );
}
