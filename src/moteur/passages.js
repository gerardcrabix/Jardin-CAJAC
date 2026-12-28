// Passages du jardinier : notes du journal de type « jardinier », avec un
// nombre d'heures ; « prevu » tant que tu n'as pas confirmé sa venue, puis
// « absent » s'il n'est pas venu. Elles suivent ainsi la synchronisation et la sauvegarde.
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
// Les absences sont dans « lignes », jamais dans les totaux ; les prévisions à part.
export function recapituler(journal) {
  const L = journal.filter((j) => j.type === JARDINIER && !j.prevu).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const groupes = (P, n) => [...new Set(P.map((j) => j.date.slice(0, n)))].map((cle) => {
    const lignes = P.filter((j) => j.date.startsWith(cle));
    const passages = lignes.filter((j) => !j.absent);
    return { cle, lignes, passages, heures: somme(passages), du: somme(passages.filter((j) => !j.paye)) };
  });
  return groupes(L, 4).map((an) => ({ ...an, mois: groupes(an.lignes, 7) }));
}
export const prevus = (journal) => journal.filter((j) => j.type === JARDINIER && j.prevu).sort((a, b) => a.date.localeCompare(b.date));
export const direPassages = (n) => `${n} passage${n > 1 ? 's' : ''}`;

// Mois après mois, sans trou : un an avant et un an après au moins, plus loin
// s'il y a des passages. « jours » : passages prévus, dont les heures sont inconnues.
export function chronologie(journal, auj) {
  const rang = (d) => Number(d.slice(0, 4)) * 12 + Number(d.slice(5, 7)) - 1;
  const [faits, P] = [recapituler(journal).flatMap((a) => a.mois), prevus(journal)];
  const R = [...faits.map((m) => rang(m.cle)), ...P.map((j) => rang(j.date))];
  const debut = Math.min(rang(auj) - 12, ...R);
  const fin = Math.max(rang(auj) + 12, ...R);
  return Array.from({ length: fin - debut + 1 }, (_, i) => {
    const r = debut + i;
    const cle = `${Math.floor(r / 12)}-${String((r % 12) + 1).padStart(2, '0')}`;
    const m = faits.find((x) => x.cle === cle);
    return { cle, heures: m?.heures ?? 0, du: m?.du ?? 0, jours: P.filter((j) => j.date.startsWith(cle)).length };
  });
}

// Le classeur Excel : tous les passages, puis le total de chaque mois.
export function exporterPassages(journal) {
  const annees = recapituler(journal).reverse();
  const h = (v, s = S.heures) => [Math.round(v * 100) / 100, s];
  const tete = (...T) => T.map((t) => [t, S.titre]);
  const passages = [...annees.flatMap((a) => a.lignes.toReversed()), ...prevus(journal)];
  const etat = (j) => (j.prevu ? 'Prévu' : j.absent ? 'Pas venu' : j.paye ? ['Payé', S.paye] : ['À payer', S.du]);
  const total = (nom, L, ...autres) => [[nom, S.total], ...autres, ...[somme(L), somme(L.filter((j) => j.paye)), somme(L.filter((j) => !j.paye))].map((v) => h(v, S.totalHeures))];
  return classeur([
    { nom: 'Passages', largeurs: [13, 12, 10, 40, 11], lignes: [
      tete('Date', 'Jour', 'Heures', 'Travail', 'État'),
      ...passages.map((j) => [[jourExcel(j.date), S.date], versDate(j.date).toLocaleDateString('fr-FR', { weekday: 'long' }), j.heures ? h(j.heures) : '', j.texte, etat(j)]),
    ] },
    { nom: 'Par mois', largeurs: [18, 11, 11, 15, 16], lignes: [
      tete('Mois', 'Passages', 'Heures', 'Heures payées', 'Heures à payer'),
      ...annees.flatMap((a) => [
        ...a.mois.filter((m) => m.passages.length).toReversed().map((m) => [`${MOIS[Number(m.cle.slice(5)) - 1]} ${a.cle}`, m.passages.length, h(m.heures), h(m.heures - m.du), h(m.du)]),
        total(`Total ${a.cle}`, a.passages, [a.passages.length, S.total]),
      ]),
    ] },
  ]);
}
