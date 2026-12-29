// Copie en ligne (Supabase). Le téléphone reste la référence : l'app marche
// hors ligne, chaque changement attend dans « synchro » puis part ici.
// La clé publique peut être dans le code : sans compte membre, la base refuse
// tout. Ne jamais mettre ici une clé secrète (sb_secret_, service_role).
import * as base from './base.js';

const ADRESSE = import.meta.env.VITE_SUPABASE_URL ?? 'https://kgtjgxprsxkkqkwsqpon.supabase.co';
const CLE = 'sb_publishable_3IUN3Uiijy3Gm_oePch1uA_gBNkdhk4';
const SESSION = 'cajac-jardin-session';
const PHOTOS = 'jardin-photos';
const PAGE = 500;

let client;
async function ouvrir() {
  if (client) return client;
  const { createClient } = await import('@supabase/supabase-js');
  return (client ??= createClient(ADRESSE, CLE, { auth: { storageKey: SESSION, detectSessionInUrl: false } }));
}

const texte = (e) => {
  if (e.code === 'PGRST205' || e.code === '42P01') return "la base n'est pas prête : le fichier SQL n'a pas été exécuté";
  if (e.code === '42501') return "ce compte n'est pas autorisé";
  if (e.code === 'invalid_credentials') return 'e-mail ou mot de passe incorrect';
  if (e.code === 'email_not_confirmed') return "l'adresse e-mail n'est pas confirmée";
  if (/fetch|network|load failed/i.test(e.message)) return navigator.onLine ? 'base injoignable' : 'hors ligne';
  return e.message;
};
const lire = async (requete) => {
  const { data, error } = await requete;
  if (error) throw new Error(texte(error), { cause: error });
  return data;
};
async function pages(requete) {
  const tout = [];
  for (let i = 0; ; i += PAGE) {
    const L = await lire(requete().range(i, i + PAGE - 1));
    tout.push(...L);
    if (L.length < PAGE) return tout;
  }
}

export const connecte = () => {
  try {
    return !!localStorage.getItem(SESSION);
  } catch {
    return false;
  }
};
export async function compte() {
  const { data } = await (await ouvrir()).auth.getSession();
  return data.session?.user.email ?? '';
}
export async function connecter(email, password) {
  const c = await ouvrir();
  await lire(c.auth.signInWithPassword({ email, password }));
  try {
    const membre = await lire(c.from('jardin_membres').select('user_id'));
    if (!membre.length) throw new Error("ce compte existe, mais il n'est pas inscrit comme membre du jardin");
  } catch (e) {
    await deconnecter();
    throw e;
  }
}
export const deconnecter = async () => (await ouvrir()).auth.signOut({ scope: 'local' });

async function tirer(c) {
  const curseur = await base.lireCle('nuageCurseur');
  const lignes = await pages(() => {
    const q = c.from('jardin_objets').select('magasin,id,contenu,supprime,modifie_le').order('modifie_le').order('magasin').order('id');
    // Une minute de recouvrement : deux écritures simultanées peuvent arriver
    // dans le désordre. Les lignes déjà reçues sont reconnues à leur version.
    return curseur ? q.gte('modifie_le', new Date(Date.parse(curseur) - 6e4).toISOString()) : q;
  });
  if (!curseur && !lignes.length) {
    await base.toutEnvoyer();
    return 0;
  }
  const nouvelles = await base.nonRecues(lignes);
  for (const l of nouvelles) {
    if (l.magasin !== 'journal' || l.supprime || !l.contenu.photo) continue;
    const { photo, ...note } = l.contenu;
    const { data, error } = await c.storage.from(PHOTOS).download(photo);
    // Photo absente : elle a été remplacée ou effacée entre-temps. Toute autre
    // erreur arrête la réception, qui reprendra au même endroit.
    if (error && !/not.?found|404/i.test(`${error.message} ${error.status ?? ''} ${error.statusCode ?? ''}`)) {
      const { data: reste, error: e2 } = await c.storage.from(PHOTOS).list(note.id);
      if (e2 || reste.some((x) => `${note.id}/${x.name}` === photo)) throw new Error('photo non reçue');
    }
    l.contenu = data ? { ...note, photo: data } : note;
  }
  await base.recevoir(nouvelles, lignes.at(-1)?.modifie_le);
  return nouvelles.length;
}

async function pousser(c) {
  const attente = await base.enAttente();
  for (let i = 0; i < attente.length; i += 50) {
    const lot = attente.slice(i, i + 50);
    const photos = new Map();
    const lignes = [];
    for (const { store, id, objet } of lot) {
      let contenu = objet ?? null;
      if (store === 'journal' && objet?.photo) {
        const chemin = `${id}/${base.nouvelId()}`;
        await lire(c.storage.from(PHOTOS).upload(chemin, objet.photo, { contentType: objet.photo.type }));
        photos.set(id, chemin);
        contenu = { ...objet, photo: chemin };
      }
      lignes.push({ magasin: store, id: String(id), contenu, supprime: contenu == null });
    }
    const recus = await lire(c.from('jardin_objets').upsert(lignes, { onConflict: 'magasin,id' }).select('magasin,id,modifie_le'));
    await base.envoyes(lot, new Map(recus.map((r) => [`${r.magasin}/${r.id}`, r.modifie_le])));
    // Anciennes photos des notes modifiées ou effacées.
    for (const { store, id, version } of lot) {
      if (store !== 'journal' || !version) continue;
      const { data } = await c.storage.from(PHOTOS).list(id);
      const vieux = (data ?? []).map((x) => `${id}/${x.name}`).filter((x) => x !== photos.get(id));
      if (vieux.length) await c.storage.from(PHOTOS).remove(vieux);
    }
  }
}

const DETAILS = ['pourquoi', 'materiel', 'etapes', 'doses', 'erreurs', 'suivi', 'varietes'];

// Seules les fiches détaillées ou nouvelles sont gardées : les autres sont déjà
// dans l'app.
async function tirerFiches(c) {
  const curseur = await base.lireCle('fichesCurseur');
  const L = await pages(() => {
    const q = c.from('jardin_fiches').select('*,jardin_passages(document_id,page,article,resume,citation)').order('modifie_le').order('id');
    return curseur ? q.gt('modifie_le', curseur) : q;
  });
  if (!L.length) return 0;
  const [documents, { default: locale }] = await Promise.all([pages(() => c.from('jardin_documents').select('id,titre,auteur,annee').order('id')), import('./fiches.json')]);
  const titres = new Map(documents.map((d) => [d.id, d.titre]));
  const connues = new Set(locale.fiches.map((f) => f.id));
  const fiches = L.filter((f) => !connues.has(f.id) || DETAILS.some((k) => f[k].length)).map(({ jardin_passages: P, resume, modifie_le: _m, mois_interdits: _i, ...f }) => ({
    ...f,
    methode: resume,
    distante: true,
    sources: P.map(({ document_id, ...p }) => ({ ...p, titre: titres.get(document_id) })),
  }));
  await base.recevoirFiches(fiches, documents, L.at(-1).modifie_le);
  return fiches.length;
}

// Images des livres : même espace privé que les photos, dossier « planches ».
// Une image manquante sera redemandée à la prochaine synchronisation.
async function tirerImages(c) {
  for (const fichier of await base.imagesATirer()) {
    const { data } = await c.storage.from(PHOTOS).download(fichier);
    if (data) await base.garderImage(fichier, data);
  }
}
async function importerImages(c, L, progres) {
  const planches = new Map(((await base.lireCle('planches')) ?? []).map((p) => [p.id, p]));
  const vieux = [];
  for (const [i, { blob, ...p }] of L.entries()) {
    progres(`${i} images sur ${L.length}…`);
    const fichier = `planches/${p.id}-${base.nouvelId()}`;
    await lire(c.storage.from(PHOTOS).upload(fichier, blob, { contentType: blob.type }));
    await base.garderImage(fichier, blob);
    if (planches.has(p.id)) vieux.push(planches.get(p.id).fichier);
    planches.set(p.id, { ...p, fichier });
  }
  await base.regler('planches', [...planches.values()]);
  if (vieux.length) await c.storage.from(PHOTOS).remove(vieux);
}

let enCours;
// Une seule synchronisation à la fois.
export function synchroniser() {
  return (enCours ??= (async () => {
    const c = await ouvrir();
    const { data } = await c.auth.getSession();
    if (!data.session) throw new Error(connecte() ? 'base injoignable' : 'session expirée, reconnecte-toi');
    await tirer(c);
    await base.marquerManquants();
    await pousser(c);
    await tirerFiches(c);
    await tirerImages(c);
    await base.regler('nuageLe', Date.now());
  })()
    .catch((e) => {
      throw e.cause ? e : new Error(texte(e), { cause: e });
    })
    .finally(() => {
      enCours = undefined;
    }));
}

// Relit tout en ligne, pour l'export complet et le contrôle de la copie.
export async function toutRelire() {
  const c = await ouvrir();
  const [documents, fiches, objets] = await Promise.all([
    pages(() => c.from('jardin_documents').select('*').order('id')),
    pages(() => c.from('jardin_fiches').select('*,passages:jardin_passages(document_id,page,article,resume,citation)').order('id')),
    pages(() => c.from('jardin_objets').select('magasin,id').eq('supprime', false).order('magasin').order('id')),
  ]);
  const net = ({ modifie_le: _m, ...x }) => x;
  return { documents: documents.map(net), fiches: fiches.map(net), cles: new Set(objets.map((o) => `${o.magasin}/${o.id}`)) };
}

// Un lot peut citer un livre que la base n'a pas encore : on l'ajoute depuis la
// liste de l'app.
async function livresDuLot(c, lot) {
  const fournis = lot.documents ?? [];
  const cites = new Set(lot.fiches.flatMap((f) => f.passages.map((p) => p.document_id)));
  const [enLigne, { default: locale }] = await Promise.all([pages(() => c.from('jardin_documents').select('id').order('id')), import('./fiches.json')]);
  for (const { id } of [...fournis, ...enLigne]) cites.delete(id);
  const ajouts = locale.documents.filter((d) => cites.delete(d.id));
  if (cites.size) throw new Error(`livre inconnu : ${[...cites].join(', ')}. Importe d'abord le lot qui le décrit`);
  return [...fournis, ...ajouts];
}

// Lot préparé par Claude : fiches, envoyées par paquets de 100, et images.
export async function importerLot(json, progres) {
  let lot;
  try {
    lot = JSON.parse(json);
  } catch {
    throw new Error("ce fichier n'est pas un lot de fiches");
  }
  const images = base.lirePlanches(lot?.planches ?? []);
  if (images.length) lot.fiches ??= [];
  if (!Array.isArray(lot?.fiches) || !(lot.fiches.length || images.length) || lot.fiches.some((f) => !f?.id || !Array.isArray(f.passages))) throw new Error("ce fichier n'est pas un lot de fiches");
  const c = await ouvrir();
  const documents = lot.fiches.length ? await livresDuLot(c, lot) : [];
  for (let i = 0; i < lot.fiches.length; i += 100) {
    progres(`${i} fiches sur ${lot.fiches.length}…`);
    try {
      await lire(c.rpc('jardin_importer', { lot: { documents: i ? [] : documents, fiches: lot.fiches.slice(i, i + 100) } }));
    } catch (e) {
      throw new Error(`${e.message} (${i} fiches importées avant l'arrêt ; tu peux relancer le même fichier)`, { cause: e });
    }
  }
  if (images.length) await importerImages(c, images, progres);
  return [lot.fiches.length && `${lot.fiches.length} fiches importées`, images.length && `${images.length} images importées`].filter(Boolean).join(', ');
}
