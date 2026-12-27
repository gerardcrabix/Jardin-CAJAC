// Stockage local (IndexedDB). Tout reste sur l'appareil.
import { openDB } from 'idb';
import { ARBRES_INITIAUX, PLANTES_INITIALES, PLANTES_AJOUTEES, FAITS_INITIAUX } from './inventaire.js';

const STORES = ['arbres', 'faits', 'journal', 'taches'];

const ouvrir = openDB('cajac-jardin', 2, {
  async upgrade(db, ancienne, _nouvelle, tx) {
    if (ancienne === 1) {
      const kv = tx.objectStore('kv');
      await kv.put([...new Set([...((await kv.get('plantes')) ?? []), ...PLANTES_AJOUTEES])], 'plantes');
      return;
    }
    for (const s of STORES) db.createObjectStore(s, { keyPath: 'id' });
    db.createObjectStore('kv');
    // Amorçage dans la transaction de création : une seule fois, tout ou rien.
    ARBRES_INITIAUX.forEach((a) => tx.objectStore('arbres').put(a));
    FAITS_INITIAUX.forEach((f) => tx.objectStore('faits').put({ ...f, id: `repris-${f.regleId}` }));
    tx.objectStore('kv').put([...PLANTES_INITIALES, ...PLANTES_AJOUTEES], 'plantes');
  },
});

export const nouvelId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export async function toutLire() {
  const db = await ouvrir;
  const [arbres, faits, journal, taches, plantes, offsets, reports, lieu, meteo, sauvegardeLe] = await Promise.all([
    ...STORES.map((s) => db.getAll(s)),
    ...['plantes', 'offsets', 'reports', 'lieu', 'meteo', 'sauvegardeLe'].map((k) => db.get('kv', k)),
  ]);
  return { arbres, faits, journal, taches, plantes: plantes ?? [], offsets: offsets ?? {}, reports: reports ?? {}, lieu, meteo, sauvegardeLe };
}

export async function ecrire(store, ...objets) {
  const tx = (await ouvrir).transaction(store, 'readwrite');
  objets.forEach((o) => tx.store.put(o));
  await tx.done;
}
export async function effacer(store, ...ids) {
  const tx = (await ouvrir).transaction(store, 'readwrite');
  ids.forEach((i) => tx.store.delete(i));
  await tx.done;
}
export const regler = async (cle, valeur) => (await ouvrir).put('kv', valeur, cle);

const versDataURL = (blob) =>
  new Promise((ok, ko) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = () => ko(r.error);
    r.readAsDataURL(blob);
  });

function versBlob(dataURL) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(dataURL);
  if (!m) throw new Error('photo illisible dans la sauvegarde');
  return new Blob([Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0))], { type: m[1] });
}

export async function exporter() {
  const { meteo: _m, sauvegardeLe: _s, ...d } = await toutLire();
  d.journal = await Promise.all(d.journal.map(async (j) => (j.photo ? { ...j, photo: await versDataURL(j.photo) } : j)));
  return JSON.stringify({ app: 'cajac-jardin', version: 1, exporteLe: new Date().toISOString(), ...d });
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
  const tx = (await ouvrir).transaction([...STORES, 'kv'], 'readwrite');
  for (const s of STORES) {
    tx.objectStore(s).clear();
    d[s].forEach((o) => tx.objectStore(s).put(o));
  }
  for (const k of ['plantes', 'offsets', 'reports', 'lieu']) if (d[k] != null) tx.objectStore('kv').put(d[k], k);
  await tx.done;
}
