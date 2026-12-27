// Alertes météo : ce qu'il ne faut pas faire ces jours-là, et ce qu'il faut
// faire. Fonctions pures. Chaque consigne porte l'identifiant du conseil qui
// l'appuie ; sans identifiant, c'est du bon sens, et l'écran le dit.
import { ajouterJours, dateCourte } from './dates.js';
import { cleDe, clesDuJardin } from './fiches.js';

const HORIZON = 7;
// Seuils choisis pour l'app. Chaleur : 30 °C, repris du conseil N162.
export const SEUILS = { gel: 0, chaud: 30, vent: 50, pluie: 2, grossePluie: 20 };

const pluie = (j) => (j.pluie ?? 0) >= SEUILS.pluie;
const neige = (j) => j.code != null && ((j.code >= 71 && j.code <= 77) || j.code === 85 || j.code === 86);
const orage = (j) => j.code >= 95;
const NOYAUX = ['prunier', 'pecher', 'abricotier', 'cerisier', 'amandier'];

function semaine({ jours, auj, offsets = {} }) {
  const off = Math.min(0, ...Object.values(offsets).map((v) => Number(v) || 0));
  return jours.filter((j) => j.d >= auj && j.d < ajouterJours(auj, HORIZON) && j.tmin != null && j.tmax != null).map((j) => ({ ...j, froid: j.tmin + off }));
}

// « mer. 30 déc., du ven. 1 janv. au dim. 3 janv. »
export function periodes(dates, auj) {
  const G = [];
  for (const d of dates) {
    const g = G.at(-1);
    if (g && ajouterJours(g[1], 1) === d) g[1] = d;
    else G.push([d, d]);
  }
  const nom = (d) => (d === auj ? "aujourd'hui" : d === ajouterJours(auj, 1) ? 'demain' : dateCourte(d));
  return G.map(([a, b]) => (a === b ? nom(a) : ajouterJours(a, 1) === b ? `${nom(a)} et ${nom(b)}` : a === auj ? `jusqu'au ${dateCourte(b)}` : a === ajouterJours(auj, 1) ? `de demain au ${dateCourte(b)}` : `du ${nom(a)} au ${nom(b)}`)).join(', ');
}

// L'essentiel, visible même quand l'alerte est repliée.
const COURT = {
  gel: 'Pas de taille, de plantation ni de pulvérisation',
  chaud: 'Arrose au pied le soir, ne taille pas',
  vent: 'Pas de pulvérisation ni d\'échelle',
  neige: 'Soulage les branches qui plient',
  pluie: 'Pas de pulvérisation',
};

export function alertesMeteo(ctx) {
  const { auj, arbres, plantes } = ctx;
  const S = semaine(ctx);
  const cles = clesDuJardin(arbres, plantes);
  const ai = (...noms) => noms.some((n) => cles.has(cleDe(n)));
  const res = [];
  const ajouter = (type, titre, L, eviter, faire) => {
    if (!L.length) return;
    const garder = (X) => X.filter(([si]) => si).map(([, texte, src]) => ({ texte, src }));
    res.push({ type, titre, court: COURT[type], dates: L.map((j) => j.d), quand: periodes(L.map((j) => j.d), auj), eviter: garder(eviter), faire: garder(faire) });
  };

  const gel = S.filter((j) => j.froid <= SEUILS.gel);
  const mini = Math.min(...gel.map((j) => j.froid));
  const mg = new Set(gel.map((j) => Number(j.d.slice(5, 7))));
  const en = (...M) => M.some((m) => mg.has(m));
  ajouter('gel', `Gel, jusqu'à ${String(Math.round(mini)).replace(/^-0$/, '0').replace('-', '−')} °C`, gel, [
    [true, 'Ne taille aucun arbre.', 'R50'],
    [true, 'Ne plante pas et ne divise pas : attends une terre dégelée.', 'N12'],
    [true, 'Pas de pulvérisation, ni de badigeon sur les troncs.', 'R140'],
    [true, "N'arrose pas le soir : une terre gorgée d'eau gèle plus profond.", 'N432'],
  ], [
    [ai('Agrumes'), "Garde les agrumes à l'abri, au clair. Ils risquent de mourir dès −3 °C.", 'N397'],
    [ai('Agrumes') && mini <= -4, "Contrôle ta véranda au matin : sans chauffage, elle peut geler. Une coupelle d'eau te le dira.", 'N295'],
    [ai('Figuier') && en(11, 12, 1, 2), "Protège le figuier : lie et entoure ses branches de paillassons, mets de la paille au pied, puis le voile sur la paille.", 'N01'],
    [ai('Verveine citronnelle') && en(10, 11, 12, 1, 2, 3), 'Couvre le pied de la verveine citronnelle avec 15 cm de paille.', 'N400'],
    [ai('Feijoa') && mini <= -5, 'Pose un voile sur le feijoa.'],
    [ai('Pêcher', 'Abricotier', 'Amandier') && en(2, 3, 4), 'Arbres en fleur : pose un voile le soir sur les petits arbres, retire-le dans la journée.', 'N431'],
    [ai('Tomates') && en(9, 10, 11), 'Cueille les dernières tomates avant la nuit et fais-les mûrir dedans.', 'N438'],
    [en(4, 5), 'Rentre les semis et les jeunes plants, ou couvre-les pour la nuit.'],
    [en(10, 11, 12, 1, 2, 3), "Retire les soucoupes des pots dehors et garde la terre à peine humide.", 'N432'],
    [en(10, 11, 12), "Vide les tuyaux et coupe l'arrivée d'eau extérieure."],
  ]);

  const chaud = S.filter((j) => j.tmax >= SEUILS.chaud);
  ajouter('chaud', `Forte chaleur, jusqu'à ${Math.round(Math.max(...chaud.map((j) => j.tmax)))} °C`, chaud, [
    [true, 'Pas de taille ni de plantation.'],
    [ai('Vigne'), "N'effeuille pas la vigne.", 'N413'],
    [true, 'Pas de pulvérisation en plein soleil : soufre, huile et savon brûlent les feuilles.'],
    [true, "N'arrose pas les feuilles.", 'N78'],
  ], [
    [true, 'Arrose au pied, le soir.', 'N78'],
    [arbres.some((a) => Number(a.plantation) >= Number(auj.slice(0, 4)) - 3), 'Jeunes arbres : un gros arrosage dans la cuvette, plutôt que peu chaque jour.', 'N176'],
    [ai('Agrumes'), 'Agrumes en pot : arrose chaque jour, puis vide la soucoupe.', 'N39'],
    [ai('Fraisiers'), "Fraisiers : fais de l'ombre l'après-midi.", 'N162'],
    [true, 'Vérifie le paillis au pied des plantes.', 'N176'],
    [ai('Agrumes'), "Aère et ombre la véranda."],
  ]);

  const vent = S.filter((j) => j.vent >= SEUILS.vent || orage(j));
  const avecOrage = vent.some(orage);
  ajouter('vent', avecOrage ? 'Orage ou vent fort' : `Vent fort, jusqu'à ${Math.round(Math.max(...vent.map((j) => j.vent)))} km/h`, vent, [
    [true, 'Pas de pulvérisation : le produit part ailleurs.', 'R140'],
    [true, "Pas d'échelle ni de travail sous les arbres."],
  ], [
    [true, 'Vérifie les tuteurs, les liens et les voiles.'],
    [arbres.length > 0, 'Cueille les fruits mûrs avant le coup de vent.'],
    [ai('Agrumes') && vent.some((j) => j.d.slice(5) > '05-15' && j.d.slice(5) < '10-15'), "Mets les pots d'agrumes à l'abri du vent.", 'R02'],
  ]);

  ajouter('neige', 'Neige', S.filter(neige), [[true, 'Ne marche pas sur les plates-bandes enneigées.']], [
    [true, 'Secoue doucement les branches et les filets qui plient sous le poids.'],
  ]);

  const eau = S.filter((j) => pluie(j) && !neige(j));
  const total = eau.reduce((a, j) => a + j.pluie, 0);
  const pousse = eau.some((j) => Number(j.d.slice(5, 7)) >= 4 && Number(j.d.slice(5, 7)) <= 10);
  const kaki = eau.some((j) => ['11', '12'].includes(j.d.slice(5, 7)));
  ajouter('pluie', `Pluie, environ ${Math.round(total)} mm`, eau, [
    [true, "Pas de pulvérisation ces jours-là, ni la veille : la pluie lave le produit.", 'R140'],
    [ai(...NOYAUX), 'Ne taille pas les fruitiers à noyau : attends un temps sec.'],
    [total >= SEUILS.grossePluie, "Ne travaille pas et ne piétine pas ta terre argileuse tant qu'elle colle.", 'N46'],
    [pousse, "N'arrose pas la pleine terre."],
  ], [
    [ai('Agrumes'), "Pots : vide les soucoupes. Vérifie quand même la terre au doigt, la pluie ne suffit pas toujours.", 'N39'],
    [pousse, 'Après la pluie, vide seaux, soucoupes et bâches : le moustique tigre y pond.', 'W41'],
    [ai('Kaki') && kaki, 'Cueille les kakis bien orange avant la pluie.', 'N423'],
  ]);
  // Ordre ci-dessus : de la plus grave à la plus courante.
  return res;
}

// Jours de la semaine où une tâche proposée est à éviter, avec la raison.
const TRAITEMENTS = new Set(['R10', 'R140']);
export function joursAEviter(regle, ctx) {
  const S = semaine(ctx);
  const traite = TRAITEMENTS.has(regle.id);
  const noyau = regle.type === 'taille' && regle.especes?.some((e) => NOYAUX.includes(cleDe(e)));
  if (regle.perso || !(traite || regle.type === 'taille' || regle.type === 'plantation')) return [];
  const demain = new Map(ctx.jours.map((j) => [ajouterJours(j.d, -1), j]));
  const raisons = [
    ['gel', (j) => j.froid <= SEUILS.gel],
    ['chaleur', (j) => j.tmax >= SEUILS.chaud],
    ['pluie', (j) => (traite || noyau) && pluie(j)],
    ['pluie le lendemain', (j) => traite && !pluie(j) && demain.has(j.d) && pluie(demain.get(j.d))],
    ['vent', (j) => traite && j.vent >= SEUILS.vent],
  ];
  const vus = new Set();
  return raisons.flatMap(([raison, test]) => {
    const L = S.filter((j) => !vus.has(j.d) && test(j));
    L.forEach((j) => vus.add(j.d));
    return L.length ? [{ raison, quand: periodes(L.map((j) => j.d), ctx.auj), dates: L.map((j) => j.d) }] : [];
  });
}
