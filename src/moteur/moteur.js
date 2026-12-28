// Moteur de conseils : fonctions pures, sans accès réseau ni stockage.
// Entrée : règles + inventaire + météo + ce qui a déjà été fait.
import { NOYAU, PEPINS } from '../donnees/regles.js';
import { AGRUMES, NUM_ORNEMENT, ORNEMENT, TOUS_AGRUMES } from '../donnees/inventaire.js';
import { ajouterJours, dateCourte, dateLongue, ecartJours } from './dates.js';

const deg = (v) => `${v.toFixed(1).replace('.', ',').replace('-', '−')} °C`;
const seuil = (v) => `${String(v).replace('-', '−')} °C`;

export const estHaie = (a) => ORNEMENT.includes(a.espece);
// Les ajouts de l'app ont un numéro interne, qui ne dit rien au jardinier.
export const numero = (a) => (a.id < NUM_ORNEMENT ? `, n° ${a.id}` : '');
export const lieuDe = (a) => [numero(a).slice(2), a.zone, a.position].filter(Boolean).join(', ');
export const nomCourt = (espece) => espece.replace(/\s*\(.*\)$/, '');

export function famille(espece) {
  if (NOYAU.includes(espece)) return 'noyau';
  if (PEPINS.includes(espece)) return 'pepins';
  return 'autre';
}

export function age(arbre, annee) {
  if (String(arbre.plantation).startsWith('>')) return 'ancien';
  const a = parseInt(arbre.plantation, 10);
  return a && a >= annee - 2 ? 'jeune' : 'etabli';
}

const sansAccent = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
// « pommier » ou « Kaki » saisis à la main doivent retrouver l'espèce connue
// des règles, sinon l'arbre ne recevrait aucun conseil.
export function normaliserEspece(saisie, connues) {
  const s = sansAccent(saisie);
  return connues.find((e) => sansAccent(e) === s || sansAccent(nomCourt(e)) === s) ?? saisie.trim();
}

export function ciblesDe(regle, { arbres, plantes, auj }) {
  if (regle.jardin) return [{ cle: 'jardin', label: regle.jardin }];
  const annee = Number(auj.slice(0, 4));
  if (regle.perso && !regle.arbreId) return [{ cle: 'jardin', label: 'Jardin' }];
  // La règle « Agrumes » ou « Buis » vise aussi les arbres saisis un par un.
  const plante = (a) => regle.plantes?.find((p) => p === a.espece || (p === TOUS_AGRUMES && AGRUMES.includes(a.espece)));
  const parArbre = arbres
    .filter((a) => (regle.arbreId ? a.id === regle.arbreId : !a.aPlanter === !regle.aPlanter && (regle.especes?.includes(a.espece) || plante(a))))
    .filter((a) => !regle.filtre?.age || age(a, annee) === regle.filtre.age)
    .filter((a) => !regle.filtre?.forme || a.forme === regle.filtre.forme)
    .map((a) => ({ cle: `a${a.id}`, label: `${nomCourt(a.espece)} ${a.variete || ''}`.trim(), arbre: a, plante: plante(a) }));
  const parPlante = (regle.plantes ?? [])
    // Une plante aussi saisie comme arbre (le buis) ne compte qu'une fois.
    .filter((p) => plantes.includes(p) && !parArbre.some((c) => c.plante === p))
    .map((p) => ({ cle: `p:${p}`, label: p }));
  return [...parArbre, ...parPlante];
}

// Premier jour de la période en cours : on remonte tant que le mois précédent
// fait partie de la règle (déc.-janv.-févr. forme une seule saison d'hiver).
export function debutSaison(mois, auj) {
  let [a, m] = auj.split('-').map(Number);
  for (let i = 0; i < 11; i++) {
    const prec = m === 1 ? 12 : m - 1;
    if (!mois.includes(prec)) break;
    if (m === 1) a--;
    m = prec;
  }
  return `${a}-${String(m).padStart(2, '0')}-01`;
}

// Un fait sans cible, ou noté pour la plante entière, vaut pour chaque arbre.
export const couvre = (f, c) => !f.cle || f.cle === c.cle || (c.plante != null && f.cle === `p:${c.plante}`);
function estFaite(regle, cible, faits, auj) {
  const limite = regle.rythme ? ajouterJours(auj, 1 - regle.rythme) : debutSaison(regle.mois, auj);
  return faits.some((f) => f.regleId === regle.id && couvre(f, cible) && f.date >= limite && f.date <= auj);
}

// Décalage le plus froid parmi les cibles : on préfère protéger trop tôt.
export function decalage(cibles, offsets) {
  return Math.min(0, ...cibles.map((c) => (c.arbre ? Number(offsets[c.arbre.position]) || 0 : 0)));
}

function solMoyen(futur) {
  const s = futur.slice(0, 5).map((x) => x.sol).filter((x) => x != null);
  return s.length ? s.reduce((a, b) => a + b, 0) / s.length : null;
}

// jours : prévisions triées, passées comprises. Renvoie {ok, why, jour, avant}.
export function evaluer(decl, jours, auj, off = 0) {
  if (!decl) return { ok: true, why: '' };
  const futur = jours.filter((j) => j.d >= auj && j.tmin != null && j.tmax != null);
  if (futur.length < 3) return { ok: false, sansMeteo: true, why: 'prévision météo indisponible' };
  const sec = (j) => (j.pluie ?? 0) < 1;
  const { k, v, n, h } = decl;
  const fenetre = (max, test) => {
    for (let i = 0; i + n <= Math.min(futur.length, max); i++) {
      if (futur.slice(i, i + n).every(test)) return futur.slice(i, i + n);
    }
    return null;
  };
  switch (k) {
    case 'tmin_le': {
      const j = futur.slice(0, h).find((x) => x.tmin + off <= v);
      if (j) return { ok: true, why: `${deg(j.tmin + off)} prévus ${dateCourte(j.d)}`, jour: j.d, avant: true };
      return decl.des && auj.slice(5) >= decl.des
        ? { ok: true, why: `c'est la période, et pas de minimale ≤ ${seuil(v)} dans les ${h} jours`, jour: auj }
        : { ok: false, why: `pas de minimale ≤ ${seuil(v)} dans les ${h} jours` };
    }
    case 'tmin_gt': {
      const w = futur.slice(0, n);
      if (w.length < n || !w.every((x) => x.tmin + off > v)) return { ok: false, why: `minimales pas encore durablement au-dessus de ${seuil(v)}` };
      const nuits = `minimales au-dessus de ${seuil(v)} pendant ${n} jours`;
      if (decl.sol == null) return { ok: true, why: nuits };
      const s = solMoyen(futur);
      if (s == null) return { ok: false, sansMeteo: true, why: 'température du sol indisponible' };
      return s >= decl.sol ? { ok: true, why: `${nuits}, sol à ${deg(s)}` } : { ok: false, why: `sol encore à ${deg(s)}, attendre ${seuil(decl.sol)}` };
    }
    case 'secs': {
      const w = fenetre(14, (x) => sec(x) && x.tmin + off > -2);
      return w
        ? { ok: true, why: n > 1 ? `${n} jours secs d'affilée` : 'journée sèche', jour: w[0].d }
        : { ok: false, why: `pas de fenêtre sèche de ${n} jour${n > 1 ? 's' : ''} en vue` };
    }
    case 'apres_gel': {
      // Gelée des 7 derniers jours ou à venir : on agit le lendemain.
      const g = jours.find((x) => x.d >= ajouterJours(auj, -7) && x.d < ajouterJours(auj, 7) && x.tmin != null && x.tmin + off <= 0);
      return g
        ? { ok: true, why: `gelée ${g.d < auj ? 'passée' : 'prévue'} ${dateCourte(g.d)}`, jour: ajouterJours(g.d, 1) }
        : { ok: false, why: 'attendre la première gelée' };
    }
    case 'sansgel': {
      const w = futur.slice(0, 14).filter((x) => x.tmin + off > 0);
      const j = w.find(sec) ?? w[0];
      return j
        ? { ok: true, why: sec(j) ? 'jour sec, sans gel' : 'jour sans gel, mais pluie prévue', jour: j.d }
        : { ok: false, why: 'gel prévu tous les jours' };
    }
    case 'doux_sec': {
      const j = futur.slice(0, 14).find((x) => x.tmin + off > 0 && x.tmax > v && sec(x));
      return j ? { ok: true, why: `sec et plus de ${seuil(v)}`, jour: j.d } : { ok: false, why: `pas de jour sec à plus de ${seuil(v)} en vue` };
    }
    case 'pluie_doux': {
      const w = fenetre(10, (x) => !sec(x) && x.tmin + off >= v);
      return w ? { ok: true, why: 'pluie et douceur : conditions favorables à la maladie', jour: w[0].d } : { ok: false, why: "pas d'épisode doux et pluvieux" };
    }
    case 'tmax_ge': {
      const j = futur.slice(0, 10).find((x) => x.tmax >= v);
      return j ? { ok: true, why: `plus de ${seuil(v)} prévus`, jour: j.d } : { ok: false, why: 'températures encore basses' };
    }
    case 'sec_chaud': {
      // Pluie tombée depuis 7 jours + pluie des 3 prochains jours.
      const w = jours.filter((x) => x.d >= ajouterJours(auj, -7) && x.d < ajouterJours(auj, 3));
      const pluie = w.reduce((a, x) => a + (x.pluie ?? 0), 0);
      const chaud = futur.slice(0, 7).some((x) => x.tmax >= v);
      return chaud && pluie < 10
        ? { ok: true, why: `chaleur et seulement ${Math.round(pluie)} mm de pluie sur 10 jours`, jour: auj }
        : { ok: false, why: chaud ? `${Math.round(pluie)} mm de pluie : suffisant` : `moins de ${seuil(v)} prévus` };
    }
    default:
      return { ok: false, why: `déclencheur inconnu : ${k}` };
  }
}

export function quand(e, auj) {
  if (!e.jour) return '';
  const n = ecartJours(auj, e.jour);
  if (e.avant) return n <= 0 ? "Aujourd'hui, urgent" : n === 1 ? 'Avant demain' : `Avant ${dateCourte(e.jour)}`;
  return n <= 0 ? "Dès aujourd'hui" : n === 1 ? 'Dès demain' : `Dès ${dateCourte(e.jour)}`;
}

// statut : faire | attente | interdit | fait
export function planifier(regles, ctx) {
  const { auj, jours, faits, offsets, reports } = ctx;
  const m = Number(auj.slice(5, 7));
  const res = [];
  for (const regle of regles) {
    const cibles = ciblesDe(regle, ctx);
    if (!cibles.length) continue;
    if (!regle.mois.includes(m)) {
      if (regle.interdit?.includes(m)) res.push({ regle, cibles, restantes: cibles, statut: 'interdit', why: '', quand: '' });
      continue;
    }
    const restantes = cibles.filter((c) => !estFaite(regle, c, faits, auj));
    if (!restantes.length) {
      res.push({ regle, cibles, restantes, statut: 'fait', why: '', quand: '' });
      continue;
    }
    if (regle.des && m === Number(regle.des.slice(0, 2)) && auj.slice(5) < regle.des) {
      res.push({ regle, cibles, restantes, statut: 'attente', why: `à partir du ${dateLongue(auj.slice(0, 5) + regle.des)}`, quand: '' });
      continue;
    }
    const e = evaluer(regle.decl, jours, auj, decalage(restantes, offsets));
    const report = reports[regle.id];
    // Un report ne masque jamais une protection contre le froid devenue urgente.
    if (report > auj && !(e.ok && e.avant)) {
      res.push({ regle, cibles, restantes, statut: 'attente', reporte: true, why: `reporté au ${dateLongue(report)}`, quand: '' });
      continue;
    }
    res.push({ regle, cibles, restantes, statut: e.ok ? 'faire' : 'attente', why: e.why, quand: quand(e, auj), urgent: !!(e.ok && e.avant), jour: e.jour });
  }
  // Urgences d'abord, puis par date possible ; sans date, en dernier.
  return res.sort((a, b) => (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0) || (a.jour ?? '9').localeCompare(b.jour ?? '9'));
}

export function surveiller(parasites, ctx) {
  const m = Number(ctx.auj.slice(5, 7));
  return parasites.flatMap((p) => {
    if (p.fond || !p.mois.includes(m)) return [];
    const cibles = ciblesDe(p, ctx);
    if (!cibles.length) return [];
    if (!p.decl) return [{ p, cibles, why: 'période à risque', quand: '' }];
    const e = evaluer(p.decl, ctx.jours, ctx.auj, decalage(cibles, ctx.offsets));
    return e.ok ? [{ p, cibles, why: e.why, quand: quand(e, ctx.auj) }] : [];
  });
}

export function prochainGel(jours, auj, offsets) {
  const off = Math.min(0, ...Object.values(offsets).map((v) => Number(v) || 0));
  const j = jours.find((x) => x.d >= auj && x.d < ajouterJours(auj, 7) && x.tmin != null && x.tmin + off <= 0);
  return j ? { jour: j.d, tmin: j.tmin + off } : null;
}

// Cibles regroupées pour l'écran : le texte, et la plante à dessiner.
export function groupesDe(cibles) {
  const plante = (c) => (c.arbre ? { nom: c.arbre.espece, variete: c.arbre.variete } : { nom: c.cle.startsWith('p:') ? c.label : '' });
  const labels = new Set(cibles.map((c) => c.label));
  // Une longue liste d'agrumes se dit en deux mots.
  if (cibles.length > 3 && cibles.every((c) => AGRUMES.includes(c.arbre?.espece))) return [{ texte: `${cibles.length} agrumes en pot`, nom: TOUS_AGRUMES }];
  if (cibles.length <= 3 && labels.size === cibles.length) return cibles.map((c) => ({ texte: c.label, ...plante(c) }));
  const n = new Map();
  for (const c of cibles) {
    const nom = c.arbre ? nomCourt(c.arbre.espece) : c.label;
    n.set(nom, { q: (n.get(nom)?.q ?? 0) + 1, nom: plante(c).nom });
  }
  return [...n].sort((a, b) => b[1].q - a[1].q).map(([mot, { q, nom }]) => ({ texte: q > 1 ? `${q} ${mot.toLowerCase()}s` : mot, nom }));
}
export const resumeCibles = (cibles) => groupesDe(cibles).map((g) => g.texte).join(', ');

// Largeur de chaque côté d'une zone du plan, en arbres : au plus « total » de
// front, pour le moins de rangées possible.
export function repartir(nombres, total = 6) {
  let mieux = null;
  const essayer = (P, reste) => {
    if (P.length === nombres.length) {
      const rangs = Math.max(...P.map((k, i) => (nombres[i] ? Math.ceil(nombres[i] / k) : 0)));
      const pris = total - reste;
      if (!mieux || rangs < mieux.rangs || (rangs === mieux.rangs && pris < mieux.pris)) mieux = { rangs, pris, P };
      return;
    }
    if (!nombres[P.length]) return essayer([...P, 0], reste);
    for (let k = 1; k <= reste; k++) essayer([...P, k], reste - k);
  };
  essayer([], total);
  return mieux.P;
}
