// Le dessin de chaque plante, le même sur toutes les pages. Carré de 40.
import { AGRUMES } from '../donnees/inventaire.js';
import { cleDe, sansAccent } from '../moteur/fiches.js';
import { age, groupesDe, nomCourt } from '../moteur/moteur.js';

const feuille = (x = 21, y = 9) => `<path d="M${x} ${y}c1-5 5-7 10-6-1 5-5 7-10 6z" fill="#4f9a4a"/>`;
const tige = '<path d="M20 12c0-3 0-5 1-8" stroke="#7a5836" stroke-width="2" fill="none" stroke-linecap="round"/>';
const reflet = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="4" fill="#fff" opacity=".35" transform="rotate(25 ${x} ${y})"/>`;
const rond = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const sillon = '<path d="M20 12c-5 6-5 17-1 23.5" stroke="#0003" stroke-width="1.6" fill="none"/>';

const pomme = (c) => `${tige}<path d="M20 12c-3-2.500-13-3-13 8 0 9 6 16 10 16 1.500 0 2-.7 3-.7s1.500.7 3 .7c4 0 10-7 10-16 0-11-10-10.500-13-8z" fill="${c}"/>${reflet(12.5, 19)}${feuille()}`;
const prune = (c) => `${tige}<ellipse cx="20" cy="23" rx="10.5" ry="13" fill="${c}"/><path d="M20 11c-3 7-3 17 0 24.5" stroke="#0002" stroke-width="1.6" fill="none"/>${reflet(14, 19)}${feuille()}`;
const noyau = (c) => `${tige}${rond(20, 24, 12, c)}${sillon}${reflet(13.5, 20)}${feuille()}`;
const orange = (c) => `${rond(20, 22, 13, c)}<g fill="#0002"><circle cx="24" cy="18" r="1"/><circle cx="27" cy="24" r="1"/><circle cx="21" cy="28" r="1"/><circle cx="17" cy="24" r="1"/></g>${reflet(13.5, 18)}${feuille(20, 10)}`;
const citron = (c) => `<path d="M5 24c2-1 2-3 4-6 4-6 14-7 20-2 2 2 3 1 5 2-1 2 0 3-1 6-2 8-13 12-21 8-3-1.500-3.500-5-7-8z" fill="${c}"/>${reflet(14, 20)}${feuille(22, 13)}`;
const grappe = (c, d = c) => `<path d="M20 4v24" stroke="#5b7a3a" stroke-width="2" fill="none"/>${rond(14, 13, 5, c)}${rond(26, 13, 5, d)}${rond(12, 22, 5, d)}${rond(28, 22, 5, c)}${rond(20, 19, 5, c)}${rond(16, 30, 5, c)}${rond(25, 30, 5, d)}${feuille(21, 8)}`;
const baies = (c, d) => `${rond(13, 20, 7.5, c)}${rond(27, 18, 7.5, d)}${rond(20, 29, 7.5, c)}${reflet(10.5, 18)}${reflet(24.5, 16)}${feuille(19, 11)}`;
const fleur = (c, coeur, n = 6) => `<path d="M20 24v13" stroke="#4f8a44" stroke-width="2.500" stroke-linecap="round"/><path d="M20 34c2-5 6-6 10-5-1 4-5 6-10 5z" fill="#4f9a4a"/>${Array.from({ length: n }, (_, i) => rond((20 + Math.cos((i / n) * 6.283) * 7).toFixed(1), (15 + Math.sin((i / n) * 6.283) * 7).toFixed(1), 5.4, c)).join('')}${rond(20, 15, 4.500, coeur)}`;
const boule = (c, d) => `<path d="M20 24v13" stroke="#4f8a44" stroke-width="2.500" stroke-linecap="round"/><path d="M20 33c-3-5-7-6-12-4 2 4 7 6 12 4zM20 33c3-5 7-6 12-4-2 4-7 6-12 4z" fill="#4f9a4a"/>${[[12, 17], [28, 17], [15, 9], [25, 9], [20, 22], [20, 14]].map(([x, y], i) => rond(x, y, 6, i % 2 ? c : d)).join('')}`;
// Aromatiques : même brin, feuilles fines ou larges.
const brin = (c, l) => `<path d="M20 37V7" stroke="#5b7a3a" stroke-width="2" stroke-linecap="round"/><g fill="${c}">${[11, 18, 25].map((y) => `<ellipse cx="${20 - l - 3.500}" cy="${y}" rx="${l + 3}" ry="${l}" transform="rotate(25 ${20 - l - 3.500} ${y})"/><ellipse cx="${20 + l + 3.500}" cy="${y}" rx="${l + 3}" ry="${l}" transform="rotate(-25 ${20 + l + 3.500} ${y})"/>`).join('')}<ellipse cx="20" cy="6" rx="${l * 0.8}" ry="${l + 1}"/></g>`;
const herbe = (c) => `<g stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"><path d="M20 36V6M16 36C16 24 14 16 9 9M24 36c0-12 2-20 7-27M12 36C11 28 8 22 4 19M28 36c1-8 4-14 8-17"/></g>`;
const courge = (c) => `<path d="M20 12c0-4 1-6 4-8" stroke="#5b7a3a" stroke-width="3.500" fill="none" stroke-linecap="round"/><ellipse cx="11" cy="24" rx="8" ry="11" fill="${c}"/><ellipse cx="29" cy="24" rx="8" ry="11" fill="${c}"/><ellipse cx="20" cy="24" rx="8" ry="12.500" fill="${c}"/><path d="M14 14c-3 6-3 14 0 20M26 14c3 6 3 14 0 20" stroke="#0002" stroke-width="1.600" fill="none"/>`;

const CITRON = citron('#f3d03a');
const POIVRE = `<path d="M20 5v26M20 14l-8 5M20 14l8 5M20 22l-7 7M20 22l7 7" stroke="#5b7a3a" stroke-width="2" fill="none"/>${[[11, 20], [29, 20], [12, 30], [28, 30], [20, 33]].map(([x, y]) => rond(x, y, 4, '#c0392b')).join('')}`;
const DESSINS = {
  pommier: (v) => pomme(/golden|jaune/.test(v) ? '#e3bf3a' : /reinette/.test(v) ? '#c9893a' : '#d1483c'),
  poirier: '<path d="M20 9c0-2 .5-4 2-6" stroke="#7a5836" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M20 8c-4.500 0-5 4-6 8-1 3.500-5 5.500-5 11 0 6 5 10 11 10s11-4 11-10c0-5.500-4-7.500-5-11-1-4-1.500-8-6-8z" fill="#c3c23c"/>' + reflet(14, 26) + feuille(22, 8),
  prunier: (v) => prune(/mirabelle|miel|doree/.test(v) ? '#e8b93a' : /claude/.test(v) ? '#94b04a' : '#7a4fa0'),
  pecher: noyau('#f0906c'),
  abricotier: noyau('#f2a03d'),
  cerisier: `<path d="M12 26C13 16 18 9 26 5M27 28C27 18 26 11 26 5" stroke="#5b8a44" stroke-width="2" fill="none"/>${rond(12, 28, 7.5, '#b51f36')}${rond(28, 30, 7.5, '#c92b43')}${reflet(9.5, 26)}${reflet(25.5, 28)}`,
  figuier: '<path d="M20 5c1 5 12 10 12 20 0 7-5 11-12 11S8 32 8 25C8 15 19 10 20 5z" fill="#7d5590"/><path d="M20 10c-3 8-4 16-2 25M21 10c4 8 5 16 3 25" stroke="#fff4" stroke-width="1.500" fill="none"/>',
  amandier: '<path d="M20 4c8 7 11 14 11 20 0 8-5 12-11 12S9 32 9 24C9 18 12 11 20 4z" fill="#b9793f"/><path d="M20 9v23M15 15c-1 6-1 11 1 16M25 15c1 6 1 11-1 16" stroke="#0003" stroke-width="1.500" fill="none"/>',
  noyer: `${rond(20, 21, 14, '#b78a55')}<path d="M20 7v28M12 12c4 3 4 6 1 9s-1 7 3 11M28 12c-4 3-4 6-1 9s1 7-3 11" stroke="#7a5630" stroke-width="1.800" fill="none"/>`,
  kaki: `<path d="M6 23c0-8 6-11 14-11s14 3 14 11-6 13-14 13S6 31 6 23z" fill="#ee7a26"/><path d="M20 14c-4 3-8 2-10 0 3-2 5-3 7-3-1-3 1-5 3-7 2 2 4 4 3 7 2 0 4 1 7 3-2 2-6 3-10 0z" fill="#4f8a44"/>${reflet(11.5, 24)}`,
  kiwi: `<ellipse cx="20" cy="21" rx="15" ry="13.5" fill="#8a6238"/><ellipse cx="20" cy="21" rx="12.5" ry="11" fill="#93bf3f"/><ellipse cx="20" cy="21" rx="4" ry="3.2" fill="#eef0c8"/>${[[14, 18], [14, 24], [20, 14.5], [20, 27.5], [26, 18], [26, 24]].map(([x, y]) => rond(x, y, 1.2, '#2b2b1c')).join('')}`,
  amelanchier: baies('#4f4f96', '#8a4279'),
  myrtillier: baies('#4660a8', '#5a76bd'),
  feijoa: `<ellipse cx="20" cy="23" rx="10" ry="12.5" fill="#a9cf7c"/><path d="M15 12l2-5 3 4 3-4 2 5z" fill="#6f9c57"/>${reflet(14.5, 20)}`,
  palmier: '<g stroke="#3f8a48" stroke-width="3.5" fill="none" stroke-linecap="round"><path d="M20 15C14 7 8 8 4 13M20 15c6-8 12-7 16-2M20 15C12 13 7 17 6 24M20 15c8-2 13 2 14 9M20 15V5"/></g><path d="M18.500 16h3l1.500 21h-6z" fill="#8a6238"/>',
  agrume: CITRON,
  citronnier: CITRON,
  cedratier: CITRON,
  limettier: citron('#8fbf3c'),
  bergamotier: orange('#cfc43c'),
  calamondin: orange('#f39a2b'),
  clementinier: orange('#f0812a'),
  mandarinier: orange('#f0812a'),
  oranger: orange('#f39a2b'),
  pamplemoussier: orange('#f0b04a'),
  kumquat: `<ellipse cx="14" cy="23" rx="7.5" ry="10" fill="#f0912a"/><ellipse cx="27" cy="25" rx="7.5" ry="10" fill="#f5a83c"/>${feuille(19, 12)}`,
  'citron caviar': `<path d="M10 33C7 26 20 6 30 7c6 7-9 28-20 26z" fill="#86b356"/>${rond(26, 13, 2, '#f1b7b0')}${rond(22, 17, 2, '#f6cfc8')}${reflet(15, 25)}`,
  bui: `${rond(20, 21, 14, '#3f7a44')}${[[14, 17], [22, 13], [26, 21], [18, 26]].map(([x, y]) => rond(x, y, 2.5, '#69a45e')).join('')}`,
  haie: `<rect x="3" y="11" width="34" height="20" rx="8" fill="#3f7a44"/>${[[11, 17], [20, 16], [29, 18], [15, 25], [25, 25]].map(([x, y]) => rond(x, y, 2.5, '#69a45e')).join('')}`,
  'poivrier de sichuan': POIVRE,
  'poivrier timut': POIVRE,
  vigne: grappe('#7a4fa0', '#8f63b5'),
  groseillier: grappe('#d32f3f', '#e2505c'),
  cassissier: grappe('#3b2f55', '#55467a'),
  framboisier: `${[[14, 16], [20, 15], [26, 16], [12, 22], [18, 22], [24, 22], [29, 22], [15, 28], [21, 28], [26, 28], [20, 33]].map(([x, y], i) => rond(x, y, 4, i % 2 ? '#d43f63' : '#e0587a')).join('')}<path d="M20 13c-4 1-7 0-9-3 4-1 6-1 8 0 0-3 1-5 1-6 1 2 2 3 1 6 2-1 5-1 8 0-2 3-5 4-9 3z" fill="#4f9a4a"/>`,
  fraisier: `<path d="M20 36C12 32 7 24 8 17c1-5 7-6 12-4 5-2 11-1 12 4 1 7-4 15-12 19z" fill="#d93a3f"/><g fill="#f7dc8a">${[[14, 19], [20, 18], [26, 19], [17, 25], [23, 25], [20, 30]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1" ry="1.6"/>`).join('')}</g><path d="M20 14c-5 2-8 0-10-3 4-1 6-1 9 0V5h2v6c3-1 5-1 9 0-2 3-5 5-10 3z" fill="#4f9a4a"/>`,
  tomate: `${rond(20, 23, 13, '#dc4332')}<path d="M20 14c-4 3-7 3-10 1 3-3 6-3 8-3V7h3v5c3 0 6 0 9 3-3 2-6 2-10-1z" fill="#4f9a4a"/>${reflet(12.5, 22)}`,
  courgette: `<path d="M8 34c-4-4 0-9 5-13S26 7 30 9s2 8-3 14-14 15-19 11z" fill="#4f8a44"/><path d="M12 30c5-3 13-11 16-18" stroke="#a9cf7c" stroke-width="1.800" fill="none"/><path d="M29 10l4-5" stroke="#8a7a3a" stroke-width="4" stroke-linecap="round"/>`,
  potimarron: courge('#e0702a'),
  rhubarbe: '<path d="M20 37V18" stroke="#c43c56" stroke-width="5" stroke-linecap="round"/><path d="M20 4c4 0 5 3 9 4s5 6 2 9-7 5-11 5-8-2-11-5-2-8 2-9 5-4 9-4z" fill="#5a9d52"/><path d="M20 20V8M20 17l-6-5M20 17l6-5" stroke="#c43c56" stroke-width="1.500"/>',
  tulipe: '<path d="M20 22v15" stroke="#4f8a44" stroke-width="2.500" stroke-linecap="round"/><path d="M20 35c-1-8-5-11-9-12 0 7 4 11 9 12zM20 35c1-8 5-11 9-12 0 7-4 11-9 12z" fill="#4f9a4a"/><path d="M11 6l5 4 4-6 4 6 5-4c2 10-2 18-9 18S9 16 11 6z" fill="#e0506a"/>',
  glaieul: `<path d="M20 38V5" stroke="#4f8a44" stroke-width="2.500" stroke-linecap="round"/>${[[16, 29, 6], [24, 23, 5.5], [16, 17, 5], [23, 12, 4.2], [19, 6, 3]].map(([x, y, r]) => `${rond(x, y, r, '#d65a8a')}${rond(x, y, r / 3, '#f7dc8a')}`).join('')}`,
  hortensia: boule('#6f8fd6', '#93abe3'),
  rhododendron: boule('#c84f8f', '#dc77ab'),
  rosier: `<path d="M20 24v13" stroke="#4f8a44" stroke-width="2.500" stroke-linecap="round"/><path d="M20 34c2-5 6-6 10-5-1 4-5 6-10 5z" fill="#4f9a4a"/>${rond(20, 15, 11, '#d03050')}<path d="M20 15c0-3 4-3 4 0s-4 5-7 3-2-8 3-8 8 4 6 9" stroke="#8a1530" stroke-width="1.800" fill="none" stroke-linecap="round"/>`,
  camelia: fleur('#e8708a', '#f2c94c'),
  basilic: brin('#5aa84f', 5),
  menthe: brin('#48a06a', 4.5),
  melisse: brin('#8abf4a', 4.8),
  sauge: brin('#8fae92', 4),
  'verveine citronnelle': brin('#9cc24a', 3),
  estragon: brin('#6fa052', 2.2),
  romarin: brin('#5f8f7a', 1.8),
  thym: brin('#7f9c5a', 2.6),
  ciboulette: `${herbe('#5aa84f')}${rond(20, 6, 4, '#b07cc6')}`,
  citronnelle: herbe('#8abf4a'),
  pelouse: herbe('#5aa84f'),
};
const INCONNU = '<path d="M20 37V18" stroke="#5b7a3a" stroke-width="2.500" stroke-linecap="round"/><path d="M20 22C9 23 6 16 6 9c9 0 14 4 14 13zM20 18c0-9 5-12 14-12 0 8-4 13-14 12z" fill="#69a45e"/>';

const brut = (nom) => sansAccent(nomCourt(nom)).trim();
export const aUnDessin = (nom) => !!(DESSINS[brut(nom)] ?? DESSINS[cleDe(nom)]);

export function Picto({ nom, variete, taille = 20 }) {
  const d = DESSINS[brut(nom)] ?? DESSINS[cleDe(nom)] ?? INCONNU;
  // Dessins écrits ici, jamais une saisie : aucun risque à les poser tels quels.
  return <svg className="picto" viewBox="0 0 40 40" width={taille} height={taille} aria-hidden="true" dangerouslySetInnerHTML={{ __html: typeof d === 'function' ? d(sansAccent(variete ?? '')) : d }} />;
}

// « 12 pommiers, 3 poiriers », chacun avec son dessin.
export function Cibles({ cibles }) {
  return groupesDe(cibles).map(({ texte, nom, variete }, i) => {
    // Le dessin, le nombre et le nom ne se séparent pas en fin de ligne.
    const [, debut, suite] = texte.match(/^(\d+ \S+|\S+)(.*)$/s);
    return <span key={texte}>{i > 0 && ', '}<span className="uni">{nom && <Picto nom={nom} variete={variete} taille={18} />}{debut}</span>{suite}</span>;
  });
}

// Un arbre vu du ciel : la couronne dit l'âge, le fruit dit l'espèce.
const VERTS = ['#4c8f4a', '#5a9d52', '#437f45'];
const COURONNE = Array.from({ length: 9 }, (_, i) => [(Math.cos((i / 9) * 6.283) * 18).toFixed(1), (Math.sin((i / 9) * 6.283) * 18).toFixed(1)]);
const SANS_COURONNE = new Set(['palmier', 'bui', 'haie']);
export function ArbreVu({ a, annee, taille = 52 }) {
  const pot = AGRUMES.includes(a.espece) || a.position === 'en pot';
  const e = pot ? 0.66 : { jeune: 0.76, etabli: 0.9, ancien: 1 }[age(a, annee)];
  const vert = VERTS[a.id % 3];
  return (
    <span className="arbre-vu" style={{ width: taille, height: taille }}>
      {!SANS_COURONNE.has(cleDe(a.espece)) && (
        <svg viewBox="-30 -30 60 60" width={taille} height={taille} aria-hidden="true">
          {pot && <circle r="25" fill="#c0653a" />}
          <g transform={`rotate(${(a.id % 9) * 13}) scale(${e})`} fill={vert}>{COURONNE.map(([x, y]) => <circle key={x + y} cx={x} cy={y} r="10.5" />)}<circle r="22" /></g>
          <path d="M-20-8A21 21 0 0 1 6-20" transform={`scale(${e})`} stroke="#fff" strokeOpacity=".28" strokeWidth="5" fill="none" strokeLinecap="round" />
        </svg>
      )}
      <Picto nom={a.espece} variete={a.variete} taille={Math.round(taille * (SANS_COURONNE.has(cleDe(a.espece)) ? 0.94 : 0.54))} />
    </span>
  );
}
