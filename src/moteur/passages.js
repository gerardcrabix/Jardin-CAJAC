// Passages du jardinier : notes du journal de type « jardinier », avec un
// nombre d'heures. Elles suivent ainsi la synchronisation et la sauvegarde.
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
  const [e, r] = [Math.floor(min / 60), min % 60];
  return !e ? `${r} min` : r ? `${e} h ${String(r).padStart(2, '0')}` : `${e} h`;
}

const somme = (L) => L.reduce((t, j) => t + Math.round(j.heures * 60), 0) / 60;

// Années puis mois, du plus récent au plus ancien.
export function recapituler(journal) {
  const L = journal.filter((j) => j.type === JARDINIER).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const groupes = (P, n) => [...new Set(P.map((j) => j.date.slice(0, n)))].map((cle) => {
    const passages = P.filter((j) => j.date.startsWith(cle));
    return { cle, passages, heures: somme(passages) };
  });
  return groupes(L, 4).map((an) => ({ ...an, mois: groupes(an.passages, 7) }));
}
export const direPassages = (n) => `${n} passage${n > 1 ? 's' : ''}`;
