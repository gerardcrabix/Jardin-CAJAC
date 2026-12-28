const T = {
  soleil: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4',
  calendrier: 'M4 6.5h16v13H4zM4 10.5h16M8.5 3.5v4M15.5 3.5v4',
  arbre: 'M12 21v-9M12 15l3-2.5M7.5 14.5a4 4 0 0 1-1.6-7.4 6.2 6.2 0 0 1 12.2 0 4 4 0 0 1-1.6 7.4z',
  carnet: 'M6 3.5h12v17H6zM9.5 8h5M9.5 11.5h5M4 7h3M4 12h3M4 17h3',
  actualiser: 'M19.500 12a7.500 7.500 0 1 1-2.200-5.300L20 9.300M20 4.500v4.800h-4.800',
  livre: 'M12 6.500C10 5 7 4.500 3.500 5v13.500c3.500-.5 6.500 0 8.500 1.500 2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500zM12 6.500V20',
  reglages: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  taille: 'M5.5 16a2.5 2.5 0 1 0 .1 0M18.5 16a2.5 2.5 0 1 0-.1 0M7 16.500 16.500 3.500M17 16.500 7.500 3.500',
  soin: 'M12 3.500c4 4.500 6 7.300 6 10.300a6 6 0 0 1-12 0c0-3 2-5.800 6-10.300M9.500 14h5M12 11.500v5',
  abri: 'M3.500 11 12 4l8.500 7M6 9.500V20h12V9.500M10 20v-5.500h4V20',
  eau: 'M12 3.500c4 4.500 6 7.300 6 10.300a6 6 0 0 1-12 0c0-3 2-5.800 6-10.300',
  recolte: 'M4 10.500h16l-1.800 9.500H5.800zM8 10.500C8 6 10 4 12 4s4 2 4 6.500',
  plantation: 'M12 20v-9M12 11C12 7 9 5 5 5c0 4 3 6 7 6M12 13.500c0-3.500 2.800-5.500 7-5.500 0 4-3 5.500-7 5.500M6 20h12',
  nuisible: 'M12 7.5a4.500 5.500 0 0 1 4.500 5.500v2a4.500 4.500 0 0 1-9 0v-2A4.500 5.500 0 0 1 12 7.500M12 8v11.500M9.500 7.500a2.500 2.500 0 0 1 5 0M7.500 13H4M20 13h-3.500M8 10 5 7.500M16 10l3-2.500M8 16.500l-3 2.500M16 16.500l3 2.500',
  multiplier: 'M9.500 4h11v11h-11zM15 7v5M12.500 9.500h5M14.500 15v5h-11V9h6',
  interdit: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17M6 6l12 12',
  horloge: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17M12 7.500V12l3 2',
  loupe: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13M15.500 15.500 20 20',
  perso: 'M5 12.500l4.500 4.500L19 7.500',
};
export function Icone({ nom, taille = 24 }) {
  return (
    <svg className="icone" width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={T[nom] ?? T.perso} />
    </svg>
  );
}
// Silhouette : la couleur dit la famille, la taille dit l'âge.
export function Silhouette({ famille, age, taille = 34 }) {
  const e = { jeune: 0.62, etabli: 0.8, ancien: 1 }[age];
  return (
    <svg className={`silhouette ${famille}`} width={taille} height={taille} viewBox="0 0 34 34" aria-hidden="true">
      <g transform={`translate(${17 - 17 * e} ${33 - 33 * e}) scale(${e})`}>
        <path className="tronc" d="M15.300 33l.7-13h2l.7 13z" />
        <path className="houppier" d="M8 24a7 7 0 0 1-3-12.500A12 12 0 0 1 28.500 10 7.300 7.300 0 0 1 26 24z" />
        <path className="ombre" d="M26 24a7.300 7.300 0 0 0 2.500-14A12 12 0 0 0 23 3.200C25 12 21 20 11 24z" />
      </g>
    </svg>
  );
}
