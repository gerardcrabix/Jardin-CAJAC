// Passages du jardinier : notes du journal de type « jardinier », avec un
// nombre d'heures. Elles suivent ainsi la synchronisation et la sauvegarde.
import { S, classeur, jourExcel } from './classeur.js';
import { MOIS, versDate } from './dates.js';

export const JARDINIER = 'jardinier';

// « 3,5 », « 3h30 », « 3 h 30 », « 45 min » ou « 3 » ; null si illisible.
export function lireHeures(saisie) {
  const s = String(saisie).trim().toLowerCase();
  const d = /^(\d{1,2})(?:[.,](\d{1,2}))?\s*h?$/.exec(s);
  const hm = /^(\d{1,2})\s*[h:]\s*([0-5]\d)$/.exec(s);
  const m = /^(\d{1,3})\s*min$/.exec(s);
  const h = d ? Number(`${d[1]}.${d[2] ?? 0}`) : hm ? Number(hm[1]) + Number(hm[2]) / 60 : m ? Number(m[1]) / 60 : 0;
  return h > 0 && h <= 24 ? h : null;
}

// Au plus proche de la minute : 3.5 donne « 3 h 30 ».
export function direHeures(h) {
  const min = Math.round(h * 60);
  if (!min) return '0 h';
  const [e, r] = [Math.floor(min / 60), min % 60];
  return !e ? `${r} min` : r ? `${e} h ${String(r).padStart(2, '0')}` : `${e} h`;
}

const somme = (L) => L.reduce((t, j) => t + Math.round(j.heures * 60), 0) / 60;

// Années puis mois, du plus récent au plus ancien. « du » : heures à payer.
export function recapituler(journal) {
  const L = journal.filter((j) => j.type === JARDINIER).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const groupes = (P, n) => [...new Set(P.map((j) => j.date.slice(0, n)))].map((cle) => {
    const passages = P.filter((j) => j.date.startsWith(cle));
    return { cle, passages, heures: somme(passages), du: somme(passages.filter((j) => !j.paye)) };
  });
  return groupes(L, 4).map((an) => ({ ...an, mois: groupes(an.passages, 7) }));
}
export const direPassages = (n) => `${n} passage${n > 1 ? 's' : ''}`;

// Le classeur Excel : tous les passages, puis le total de chaque mois.
export function exporterPassages(journal) {
  const annees = recapituler(journal).reverse();
  const h = (v, s = S.heures) => [Math.round(v * 100) / 100, s];
  const tete = (...T) => T.map((t) => [t, S.titre]);
  const passages = annees.flatMap((a) => a.passages.toReversed());
  const total = (nom, L, ...autres) => [[nom, S.total], ...autres, ...[somme(L), somme(L.filter((j) => j.paye)), somme(L.filter((j) => !j.paye))].map((v) => h(v, S.totalHeures))];
  return classeur([
    { nom: 'Passages', largeurs: [13, 12, 10, 40, 11], lignes: [
      tete('Date', 'Jour', 'Heures', 'Travail fait', 'Paiement'),
      ...passages.map((j) => [[jourExcel(j.date), S.date], versDate(j.date).toLocaleDateString('fr-FR', { weekday: 'long' }), h(j.heures), j.texte, j.paye ? ['Payé', S.paye] : ['À payer', S.du]]),
    ] },
    { nom: 'Par mois', largeurs: [18, 11, 11, 15, 16], lignes: [
      tete('Mois', 'Passages', 'Heures', 'Heures payées', 'Heures à payer'),
      ...annees.flatMap((a) => [
        ...a.mois.toReversed().map((m) => [`${MOIS[Number(m.cle.slice(5)) - 1]} ${a.cle}`, m.passages.length, h(m.heures), h(m.heures - m.du), h(m.du)]),
        total(`Total ${a.cle}`, a.passages, [a.passages.length, S.total]),
      ]),
    ] },
  ]);
}
