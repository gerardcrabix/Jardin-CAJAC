// Stockage local (IndexedDB). « synchro » retient ce qui doit partir vers la
// copie en ligne : elle est écrite dans la même transaction que la donnée.
import { openDB } from 'idb';
import { ARBRES_INITIAUX, HAIES_AJOUTEES, POTS_AJOUTES, PLANTES_INITIALES, PLANTES_AJOUTEES, FAITS_INITIAUX } from './inventaire.js';

const STORES = ['arbres', 'faits', 'journal', 'taches'];

const REGLAGES = ['plantes', 'offsets', 'reports', 'lieu', 'planches'];
const marquer = async (tx, store, id) => {
  const s = tx.objectStore('synchro');
  const cle = `${store}/${id}`;
  await s.put({ ...(await s.get(cle)), cle, store, id, attente: nouvelId() });
};

const ouvrir = openDB('cajac-jardin', 6, {
  async upgrade(db, ancienne, _nouvelle, tx) {
    if (ancienne < 3) {
      db.createObjectStore('synchro', { keyPath: 'cle' });
      db.createObjectStore('fiches', { keyPath: 'id' });
    }
    if (ancienne) {
      if (ancienne < 4) {
        const kv = tx.objectStore('kv');
        const plantes = (await kv.get('plantes')) ?? [];
        await kv.put([...new Set([...plantes, ...(ancienne === 1 ? PLANTES_AJOUTEES : ['Pelouse'])])], 'plantes');
      }
      // Non marqués pour l'envoi : chaque appareil crée les mêmes, et une
      // version déjà complétée ailleurs ne doit pas être écrasée.
      const s = tx.objectStore('arbres');
      for (const a of [...(ancienne < 4 ? HAIES_AJOUTEES : []), ...POTS_AJOUTES.filter((a) => ancienne < 5 || a.id === 9108 || a.id === 9109)]) if (!(await s.get(a.id))) await s.put(a);
      // La version 5 croyait le palmier à planter : il a plus de 20 ans.
      const palmier = await s.get(9111);
      if (palmier?.aPlanter && palmier.zone === 'à préciser') await s.put(POTS_AJOUTES.find((a) => a.id === 9111));
      if (ancienne < 3) return marquerModifs(tx);
      return ancienne < 4 ? marquer(tx, 'kv', 'plantes') : undefined;
    }
    for (const s of STORES) db.createObjectStore(s, { keyPath: 'id' });
    db.createObjectStore('kv');
    // Amorçage dans la transaction de création : une seule fois, tout ou rien.
    [...ARBRES_INITIAUX, ...HAIES_AJOUTEES, ...POTS_AJOUTES].forEach((a) => tx.objectStore('arbres').put(a));
    FAITS_INITIAUX.forEach((f) => tx.objectStore('faits').put({ ...f, id: `repris-${f.regleId}` }));
    tx.objectStore('kv').put([...PLANTES_INITIALES, ...PLANTES_AJOUTEES], 'plantes');
  },
});

// Appareil déjà utilisé : tout ce qui diffère du jardin de départ doit partir.
async function marquerModifs(tx) {
  const depart = {
    arbres: [...ARBRES_INITIAUX, ...HAIES_AJOUTEES, ...POTS_AJOUTES],
    faits: FAITS_INITIAUX.map((f) => ({ ...f, id: `repris-${f.regleId}` })),
    journal: [],
    taches: [],
  };
  for (const s of STORES) {
    const ici = new Map((await tx.objectStore(s).getAll()).map((o) => [o.id, o]));
    const avant = new Map(depart[s].map((o) => [o.id, o]));
    for (const id of new Set([...ici.keys(), ...avant.keys()])) if (!ici.has(id) || JSON.stringify(ici.get(id)) !== JSON.stringify(avant.get(id))) await marquer(tx, s, id);
  }
  for (const k of REGLAGES) {
    const v = await tx.objectStore('kv').get(k);
    if (v !== undefined && !(k === 'plantes' && JSON.stringify(v) === JSON.stringify([...PLANTES_INITIALES, ...PLANTES_AJOUTEES]))) await marquer(tx, 'kv', k);
  }
}

export const nouvelId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export async function toutLire() {
  const db = await ouvrir;
  const [arbres, faits, journal, taches, plantes, offsets, reports, lieu, planches, meteo, sauvegardeLe, nuageLe, fichesLe, synchro] = await Promise.all([
    ...STORES.map((s) => db.getAll(s)),
    ...['plantes', 'offsets', 'reports', 'lieu', 'planches', 'meteo', 'sauvegardeLe', 'nuageLe', 'fichesCurseur'].map((k) => db.get('kv', k)),
    db.getAll('synchro'),
  ]);
  return { arbres, faits, journal, taches, plantes: plantes ?? [], offsets: offsets ?? {}, reports: reports ?? {}, lieu, planches: planches ?? [], meteo, sauvegardeLe, nuageLe, fichesLe, nbAttente: synchro.filter((x) => x.attente).length };
}

export async function ecrire(store, ...objets) {
  const tx = (await ouvrir).transaction([store, 'synchro'], 'readwrite');
  for (const o of objets) {
    tx.objectStore(store).put(o);
    await marquer(tx, store, o.id);
  }
  await tx.done;
}
export async function effacer(store, ...ids) {
  const tx = (await ouvrir).transaction([store, 'synchro'], 'readwrite');
  for (const i of ids) {
    tx.objectStore(store).delete(i);
    await marquer(tx, store, i);
  }
  await tx.done;
}
export async function regler(cle, valeur) {
  const tx = (await ouvrir).transaction(['kv', 'synchro'], 'readwrite');
  tx.objectStore('kv').put(valeur, cle);
  if (REGLAGES.includes(cle)) await marquer(tx, 'kv', cle);
  await tx.done;
}
export const lireCle = async (cle) => (await ouvrir).get('kv', cle);

// --- Échanges avec la copie en ligne (nuage.js) ---
const idLocal = (store, id) => (store === 'arbres' ? Number(id) : id);

// Base en ligne encore vide : cet appareil envoie tout.
export async function toutEnvoyer() {
  const tx = (await ouvrir).transaction([...STORES, 'kv', 'synchro'], 'readwrite');
  for (const s of STORES) for (const id of await tx.objectStore(s).getAllKeys()) await marquer(tx, s, id);
  for (const k of REGLAGES) if ((await tx.objectStore('kv').get(k)) !== undefined) await marquer(tx, 'kv', k);
  tx.objectStore('kv').put('1970-01-02T00:00:00Z', 'nuageCurseur');
  await tx.done;
}

// Ce que l'app a créé elle-même (buis, pots) n'est pas marqué à la création.
// Après une réception complète, ce qui n'a aucune trace n'est pas en ligne.
export async function marquerManquants() {
  const tx = (await ouvrir).transaction([...STORES, 'kv', 'synchro'], 'readwrite');
  const connus = new Set(await tx.objectStore('synchro').getAllKeys());
  for (const s of STORES) for (const id of await tx.objectStore(s).getAllKeys()) if (!connus.has(`${s}/${id}`)) await marquer(tx, s, id);
  for (const k of REGLAGES) if (!connus.has(`kv/${k}`) && (await tx.objectStore('kv').get(k)) !== undefined) await marquer(tx, 'kv', k);
  await tx.done;
}

// Les clés de tout ce qui doit se trouver en ligne.
export async function clesDuJardin() {
  const d = await toutLire();
  const db = await ouvrir;
  const reglages = await Promise.all(REGLAGES.map(async (k) => ((await db.get('kv', k)) === undefined ? [] : [`kv/${k}`])));
  return [...STORES.flatMap((s) => d[s].map((o) => `${s}/${o.id}`)), ...reglages.flat()];
}

export async function enAttente() {
  const db = await ouvrir;
  const L = (await db.getAll('synchro')).filter((x) => x.attente);
  return Promise.all(L.map(async (x) => ({ ...x, objet: await db.get(x.store, x.id) })));
}

// Un changement fait pendant l'envoi a un autre numéro : il reste en attente.
export async function envoyes(lot, versions) {
  const tx = (await ouvrir).transaction('synchro', 'readwrite');
  for (const { cle, store, id, attente } of lot) {
    const x = await tx.store.get(cle);
    if (!versions.has(cle)) continue;
    await tx.store.put({ cle, store, id, version: versions.get(cle), ...(x.attente === attente ? {} : { attente: x.attente }) });
  }
  await tx.done;
}

export async function nonRecues(lignes) {
  const deja = new Map((await (await ouvrir).getAll('synchro')).map((x) => [x.cle, x]));
  return lignes.filter((l) => {
    const x = deja.get(`${l.magasin}/${l.id}`);
    return !x?.attente && x?.version !== l.modifie_le;
  });
}

// Ce qui a été modifié ici et pas encore envoyé n'est jamais écrasé.
export async function recevoir(lignes, curseur) {
  const tx = (await ouvrir).transaction([...STORES, 'kv', 'synchro'], 'readwrite');
  for (const l of lignes) {
    const cle = `${l.magasin}/${l.id}`;
    if ((await tx.objectStore('synchro').get(cle))?.attente) continue;
    const id = idLocal(l.magasin, l.id);
    const s = tx.objectStore(l.magasin);
    if (l.supprime) s.delete(id);
    else if (l.magasin === 'kv') s.put(l.contenu, id);
    else s.put(l.contenu);
    tx.objectStore('synchro').put({ cle, store: l.magasin, id, version: l.modifie_le });
  }
  if (curseur) tx.objectStore('kv').put(curseur, 'nuageCurseur');
  await tx.done;
}

export async function recevoirFiches(fiches, documents, curseur) {
  const tx = (await ouvrir).transaction(['fiches', 'kv'], 'readwrite');
  fiches.forEach((f) => tx.objectStore('fiches').put(f));
  tx.objectStore('kv').put(documents.map(({ id, titre, auteur, annee }) => ({ id, titre, auteur, annee })), 'documents');
  tx.objectStore('kv').put(curseur, 'fichesCurseur');
  await tx.done;
}
export const lireFiche = async (id) => (await ouvrir).get('fiches', id);
export async function lireBiblio() {
  const db = await ouvrir;
  return { fiches: await db.getAll('fiches'), documents: (await db.get('kv', 'documents')) ?? [] };
}

// Images des livres. La liste « planches » dit quelle image va avec quelle
// fiche ; chaque image est gardée ici sous son nom de fichier.
// En octets : WebKit peut refuser un Blob dans la base.
export async function lireImage(fichier) {
  const x = await (await ouvrir).get('kv', `planche/${fichier}`);
  return x && new Blob([x.octets], { type: x.type });
}
export async function garderImage(fichier, blob) {
  const x = { type: blob.type, octets: await blob.arrayBuffer() };
  await (await ouvrir).put('kv', x, `planche/${fichier}`);
}
export async function imagesATirer() {
  const db = await ouvrir;
  const voulues = new Set(((await db.get('kv', 'planches')) ?? []).map((p) => p.fichier));
  for (const cle of await db.getAllKeys('kv')) if (cle.startsWith('planche/') && !voulues.delete(cle.slice(8))) await db.delete('kv', cle);
  return [...voulues];
}
export function lirePlanches(L) {
  if (!Array.isArray(L) || L.some((p) => !/^[a-z0-9-]{2,60}$/.test(p?.id) || !p.titre || !p.source || typeof p.fiches !== 'object')) throw new Error('images illisibles dans ce fichier');
  return L.filter((p) => p.image).map(({ image, ...p }) => ({ ...p, blob: versBlob(image) }));
}

const versDataURL = (blob) =>
  new Promise((ok, ko) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = () => ko(r.error);
    r.readAsDataURL(blob);
  });

function versBlob(dataURL) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(dataURL);
  if (!m) throw new Error('image illisible dans ce fichier');
  return new Blob([Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0))], { type: m[1] });
}

// « savoir » : livres, fiches et conseils, ajoutés tels quels au fichier.
export async function exporter(savoir) {
  const { meteo: _m, sauvegardeLe: _s, nuageLe: _n, fichesLe: _f, nbAttente: _a, ...d } = await toutLire();
  d.journal = await Promise.all(d.journal.map(async (j) => (j.photo ? { ...j, photo: await versDataURL(j.photo) } : j)));
  d.planches = await Promise.all(d.planches.map(async ({ fichier, ...p }) => {
    const blob = await lireImage(fichier);
    return blob ? { ...p, image: await versDataURL(blob) } : p;
  }));
  return JSON.stringify({ app: 'cajac-jardin', version: 1, exporteLe: new Date().toISOString(), ...d, ...savoir });
}

// Valide et décode sans rien écrire : un mauvais fichier ne touche pas aux données.
export function lireSauvegarde(texte) {
  let d;
  try {
    d = JSON.parse(texte);
  } catch {
    throw new Error("ce fichier n'est pas une sauvegarde CAJAC-Jardin");
  }
  if (d?.app !== 'cajac-jardin' || d.version !== 1) throw new Error("ce fichier n'est pas une sauvegarde CAJAC-Jardin");
  for (const s of STORES) {
    if (!Array.isArray(d[s]) || d[s].some((o) => o?.id == null)) throw new Error(`sauvegarde incomplète (${s})`);
  }
  if (d.arbres.some((a) => typeof a.espece !== 'string' || typeof a.position !== 'string' || typeof a.zone !== 'string')) throw new Error('sauvegarde incomplète (arbres)');
  if (!Array.isArray(d.plantes)) throw new Error('sauvegarde incomplète (plantes)');
  d.journal = d.journal.map((j) => (j.photo ? { ...j, photo: versBlob(j.photo) } : j));
  return d;
}

export async function restaurer(d) {
  const tx = (await ouvrir).transaction([...STORES, 'kv', 'synchro'], 'readwrite');
  for (const s of STORES) {
    const ids = new Set([...(await tx.objectStore(s).getAllKeys()), ...d[s].map((o) => o.id)]);
    for (const id of ids) await marquer(tx, s, id);
    tx.objectStore(s).clear();
    d[s].forEach((o) => tx.objectStore(s).put(o));
  }
  for (const k of REGLAGES) {
    // Les images reviennent par « Importer des fiches ».
    if (d[k] == null || k === 'planches') continue;
    tx.objectStore('kv').put(d[k], k);
    await marquer(tx, 'kv', k);
  }
  await tx.done;
}
