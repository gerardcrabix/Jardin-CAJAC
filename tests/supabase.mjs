// Synchronisation de bout en bout : vrai Postgres, vrai PostgREST, vrai schéma.
// Connexion et stockage de photos sont imités en mémoire.
// Préparer : createdb essai_jardin, puis tests/supabase-stub.sql et
// supabase/0001_jardin.sql, et inscrire moi@exemple.fr dans jardin_membres.
// Lancer : VITE_SUPABASE_URL=http://localhost:4181 npx vite build --outDir X
// puis APP=X POSTGREST=/chemin/postgrest LOT=lot.json node tests/supabase.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { preview } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const SECRET = 'secret-de-test-de-plus-de-32-caracteres';
const rest = spawn(process.env.POSTGREST, [], {
  stdio: ['ignore', 'ignore', 'inherit'],
  env: { ...process.env, PGRST_DB_URI: 'postgres://essai:essai@localhost/essai_jardin', PGRST_DB_SCHEMAS: 'public', PGRST_DB_ANON_ROLE: 'anon', PGRST_JWT_SECRET: SECRET, PGRST_SERVER_PORT: '4182', PGRST_DB_MAX_ROWS: '1000', PGRST_LOG_LEVEL: 'crit' },
});
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
const jeton = (sub) => {
  const x = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub, role: 'authenticated', exp: 4e9 })}`;
  return `${x}.${createHmac('sha256', SECRET).update(x).digest('base64url')}`;
};
const COMPTES = { 'moi@exemple.fr': '00000000-0000-0000-0000-000000000001', 'intrus@exemple.fr': '00000000-0000-0000-0000-000000000002' };
const photos = new Map();
let panne = false;
const passerelle = createServer(async (q, r) => {
  const entetes = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization, apikey, content-type, prefer, x-client-info, accept-profile, content-profile, x-upsert, x-supabase-api-version, range, range-unit, cache-control', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
  const rendre = (code, corps, type = 'application/json') => {
    r.writeHead(code, { ...entetes, 'content-type': type });
    r.end(corps == null || Buffer.isBuffer(corps) ? corps : JSON.stringify(corps));
  };
  if (q.method === 'OPTIONS') return rendre(204);
  if (panne) return rendre(503, { message: 'panne' });
  const morceaux = [];
  for await (const m of q) morceaux.push(m);
  const corps = Buffer.concat(morceaux);
  const u = new URL(q.url, 'http://x');
  if (u.pathname === '/auth/v1/token') {
    const { email, password } = JSON.parse(corps);
    if (!COMPTES[email] || password !== 'bon') return rendre(400, { code: 'invalid_credentials', error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
    return rendre(200, { access_token: jeton(COMPTES[email]), token_type: 'bearer', expires_in: 1e8, expires_at: 4e9, refresh_token: 'r', user: { id: COMPTES[email], email, aud: 'authenticated' } });
  }
  if (u.pathname.startsWith('/auth/v1/')) return rendre(204);
  if (u.pathname.startsWith('/rest/v1/')) {
    const h = Object.fromEntries(Object.entries(q.headers).filter(([k]) => !['host', 'connection', 'content-length', 'accept-encoding'].includes(k)));
    if (!h.authorization?.startsWith('Bearer ey')) delete h.authorization;
    const x = await fetch(`http://localhost:4182${u.pathname.slice(8)}${u.search}`, { method: q.method, headers: h, body: corps.length ? corps : undefined });
    return rendre(x.status, x.status === 204 ? undefined : Buffer.from(await x.arrayBuffer()));
  }
  const obj = u.pathname.match(/^\/storage\/v1\/object\/(?:authenticated\/)?(list\/)?jardin-photos\/?(.*)$/);
  assert.ok(obj, `route inconnue ${q.url}`);
  if (!q.headers.authorization?.startsWith('Bearer ey')) return rendre(400, { message: 'refusé' });
  if (obj[1]) {
    const { prefix } = JSON.parse(corps);
    return rendre(200, [...photos.keys()].filter((k) => k.startsWith(`${prefix}/`)).map((k) => ({ name: k.slice(prefix.length + 1) })));
  }
  if (q.method === 'DELETE') {
    JSON.parse(corps).prefixes.forEach((k) => photos.delete(k));
    return rendre(200, []);
  }
  if (q.method === 'GET') return photos.has(obj[2]) ? rendre(200, photos.get(obj[2]), 'image/jpeg') : rendre(400, { statusCode: '404', error: 'not_found', message: 'Object not found' });
  const form = await new Request('http://x', { method: 'POST', headers: { 'content-type': q.headers['content-type'] }, body: corps }).formData();
  const fichier = [...form.values()].find((x) => x instanceof Blob);
  photos.set(obj[2], Buffer.from(await fichier.arrayBuffer()));
  return rendre(200, { Key: obj[2], Id: 'x' });
}).listen(4181);

const serveur = await preview({ build: { outDir: process.env.APP }, preview: { port: 4183, strictPort: true } });
const nav = await chromium.launch();
const erreurs = [];
async function appareil() {
  const c = await nav.newContext({ viewport: { width: 390, height: 844 }, locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  await c.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 500, json: {} }));
  c.setDefaultTimeout(8000);
  const p = await c.newPage();
  p.on('pageerror', (e) => erreurs.push(e.message));
  p.on('dialog', (d) => d.accept());
  await p.goto('http://localhost:4183/#/reglages');
  return p;
}
const sync = (p) => p.getByRole('region', { name: 'Synchronisation' });
async function entrer(p, email, mdp) {
  await p.locator('#n-email').fill(email);
  await p.locator('#n-mdp').fill(mdp);
  await p.getByRole('button', { name: 'Se connecter' }).click();
}
const aJour = (p) => sync(p).getByText(/^À jour, le [^.]*\.$/).waitFor();
const aller = (p, x) => p.goto(`http://localhost:4183/#/${x}`);
async function pousser(p) {
  await aller(p, 'reglages');
  await p.getByRole('button', { name: 'Synchroniser' }).click();
  await p.waitForTimeout(150);
  await aJour(p);
}

try {
  await new Promise((ok) => setTimeout(ok, 1000));
  const a = await appareil();
  await entrer(a, 'moi@exemple.fr', 'faux');
  await sync(a).getByText('e-mail ou mot de passe incorrect').waitFor();
  await entrer(a, 'intrus@exemple.fr', 'bon');
  await sync(a).getByText("pas inscrit comme membre").waitFor();

  // A a déjà une note avec photo et un arbre avant de se connecter.
  await aller(a, 'journal');
  await a.getByRole('button', { name: '+ Note' }).click();
  await a.locator('#j-texte').fill('note de A');
  await a.locator('#j-photo').setInputFiles('public/icon-512.png');
  await a.getByRole('button', { name: 'Enregistrer' }).click();
  await a.getByAltText('Photo jointe à la note').waitFor();
  await aller(a, 'reglages');
  await entrer(a, 'moi@exemple.fr', 'bon');
  await aJour(a);
  assert.equal(photos.size, 1);
  if (process.env.CAPTURES) await a.screenshot({ path: `${process.env.CAPTURES}/synchro.png` });

  // B a fait une note sans être connecté : les deux jardins se rejoignent.
  const b = await appareil();
  await aller(b, 'journal');
  await b.getByRole('button', { name: '+ Note' }).click();
  await b.locator('#j-texte').fill('note de B');
  await b.getByRole('button', { name: 'Enregistrer' }).click();
  await b.getByText('note de B').waitFor();
  await aller(b, 'reglages');
  await entrer(b, 'moi@exemple.fr', 'bon');
  await aJour(b);
  await aller(b, 'journal');
  await b.getByText('note de A').waitFor();
  await b.getByAltText('Photo jointe à la note').waitFor();
  assert.ok(await b.getByAltText('Photo jointe à la note').evaluate((i) => i.decode().then(() => i.naturalWidth > 0)));
  await pousser(a);
  await aller(a, 'journal');
  await a.getByText('note de B').waitFor();

  // B supprime la note de A et un arbre ; A les perd, la photo disparaît.
  await b.locator('.entree > summary', { hasText: 'note de A' }).click();
  await b.locator('.entree[open]').getByRole('button', { name: 'Supprimer' }).click();
  await b.getByText('note de A').waitFor({ state: 'detached' });
  await aller(b, 'arbres/42/modifier');
  await b.getByRole('button', { name: /Supprimer/ }).click();
  await b.getByRole('heading', { name: '51 arbres' }).waitFor();
  await pousser(b);
  assert.equal(photos.size, 0);
  await pousser(a);
  await aller(a, 'arbres');
  await a.getByRole('heading', { name: '51 arbres' }).waitFor();
  await aller(a, 'journal');
  await a.getByText('note de B').waitFor();
  assert.equal(await a.getByText('note de A').count(), 0);

  // Un passage du jardinier noté par B arrive chez A.
  await aller(b, 'journal/jardinier');
  await b.locator('#p-heures').fill('3,5');
  await b.getByRole('button', { name: /^Noter 3 h 30/ }).click();
  await b.getByText('3 h 30 en 1 passage').waitFor();
  await b.getByRole('checkbox', { name: /^Payé, / }).click();
  await b.locator('.bande.b-fait').waitFor();
  await pousser(b);
  await pousser(a);
  await aller(a, 'journal/jardinier');
  await a.getByText('3 h 30 en 1 passage').waitFor();
  await a.locator('.bande.b-fait').waitFor();
  await aller(a, 'journal');

  // Panne : le changement attend, l'erreur se voit, puis tout repart.
  panne = true;
  await a.getByRole('button', { name: '+ Note' }).click();
  await a.locator('#j-texte').fill('pendant la panne');
  await a.getByRole('button', { name: 'Enregistrer' }).click();
  await aller(a, 'reglages');
  await sync(a).getByText(/impossible.*1 changement en attente/).waitFor({ timeout: 25000 });
  panne = false;
  await pousser(a);

  // Import du lot complet, puis d'une fiche détaillée ; B la reçoit.
  await a.locator('#lot').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
  await sync(a).getByText("n'est pas un lot").waitFor();
  // Base sans aucun livre : un petit lot passe quand même, un livre inconnu est nommé.
  const petit = (document_id) => ({ name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ documents: [], fiches: [{ id: 'R60', titre: 'Figuier', geste: 'Taille', plantes: ['Figuier'], mois: [3], resume: 'Essai.', passages: [{ document_id, page: '1', resume: 'Passage.' }] }] })) });
  await a.locator('#lot').setInputFiles(petit('livre-absent'));
  await sync(a).getByText('livre inconnu : livre-absent').waitFor();
  await a.locator('#lot').setInputFiles(petit('l-abc-du-verger'));
  await sync(a).getByText('1 fiches importées.').waitFor();
  await a.locator('#lot').setInputFiles(process.env.LOT);
  await sync(a).getByText('1030 fiches importées.').waitFor({ timeout: 40000 });
  const fiche = { id: 'N432', titre: 'Eau et gel : garder les pots à peine humides', geste: 'Protection', plantes: ['Plante en pot'], mois: [12, 1], resume: 'Résumé enrichi.', pourquoi: 'Raison détaillée.', etapes: ['Première étape', 'Deuxième étape'], passages: [{ document_id: 'nouveau-livre', page: '12', resume: 'Passage.', citation: 'mot du livre' }] };
  const lot = { documents: [{ id: 'nouveau-livre', titre: 'Nouveau livre', auteur: 'X', annee: '2000' }], fiches: [fiche, { ...fiche, id: 'R50', titre: 'Taille de fructification' }] };
  await a.locator('#lot').setInputFiles({ name: 'l.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(lot)) });
  await sync(a).getByText('2 fiches importées.').waitFor();
  await pousser(b);
  await b.reload();
  await aller(b, 'conseils?id=N432');
  await b.getByText('Deuxième étape').waitFor();
  await b.getByText('1 passage dans tes livres').click();
  await b.getByText('« mot du livre »').waitFor();
  if (process.env.CAPTURES) await b.screenshot({ path: `${process.env.CAPTURES}/fiche-detaillee.png` });
  await aller(b, 'conseils');
  await b.getByText('1063 conseils', { exact: true }).waitFor();
  await aller(b, 'journal');
  await b.getByText('pendant la panne').waitFor();

  // Images des livres : importées par A, reçues par B, montrées dans la fiche.
  const image = `data:image/png;base64,${readFileSync('public/icon-512.png').toString('base64')}`;
  const images = (n) => ({ name: 'i.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ planches: Array.from({ length: n }, (_, i) => ({ id: `essai-${i}`, titre: `Dessin ${i}`, source: 'Livre, p. 1', fiches: { R50: '', N301: i ? '' : 'Le livre dit autre chose.' }, image })) })) });
  await a.locator('#lot').setInputFiles({ name: 'i.json', mimeType: 'application/json', buffer: Buffer.from('{"planches":[{"id":"../x"}]}') });
  await sync(a).getByText('images illisibles dans ce fichier').waitFor();
  await a.locator('#lot').setInputFiles(images(2));
  await sync(a).getByText('2 images importées.').waitFor();
  const dessins = () => [...photos.keys()].filter((k) => k.startsWith('planches/')).length;
  assert.equal(dessins(), 2);
  await a.locator('#lot').setInputFiles(images(1));
  await sync(a).getByText('1 images importées.').waitFor();
  assert.equal(dessins(), 2, "l'ancienne version est remplacée, l'autre gardée");
  await pousser(b);
  await aller(b, 'conseils?id=N301');
  await b.getByAltText('Dessin 0, agrandir').waitFor();
  await b.getByText('Le livre dit autre chose.').waitFor();
  assert.ok(await b.getByAltText('Dessin 0, agrandir').evaluate((i) => i.decode().then(() => i.naturalWidth === 512)));
  await b.getByRole('button', { name: 'Dessin 0, agrandir' }).click();
  await b.getByRole('dialog', { name: 'Dessin 0' }).getByRole('button', { name: 'Agrandir encore' }).click();
  await b.getByRole('button', { name: 'Fermer' }).click();
  await b.getByRole('dialog').waitFor({ state: 'detached' });

  // Export complet : tout est en ligne, y compris ce que l'app a créé seule.
  await aller(b, 'reglages');
  await b.getByRole('button', { name: 'Tout exporter (JSON)' }).click();
  await b.getByText(/^Vérifié : les \d+ éléments de ton jardin sont tous dans Supabase/).waitFor({ timeout: 20000 });
  if (process.env.CAPTURES) await b.screenshot({ path: `${process.env.CAPTURES}/export-connecte.png`, fullPage: true });
  const [dl] = await Promise.all([b.waitForEvent('download'), b.getByRole('button', { name: /^Enregistrer le fichier/ }).click()]);
  const complet = JSON.parse(readFileSync(await dl.path(), 'utf8'));
  assert.equal(complet.fiches.length, 1063);
  assert.equal(complet.fiches.find((f) => f.id === 'N432').passages[0].citation, 'mot du livre');
  assert.equal(complet.planches.filter((x) => x.image.startsWith('data:image/')).length, 2);
  assert.ok(complet.documents.some((d) => d.id === 'nouveau-livre'));
  // Le même fichier se réimporte dans la base.
  await b.locator('#lot').setInputFiles(await dl.path());
  await sync(b).getByText('1063 fiches importées, 2 images importées.').waitFor({ timeout: 40000 });

  // Un appareil dont des plantes ne sont jamais parties les envoie.
  await b.evaluate(() => new Promise((ok, ko) => {
    const o = indexedDB.open('cajac-jardin');
    o.onerror = ko;
    o.onsuccess = () => {
      const t = o.result.transaction(['arbres', 'synchro'], 'readwrite');
      t.objectStore('arbres').put({ id: 9999, espece: 'Buis', position: 'x', zone: 'x' });
      t.oncomplete = () => { o.result.close(); ok(); };
    };
  }));
  await pousser(b);
  await pousser(a);
  assert.ok(await a.evaluate(() => new Promise((ok) => {
    const o = indexedDB.open('cajac-jardin');
    o.onsuccess = () => { o.result.transaction('arbres').objectStore('arbres').get(9999).onsuccess = (e) => ok(!!e.target.result); };
  })), 'plante jamais envoyée');

  await aller(b, 'reglages');
  await b.getByRole('button', { name: 'Se déconnecter' }).click();
  await b.locator('#n-email').waitFor();
  await aller(b, 'conseils?id=N301');
  await b.getByText('trois bourgeons').first().waitFor();
  assert.equal(await b.locator('.planches').count(), 0, 'images cachées une fois déconnecté');
  assert.deepEqual(erreurs, []);
  console.log('Synchronisation : OK');
} catch (e) {
  console.log('Erreurs de page :', erreurs);
  throw e;
} finally {
  await nav.close();
  await serveur.close();
  passerelle.close();
  rest.kill();
}
process.exit(0);
