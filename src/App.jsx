import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { FournisseurJardin } from './Jardin.jsx';
import { Icone } from './composants/Icone.jsx';
import Aujourdhui from './pages/Aujourdhui.jsx';
import Calendrier from './pages/Calendrier.jsx';
import Arbres from './pages/Arbres.jsx';
import Arbre from './pages/Arbre.jsx';
import EditerArbre from './pages/EditerArbre.jsx';
import Journal from './pages/Journal.jsx';
import Jardinier from './pages/Jardinier.jsx';
import Reglages from './pages/Reglages.jsx';

const Conseils = lazy(() => import('./pages/Conseils.jsx'));
const Documents = lazy(() => import('./pages/Documents.jsx'));

const ONGLETS = [
  ['/', 'soleil', "Aujourd'hui"],
  ['/calendrier', 'calendrier', 'Calendrier'],
  ['/arbres', 'arbre', 'Arbres'],
  ['/conseils', 'livre', 'Conseils'],
  ['/journal', 'carnet', 'Journal'],
];

function HautDePage() {
  const { pathname } = useLocation();
  // Accolades nécessaires : scrollTo renvoie une promesse sur les navigateurs
  // récents, que React prendrait pour une fonction de nettoyage.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function MiseAJour() {
  const { needRefresh: [dispo], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {});
      });
    },
  });
  if (!dispo) return null;
  return (
    <div className="maj">
      Nouvelle version disponible.
      <button onClick={() => updateServiceWorker(true)}>Mettre à jour</button>
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <MiseAJour />
      <FournisseurJardin>
        <HautDePage />
        <Suspense fallback={<main className="page" aria-busy="true"><p>Ouverture des conseils…</p></main>}>
        <Routes>
          <Route path="/" element={<Aujourdhui />} />
          <Route path="/calendrier" element={<Calendrier />} />
          <Route path="/arbres" element={<Arbres />} />
          <Route path="/arbres/nouveau" element={<EditerArbre />} />
          <Route path="/arbres/:id" element={<Arbre />} />
          <Route path="/arbres/:id/modifier" element={<EditerArbre />} />
          <Route path="/conseils" element={<Conseils />} />
          <Route path="/conseils/documents" element={<Documents />} />
          <Route path="/journal" element={<Journal />} />
          <Route path="/journal/jardinier" element={<Jardinier />} />
          <Route path="/reglages" element={<Reglages />} />
          <Route path="*" element={<Aujourdhui />} />
        </Routes>
        </Suspense>
        <nav className="onglets" aria-label="Sections">
          {ONGLETS.map(([to, icone, nom]) => (
            <NavLink key={to} to={to} end={to === '/'}>
              <Icone nom={icone} />
              {nom}
            </NavLink>
          ))}
        </nav>
      </FournisseurJardin>
    </HashRouter>
  );
}
