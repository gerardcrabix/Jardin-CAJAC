// Recherche dans les conseils tirés des livres. Fonctions pures.
import { REGLES } from '../donnees/regles.js';

export const sansAccent = (s) => s.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const mots = (s) => sansAccent(s).split(/[^a-z0-9]+/).filter(Boolean);
// « bouture », « boutures » et « bouturage » ont le même radical.
const radical = (m) => {
  const x = m.replace(/[sx]$/, '');
  const y = x.replace(/(age|ement|er|ee|e)$/, '');
  return y.length >= 4 ? y : x;
};

// Un même végétal porte plusieurs noms dans les livres.
const MEMES = {
  abricot: 'abricotier', amande: 'amandier', cassis: 'cassissier', mirabellier: 'prunier', quetschier: 'prunier', pluot: 'prunier', 'prunier reine claude': 'prunier',
  plaqueminier: 'kaki', myrtille: 'myrtillier', 'groseillier a grappe': 'groseillier', 'groseillier a maquereau': 'groseillier',
  tulipe: 'tulipe', camelia: 'camelia', citronnier: 'agrume', oranger: 'agrume', 'citron caviar': 'agrume', bergamotier: 'agrume', kumquat: 'agrume', calamondin: 'agrume',
  clementinier: 'agrume', mandarinier: 'agrume', pamplemoussier: 'agrume', limettier: 'agrume', cedratier: 'agrume', 'cerisier acide': 'cerisier',
  'rosier grimpant': 'rosier', 'rosier tige': 'rosier', 'courge courgette patisson': 'courgette',
  'sauge officinale': 'sauge', 'verveine citronnee': 'verveine citronnelle',
};
export function cleDe(plante) {
  const k = mots(plante.replace(/\s*\(.*\)$/, '')).map((m) => (m.length > 3 ? m.replace(/[sx]$/, '') : m)).join(' ');
  return MEMES[k] ?? k;
}
const GENERIQUES = new Set(['toute plante', 'toute bouture', 'fruitier', 'fruitier a noyau', 'arbre', 'verger', 'potager', 'legume', 'compost', 'aromatique', 'semis', 'jeune plant', 'pot', 'plante en pot', 'terre libre', 'veranda', 'engrais vert', 'tout le jardin']);

// Les gestes des livres, rangés en huit thèmes.
export const THEMES = [
  { id: 'maladies', nom: 'Maladies et nuisibles', aide: 'insectes, champignons, diagnostic', icone: 'nuisible', gestes: ['Maladies et ravageurs', 'Diagnostic'] },
  { id: 'taille', nom: 'Tailler', aide: 'coupe, forme, rajeunissement', icone: 'taille', gestes: ['Taille'] },
  { id: 'entretien', nom: 'Arroser et entretenir', aide: 'eau, engrais, sol, compost', icone: 'eau', gestes: ['Arrosage', 'Soins et engrais', 'Sol et compost', 'Substrat', 'Entretien'] },
  { id: 'abri', nom: 'Protéger', aide: 'gel, vent, oiseaux', icone: 'abri', gestes: ['Protection'] },
  { id: 'plantation', nom: 'Planter et rempoter', aide: 'trou, distance, pot, substrat', icone: 'plantation', gestes: ['Plantation', 'Rempotage'] },
  { id: 'recolte', nom: 'Récolter et conserver', aide: 'cueillette, stockage', icone: 'recolte', gestes: ['Récolte et conservation'] },
  { id: 'multiplier', nom: 'Multiplier', aide: 'semis, bouture, greffe, division', icone: 'multiplier', gestes: ['Semis', 'Bouturage', 'Division', 'Greffe', 'Marcottage', 'Rejets', 'Récolte de graines', 'Porte-greffe'] },
  { id: 'mensuel', nom: 'Mois par mois', aide: 'travaux du mois', icone: 'calendrier', gestes: ['Calendrier'] },
];
// Un geste encore inconnu va avec l'entretien : aucune fiche ne disparaît.
export const themeDe = (geste) => THEMES.find((t) => t.gestes.includes(geste)) ?? THEMES[2];
const estGeneral = (f) => !f.cles.length || f.cles.some((k) => GENERIQUES.has(k));

// Ajoute à la bibliothèque de l'app les fiches détaillées reçues de la base.
export function fusionner(locale, distante) {
  if (!distante.fiches.length) return locale;
  const connus = new Set(locale.documents.map((d) => d.titre));
  const recues = new Map(distante.fiches.map((f) => [f.id, f]));
  const ids = new Set(locale.fiches.map((f) => f.id));
  return {
    documents: [...locale.documents, ...distante.documents.filter((d) => !connus.has(d.titre))],
    fiches: [...locale.fiches.map((f) => recues.get(f.id) ?? f), ...distante.fiches.filter((f) => !ids.has(f.id))],
  };
}

// Assemble le plan de l'app et la bibliothèque. Les conseils du plan gardent
// leur texte dans conseils.json ; la bibliothèque n'en a que le titre.
export function assembler({ documents, fiches }, conseils) {
  const rang = new Map(documents.map((d, i) => [d.titre, i]));
  return fiches.map((f) => {
    const c = f.distante ? null : conseils[f.id];
    const sources = c || f.distante
      ? (c ?? f).sources.map((s) => ({ ...s, doc: rang.get(s.titre) }))
      : f.sources.map(([doc, page, resume, article]) => ({ doc, titre: documents[doc].titre, url: documents[doc].url, page, resume, article }));
    const x = { ...f, ...c, sources, cles: [...new Set(f.plantes.map(cleDe))] };
    x.radTitre = mots(f.titre).map(radical);
    x.radSujet = mots(`${f.geste} ${f.plantes.join(' ')}`).map(radical);
    x.radCorps = [...new Set(mots(`${x.methode ?? ''} ${x.condition ?? ''} ${x.reconnaitre ?? ''} ${x.traiter ?? ''} ${(x.etapes ?? []).join(' ')}`).map(radical))];
    return x;
  });
}

// Livres et fiches au format d'un lot : le fichier exporté peut être réimporté
// avec « Importer des fiches ». « enLigne » l'emporte sur la copie de l'app.
export function versLot({ documents, fiches }, enLigne = { documents: [], fiches: [] }) {
  const livres = new Map(documents.map((d) => [d.titre, { ...d, id: d.id ?? mots(d.titre).join('-').slice(0, 80) }]));
  const D = new Map([...livres.values(), ...enLigne.documents].map((d) => [d.id, d]));
  const F = new Map(fiches.map(({ methode, sources, cles: _c, radTitre: _t, radSujet: _s, radCorps: _r, distante: _d, ...f }) => [
    f.id,
    { ...f, resume: methode, passages: sources.map(({ titre, page, article = '', resume, citation = '' }) => ({ document_id: livres.get(titre).id, page: String(page), article, resume, citation })) },
  ]));
  for (const f of enLigne.fiches) F.set(f.id, f);
  return { documents: [...D.values()], fiches: [...F.values()] };
}

export const clesDuJardin = (arbres, plantes) => new Set([...arbres.map((a) => a.espece), ...plantes].map(cleDe));
export const estAMoi = (f, miennes) => f.cles.some((k) => miennes.has(k));

// Mots cherchés d'abord dans le titre, le geste et la plante, puis dans le
// texte. À égalité : les plantes du jardin, puis le mois en cours.
export function chercher(fiches, { q = '', geste, plante, mois, doc, id }, { miennes, moisActuel }) {
  const R = mots(q).filter((m) => m.length > 2 || /\d/.test(m) || mots(q).length === 1).map(radical);
  const trouve = [];
  for (const f of fiches) {
    if (id && f.id !== id) continue;
    if (geste && f.geste !== geste) continue;
    if (plante === 'miennes' ? !estAMoi(f, miennes) && !estGeneral(f) : plante && !f.cles.includes(plante)) continue;
    if (mois && !f.mois.includes(mois)) continue;
    if (doc != null && !f.sources.some((s) => s.doc === doc)) continue;
    let texte = 0;
    const ok = R.every((r) => {
      if (f.radTitre.some((x) => x.startsWith(r))) return (texte += 12);
      if (f.radSujet.some((x) => x.startsWith(r))) return (texte += 10);
      return f.radCorps.some((x) => x.startsWith(r));
    });
    if (!ok) continue;
    trouve.push([f, texte + (estAMoi(f, miennes) ? 4 : estGeneral(f) ? 2 : 0) + (f.mois.includes(moisActuel) ? 1 : 0)]);
  }
  return trouve.sort((a, b) => b[1] - a[1]).map(([f]) => f);
}

// Interdictions du plan que ce conseil de taille contredit.
export function conflit(f) {
  const taille = f.geste === 'Taille' || (f.geste === 'Calendrier' && /taill|élagu/i.test(`${f.titre} ${f.methode}`));
  const res = [];
  if (!taille || /sans couper/i.test(f.titre)) return res;
  for (const r of REGLES) {
    if (r.id === f.id || r.type !== 'taille' || !r.interdit) continue;
    const especes = (r.especes ?? r.plantes ?? []).filter((e) => f.cles.includes(cleDe(e)));
    const mois = r.interdit.filter((m) => f.mois.includes(m)).sort((a, b) => a - b);
    if (especes.length && mois.length) res.push({ regle: r, especes, mois });
  }
  return res;
}

// Noms qui désignent un groupe et non une plante : à part dans le choix.
const GROUPES = new Set([...GENERIQUES, ...['Fleurs', 'Arbustes', 'Fruits à noyau', 'Plantes vivaces', "Plantes d'intérieur", 'Serre', 'Pépins', 'Salades', 'Pots', 'Thym ; fleurs rustiques', 'Vivaces et aromatiques rustiques : sauge'].map(cleDe)]);
const ordre = (a, b) => sansAccent(a.nom).localeCompare(sansAccent(b.nom));

// Toutes les plantes qui ont au moins une fiche, avec leur nombre de fiches.
// « noms » donne le nom affiché des plantes du jardin.
export function plantesDesFiches(fiches, noms) {
  const n = new Map();
  for (const f of fiches) {
    for (const p of f.plantes) if (!n.has(cleDe(p))) n.set(cleDe(p), { cle: cleDe(p), nom: noms.get(cleDe(p)) ?? p, n: 0 });
    for (const k of f.cles) n.get(k).n += 1;
  }
  const L = [...n.values()].sort(ordre);
  const reste = L.filter((p) => !noms.has(p.cle));
  return { miennes: L.filter((p) => noms.has(p.cle)), groupes: reste.filter((p) => GROUPES.has(p.cle)), autres: reste.filter((p) => !GROUPES.has(p.cle)) };
}
export const initiale = (nom) => sansAccent(nom)[0].toUpperCase();
