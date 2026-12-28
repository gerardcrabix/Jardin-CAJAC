// Parcours complet dans Chromium, sur le build de production (npm run build
// d'abord). La météo est simulée. CAPTURES=dossier pour garder des images.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { illisibles, ouvrirTout } from './lisible.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const serveur = await preview({ preview: { port: 4179, strictPort: true } });
const URL_APP = 'http://localhost:4179/';
const nav = await chromium.launch();
const dossier = process.env.CAPTURES;
const jour = (n) => new Date(Date.UTC(2026, 11, 27 + n)).toISOString().slice(0, 10);
const T = Array.from({ length: 23 }, (_, i) => i - 7);
const meteo = {
  daily: {
    time: T.map(jour),
    temperature_2m_min: T.map((i) => [3, 2, 0.5, -1.8, -3, -1, 1, 3, 5, 4][((i % 10) + 10) % 10]),
    temperature_2m_max: T.map((i) => [8, 7, 5, 3, 1.5, 4, 6, 9, 11, 10][((i % 10) + 10) % 10]),
    precipitation_sum: T.map((i) => (i % 4 === 0 ? 5.2 : 0)),
    weather_code: T.map((i) => [3, 0, 2, 45, 75, 63, 95, 81, 3, 0][((i % 10) + 10) % 10]),
    wind_speed_10m_max: T.map(() => 14),
  },
  hourly: { time: T.map((i) => `${jour(i)}T12:00`), soil_temperature_6cm: T.map(() => 5) },
};
const erreurs = [];
async function ouvrir(options = {}, reponse = (r) => r.fulfill({ json: meteo })) {
  const c = await nav.newContext({ viewport: { width: 390, height: 844 }, locale: 'fr-FR', timezoneId: 'Europe/Paris', acceptDownloads: true, ...options });
  await c.route('https://api.open-meteo.com/**', reponse);
  c.setDefaultTimeout(6000);
  const p = await c.newPage();
  await p.clock.setFixedTime(new Date('2026-12-27T10:00:00+01:00'));
  p.on('pageerror', (e) => erreurs.push(e.message));
  p.on('dialog', (d) => d.accept());
  await p.goto(URL_APP);
  return { c, p };
}
const cap = (p, nom) => dossier && p.screenshot({ path: `${dossier}/${nom}.png`, fullPage: true });
const sansDebord = async (p, nom) => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${nom} déborde en largeur`);

try {
  const { c, p } = await ouvrir();
  const carte = (t) => p.locator('article.tache', { hasText: t });
  await p.getByText("Gel, jusqu'à −3 °C").waitFor();
  assert.equal(await p.getByText('Rentrer les agrumes en véranda').isVisible(), false);
  assert.deepEqual(await p.locator('.previsions .temps').evaluateAll((L) => L.map((x) => x.dataset.temps)), ['nuage', 'soleil', 'eclaircies', 'brouillard', 'neige', 'pluie', 'orage', 'pluie', 'nuage', 'soleil', 'nuage', 'soleil', 'eclaircies', 'brouillard', 'neige']);
  const [rq] = await Promise.all([p.waitForRequest(/open-meteo/), p.getByRole('button', { name: 'Actualiser' }).click()]);
  assert.ok(rq);
  await p.getByText(/météo reçue à 10:00/).waitFor();
  await p.getByText("Gel, jusqu'à −3 °C").waitFor();
  await p.locator('.alerte-meteo.gel > summary').click();
  await p.getByText('Ne taille aucun arbre.').waitFor();
  await p.getByText(/^Pas ces jours-là : du mer\. 30 déc\. au ven\. 1 janv\. \(gel\)/).first().waitFor();
  await sansDebord(p, 'accueil');
  await cap(p, 'accueil');
  await p.locator('.alerte-meteo.gel > summary').click();
  // La première tâche doit se voir sans défiler, même avec quatre alertes.
  assert.ok(await p.locator('.tache').first().evaluate((x) => x.getBoundingClientRect().top + scrollY) < 700, 'accueil trop long');
  await cap(p, 'accueil-replie');

  // Avancement arbre par arbre, conservé après rechargement
  const taille = carte('Taille de fructification').first();
  await taille.locator('.tache-tete').click();
  await taille.getByRole('checkbox').first().click();
  await taille.getByText(/1 sur \d+$/).waitFor();
  await taille.locator('.sources > summary').click();
  await cap(p, 'tache-ouverte');
  await p.reload();
  await taille.getByText(/1 sur \d+$/).waitFor();
  // Fait puis annuler
  await taille.getByRole('button', { name: 'Tout fait' }).click();
  await p.getByRole('button', { name: 'Annuler' }).click();
  await taille.getByText(/1 sur \d+$/).waitFor();
  // Tâche faite, puis décochée depuis « Déjà fait »
  const kiwi = carte("Taille d'hiver du kiwi");
  const sansBulle = () => p.locator('.toast').waitFor({ state: 'hidden', timeout: 9000 });
  await sansBulle();
  await kiwi.getByRole('button', { name: 'Fait' }).click();
  await p.locator('.toast', { hasText: 'Fait' }).waitFor();
  await sansBulle();
  await p.getByText('Déjà fait').click();
  await kiwi.locator('.tache-tete').click();
  await kiwi.getByRole('checkbox').click();
  await p.getByRole('region', { name: 'À faire', exact: true }).getByText("Taille d'hiver du kiwi").waitFor();

  await p.getByRole('link', { name: 'Calendrier' }).click();
  await p.getByRole('button', { name: /^avril/ }).click();
  await p.getByRole('button', { name: '+ Tâche' }).click();
  await p.locator('#t-titre').fill('Nettoyer la gouttière');
  await p.getByRole('button', { name: 'Ajouter' }).click();
  await p.getByText('Nettoyer la gouttière').waitFor();
  // Méthode et sources, y compris l'absence de source
  await p.getByRole('button', { name: /^mai/ }).click();
  await p.locator('.depliable > summary', { hasText: 'Éclaircir les poires' }).first().click();
  await p.locator('.depliable[open] .sources > summary').click();
  await p.getByText("L'ABC du Verger, p.\u00a0170").first().waitFor();
  await p.getByRole('button', { name: /^décembre/ }).click();
  await p.getByRole('link', { name: '120 conseils ›' }).waitFor();
  // Travaux généraux : une ligne à plusieurs fiches, une ligne à une fiche
  await p.getByRole('button', { name: /^janvier/ }).click();
  await p.locator('.bande-tete', { hasText: 'Travaux généraux' }).click();
  await p.locator('.b-mensuel > ul > li > details > summary', { hasText: 'Prélever les greffons pour mars' }).click();
  await p.locator('.imbriquee summary', { hasText: 'Garder les greffons au réfrigérateur' }).click();
  await p.locator('.imbriquee details[open] .savoir').getByText('Coupe des tiges de 20 cm').waitFor();
  await p.locator('.b-mensuel > ul > li > details > summary', { hasText: "Traitement d'hiver" }).click();
  await p.locator('.b-mensuel > ul > li > details[open] > .savoir').getByText(/Brosse /).first().waitFor();
  await sansDebord(p, 'travaux');
  await cap(p, 'travaux');
  await p.getByRole('button', { name: /^mai/ }).click();
  await sansBulle();
  await sansDebord(p, 'calendrier');
  await cap(p, 'calendrier');

  await p.getByRole('link', { name: 'Arbres' }).click();
  await p.getByRole('heading', { name: '52 arbres' }).waitFor();
  await p.getByRole('heading', { name: 'Buis et haies' }).waitFor();
  await sansDebord(p, 'plan');
  await cap(p, 'plan');
  // La recherche donne une liste avec variété et lieu
  await p.locator('#recherche').fill('golden');
  await p.getByRole('link', { name: /Pommier Golden/ }).waitFor();
  assert.equal(await p.locator('a.arbre').count(), 1);
  await p.locator('#recherche').fill('');
  await p.getByRole('button', { name: 'Espèces' }).click();
  await cap(p, 'especes');
  await p.getByRole('link', { name: 'Ajouter' }).click();
  await p.locator('#f-espece').fill('pommier');
  await p.locator('#f-variete').fill('Boskoop');
  await p.locator('#f-zone').fill('Potager');
  await p.locator('#f-plantation').fill('2026');
  await p.getByRole('button', { name: 'Enregistrer' }).click();
  await p.getByRole('heading', { name: 'Pommier' }).waitFor();
  await p.getByText('Pincements').waitFor({ state: 'detached' });
  await p.getByText('Évacuer les feuilles tavelées').waitFor();
  // « Son année » : les lignes sont l'une sous l'autre, à pleine largeur.
  const lignes = await p.locator('.bande > ul > li').evaluateAll((L) => L.map((x) => x.getBoundingClientRect()).map((r) => [r.top, r.bottom, r.width]));
  assert.ok(lignes.length > 4 && lignes.every(([h, , l], i) => l > 300 && (!i || h >= lignes[i - 1][1] - 1)), 'lignes superposées');

  // Journal avec photo, en cours de saisie pendant un retour au premier plan
  await p.locator('#j-type').selectOption('récolte');
  await p.locator('#j-kg').fill('2,5');
  await p.locator('#j-texte').fill('<b>Belles</b> pommes');
  await p.locator('#j-photo').setInputFiles('public/icon-512.png');
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  assert.equal(await p.locator('#j-texte').inputValue(), '<b>Belles</b> pommes');
  await p.getByRole('button', { name: 'Enregistrer' }).click();
  await p.getByText('<b>Belles</b> pommes').waitFor();
  await p.getByAltText('Photo jointe à la note').waitFor();
  await sansDebord(p, 'fiche');
  await cap(p, 'fiche');

  // Bibliothèque : depuis un arbre, recherche, document, filtres
  await p.getByRole('link', { name: /^Les \d+ conseils pour : pommier/ }).click();
  await p.locator('#c-plante').waitFor();
  await p.locator('#c-plante', { hasText: 'Pommier' }).waitFor();
  await p.getByRole('button', { name: 'Tout effacer' }).click();
  await p.getByText('1063 conseils', { exact: true }).waitFor();
  assert.equal(await p.locator('.bande').count(), 8);
  await cap(p, 'conseils-themes');
  // Agrumes / Cochenilles en trois touches
  await p.locator('#c-plante').click();
  await sansDebord(p, 'choix de la plante');
  assert.deepEqual((await illisibles(p, 'dialog')).defauts, [], 'choix de la plante illisible');
  await cap(p, 'choix-plante');
  await p.locator('.cases button', { hasText: /^Agrumes/ }).click();
  await p.locator('.depliable > summary', { has: p.getByText('Cochenilles', { exact: true }) }).click();
  await p.locator('.depliable[open]').getByText('Reconnaître').waitFor();
  // Le choix est repris au retour d'un autre onglet
  await p.getByRole('link', { name: 'Arbres', exact: true }).click();
  await p.getByRole('link', { name: 'Conseils', exact: true }).click();
  await p.locator('#c-plante', { hasText: 'Agrumes' }).waitFor();
  // Une plante hors du jardin : par la lettre, puis par le nom
  await p.locator('#c-plante').click();
  await p.getByRole('button', { name: /^Autres/ }).click();
  await p.locator('.lettres button', { hasText: 'L' }).click();
  await p.locator('.cases button', { hasText: /^Lilas/ }).first().click();
  await p.locator('.bande').first().waitFor();
  await p.locator('#c-plante').click();
  await p.getByLabel('Nom de la plante').fill('lav');
  await p.locator('.cases button', { hasText: /^Lavande/ }).click();
  await p.locator('#c-plante', { hasText: 'Lavande' }).waitFor();
  await p.getByRole('button', { name: 'Tout effacer' }).click();
  // Une bande se déplie sur place
  await p.locator('.bande-tete', { hasText: 'Multiplier' }).click();
  await p.getByRole('button', { name: /^Voir 40 de plus/ }).click();
  assert.equal(await p.locator('.bande > ul > li').count(), 80);
  // Saisie rapide : aucune lettre perdue
  await p.locator('#c-q').pressSequentially('bouture figuier');
  assert.equal(await p.locator('#c-q').inputValue(), 'bouture figuier');
  await p.locator('.depliable > summary', { hasText: "Figuier : bouture à crossette d'hiver" }).click();
  await p.locator('.depliable[open] .sources > summary').click();
  await sansBulle();
  await sansDebord(p, 'conseils');
  await cap(p, 'conseils');
  await p.goto(`${URL_APP}#/conseils?id=N432`);
  await p.getByText(/^Un sol gorgé d'eau gèle/).waitFor();
  await p.getByRole('link', { name: 'Documents' }).click();
  await p.getByText('Jean-Yves Prat et Denis Retournard').waitFor();
  await sansDebord(p, 'documents');
  await cap(p, 'documents');
  await p.locator('#d-q').fill('2971');
  await p.getByRole('link', { name: 'Rustica n° 2971' }).click();
  await p.getByText('Tirés de Rustica n° 2971').waitFor();
  await p.getByRole('link', { name: 'Journal', exact: true }).click();
  await p.getByText('2026 : Pommier 2,5 kg').waitFor();
  await p.locator('.entree > summary').click();
  await p.getByRole('link', { name: "Voir l'arbre ›" }).waitFor();
  assert.ok(await p.locator('.entree-suite img').evaluate((i) => i.decode().then(() => i.getBoundingClientRect().width > 250)), 'photo en grand');
  await sansDebord(p, 'journal');
  await cap(p, 'journal');

  // Au milieu de l'écran d'abord : en bas, la barre d'onglets prendrait le clic.
  const ouvrirBande = async (nom) => {
    const t = p.locator('.bande-tete', { hasText: nom });
    await t.evaluate((x) => x.scrollIntoView({ block: 'center' }));
    await t.click();
    await p.locator('.bande-tete[aria-expanded="true"]', { hasText: nom }).waitFor();
  };
  // Jardinier : depuis l'accueil, deux passages, une correction, une annulation
  await p.getByRole('link', { name: "Aujourd'hui" }).click();
  await p.getByRole('link', { name: 'Passage du jardinier' }).click();
  await p.locator('#p-heures').fill('trois');
  assert.ok(await p.getByRole('button', { name: 'Noter ce passage' }).isDisabled());
  await p.locator('#p-heures').fill('3');
  await p.getByRole('button', { name: 'Une demi-heure de plus' }).click();
  await p.getByRole('button', { name: 'Noter 3 h 30, dim. 27 déc.' }).click();
  await p.getByText('Déjà noté ce jour-là : 3 h 30.').waitFor();
  await p.locator('#p-date').fill('2026-11-14');
  await p.locator('#p-heures').fill('2h45');
  await p.locator('#p-texte').fill('Haie côté rue');
  await p.getByRole('button', { name: 'Noter 2 h 45, sam. 14 nov.' }).click();
  await p.getByText('6 h 15 en 2 passages').waitFor();
  await ouvrirBande('novembre');
  await sansBulle();
  await p.locator('.passage summary', { hasText: 'Haie côté rue' }).click();
  await p.getByRole('button', { name: 'Modifier' }).click();
  await p.locator('.edition').getByLabel('Heures', { exact: true }).fill('2');
  await p.getByRole('button', { name: 'Enregistrer' }).click();
  await p.getByText('5 h 30 en 2 passages').waitFor();
  await sansBulle();
  await p.locator('.passage summary', { hasText: 'Haie côté rue' }).click();
  await p.getByRole('button', { name: 'Supprimer' }).click();
  await p.getByText('3 h 30 en 1 passage').waitFor();
  await p.getByRole('button', { name: 'Annuler' }).click();
  await p.getByText('5 h 30 en 2 passages').waitFor();
  await sansBulle();
  // Payé : une touche, conservé après une correction et dans l'export
  await ouvrirBande('novembre');
  await p.getByRole('checkbox', { name: 'Payé, sam. 14 nov.' }).click();
  await p.locator('.bande.b-fait', { hasText: 'novembre' }).waitFor();
  await p.locator('.bande.b-vite', { hasText: 'décembre' }).waitFor();
  await p.locator('.passage summary', { hasText: 'Haie côté rue' }).click();
  await p.getByRole('button', { name: 'Modifier' }).click();
  await p.locator('.edition').getByLabel('Heures', { exact: true }).fill('2h15');
  await p.getByRole('button', { name: 'Enregistrer' }).click();
  await p.locator('.legende', { hasText: 'Payé 2 h 15À payer 3 h 30' }).waitFor();
  const [xls] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Export Excel' }).click()]);
  assert.equal(xls.suggestedFilename(), 'jardinier-2026-12-27.xlsx');
  if (dossier) await xls.saveAs(`${dossier}/jardinier.xlsx`);
  // Prévision : saisie à l'avance, confirmée ou non le jour venu
  for (const [d, nom] of [['2026-12-29', 'mar. 29 déc.'], ['2026-12-30', 'mer. 30 déc.'], ['2027-01-05', 'mar. 5 janv. 2027']]) {
    await p.locator('#p-date').fill(d);
    await p.getByRole('button', { name: `Prévoir ${nom}` }).click();
    await p.getByText('Déjà noté ce jour-là : passage prévu.').waitFor();
  }
  // Chronologie : six mois avant, six après, janvier 2027 visible, puis la barre
  const vus = () => p.locator('.chrono-an > div').evaluateAll((L) => L.map((x) => x.parentElement.querySelector('b').textContent + x.lastChild.textContent + x.querySelectorAll('.jour').length));
  const etendue = async (debut, fin) => {
    const V = await vus();
    assert.deepEqual([V.length, V[0], V.at(-1)], [13, debut, fin]);
    // Les années ne se chevauchent pas, même quand un seul mois est visible
    assert.ok(await p.locator('.chrono-an > b').evaluateAll((L) => L.every((b) => {
      const r = document.createRange();
      r.selectNodeContents(b);
      const [t, a] = [r.getBoundingClientRect(), b.parentElement.getBoundingClientRect()];
      return t.left >= a.left - 1 && t.right <= a.right + 1;
    })), 'année illisible dans la frise');
  };
  await etendue('2026juin0', '2027juin0');
  assert.deepEqual((await vus()).slice(6, 8), ['2026déc2', '2027janv1']);
  const barre = p.getByRole('slider', { name: 'Faire défiler les mois' });
  await barre.press('End');
  await etendue('2026déc2', '2027déc0');
  await barre.press('Home');
  await etendue('2025déc0', '2026déc2');
  await cap(p, 'frise-debut');
  // Au doigt : la frise, puis la barre, puis un simple toucher sur la barre
  await p.locator('.chrono').evaluate((x) => x.scrollIntoView({ block: 'center' }));
  const doigt = await p.context().newCDPSession(p);
  const glisse = async (sel, de, a) => {
    const b = await p.locator(sel).boundingBox();
    const t = (type, f) => doigt.send('Input.dispatchTouchEvent', { type, touchPoints: f === undefined ? [] : [{ x: b.x + b.width * f, y: b.y + b.height / 2 }] });
    await t('touchStart', de);
    if (a !== de) for (let i = 1; i <= 8; i++) await t('touchMove', de + ((a - de) * i) / 8);
    await t('touchEnd');
  };
  await glisse('.chrono-zone', 0.9, 0.9 - 6 / 13);
  await p.locator('.chrono-an > b', { hasText: '2027' }).waitFor();
  await etendue('2026juin0', '2027juin0');
  await glisse('.chrono-barre', 0.5, 0.95);
  await etendue('2026déc2', '2027déc0');
  await glisse('.chrono-barre', 0.02, 0.02);
  await etendue('2025déc0', '2026déc2');
  await p.getByText('5 h 45 en 2 passages').waitFor();
  assert.equal(await p.locator('.venu').count(), 0, 'rien à confirmer avant le jour');
  await p.clock.setFixedTime(new Date('2026-12-30T18:00:00+01:00'));
  await p.reload();
  assert.equal(await p.locator('.venu').count(), 2);
  await cap(p, 'jardinier-prevus');
  // Par le formulaire du haut : la prévision du jour devient le passage
  await p.locator('#p-heures').fill('4');
  await p.getByRole('button', { name: 'Noter 4 h, mer. 30 déc.' }).click();
  await p.getByText('9 h 45 en 3 passages').waitFor();
  assert.equal(await p.locator('.b-prevus .passage').count(), 2);
  await p.locator('.toast').getByRole('button', { name: 'Annuler' }).click();
  await p.locator('.venu').nth(1).waitFor();
  await p.getByRole('group', { name: 'Venu le mar. 29 déc. ?' }).getByRole('button', { name: 'Non' }).click();
  await p.getByText('5 h 45 en 2 passages').waitFor();
  await p.getByRole('group', { name: 'Venu le mer. 30 déc. ?' }).getByRole('button', { name: 'Oui' }).click();
  await p.locator('.edition').getByLabel('Heures', { exact: true }).fill('4');
  await p.locator('.edition').getByLabel('Déjà payé').check();
  await cap(p, 'jardinier-venu');
  await p.getByRole('button', { name: 'Enregistrer' }).click();
  await p.getByText('9 h 45 en 3 passages').waitFor();
  assert.ok(await p.getByRole('checkbox', { name: 'Payé, mer. 30 déc.' }).isChecked());
  await p.getByText('Pas venu', { exact: true }).waitFor();
  assert.equal(await p.locator('.b-prevus .etat').count(), 1);
  // Remettre le jardinier et l'horloge comme avant pour la suite
  await sansBulle();
  for (const t of ['Mer. 30 déc.', 'Mar. 29 déc.']) {
    await p.locator('.passage summary', { hasText: t.toLowerCase() }).click();
    await p.locator('.passage details[open]').getByRole('button', { name: 'Supprimer' }).click();
    await p.locator('.passage summary', { hasText: t.toLowerCase() }).waitFor({ state: 'detached' });
    await sansBulle();
  }
  await p.clock.setFixedTime(new Date('2026-12-27T10:00:00+01:00'));
  await p.reload();
  await p.getByText('5 h 45 en 2 passages').waitFor();
  await sansDebord(p, 'jardinier');
  await cap(p, 'jardinier');
  // Un passage d'une autre année : elle s'affiche, puis les flèches
  await p.locator('#p-date').fill('2025-11-08');
  await p.locator('#p-heures').fill('3');
  await p.getByRole('button', { name: 'Noter 3 h, sam. 8 nov.' }).click();
  await p.locator('.bande-tete', { hasText: 'novembre 2025' }).waitFor();
  assert.ok(await p.getByRole('button', { name: 'Année précédente' }).isDisabled());
  await cap(p, 'jardinier-2025');
  await p.getByRole('button', { name: 'Année suivante' }).click();
  await p.locator('.bande-tete', { hasText: 'décembre 2026' }).waitFor();
  assert.equal(await p.locator('.bande-tete', { hasText: '2025' }).count(), 0);
  await sansBulle();
  await p.getByRole('link', { name: 'Journal', exact: true }).last().click();
  await p.getByRole('link', { name: /^Jardinier/ }).getByText('1 passage en décembre').waitFor();
  assert.equal(await p.locator('.entree').count(), 1, 'un passage ne doit pas se mêler aux notes');

  // Lisibilité : tout ouvrir, puis mesurer chaque texte des pages principales
  for (const [page, attendre] of [['', '.tache'], ['calendrier', '.bande'], ['arbres', '.arbre'], ['arbres/43', '.bande'], ['arbres/9001', '.bande'], ['arbres/9102', '.bande'], ['conseils', '.bande'], ['journal', '.entree'], ['journal/jardinier', '.passage'], ['conseils/documents', '.rangee'], ['reglages', 'h2']]) {
    await p.goto(`${URL_APP}#/${page}`);
    await p.locator(attendre).first().waitFor();
    await ouvrirTout(p);
    const { textes, defauts } = await illisibles(p);
    assert.ok(textes > 10, `${page} : rien à lire`);
    assert.deepEqual(defauts, [], `textes illisibles : ${page || 'accueil'}`);
  }

  // Sauvegarde, puis restauration sur un « autre appareil »
  await p.getByRole('link', { name: "Aujourd'hui" }).click();
  await p.getByRole('link', { name: 'Réglages' }).click();
  await sansBulle();
  await sansDebord(p, 'réglages');
  await cap(p, 'reglages');
  await p.getByRole('button', { name: 'Tout exporter (JSON)' }).click();
  await p.getByText(/1063 fiches/).waitFor();
  await p.getByText(/Pas connecté à Supabase/).waitFor();
  await cap(p, 'export');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: /^Enregistrer le fichier/ }).click()]);
  const sauvegarde = readFileSync(await dl.path());
  const tout = JSON.parse(sauvegarde);
  assert.ok(tout.arbres.length && tout.journal.some((j) => j.type === 'jardinier') && tout.journal.some((j) => j.photo?.startsWith('data:image')));
  assert.deepEqual([tout.fiches.length, tout.documents.length, Object.keys(tout.conseils).length], [1063, 197, 122]);
  const { p: q } = await ouvrir({ colorScheme: 'dark' });
  await q.getByRole('link', { name: 'Réglages' }).click();
  await q.locator('#restaurer').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"autre"}') });
  await q.getByText(/Rien n'a été modifié/).waitFor();
  await Promise.all([q.waitForEvent('load'), q.locator('#restaurer').setInputFiles({ name: 's.json', mimeType: 'application/json', buffer: sauvegarde })]);
  await q.getByRole('link', { name: 'Journal', exact: true }).click();
  await q.getByAltText('Photo jointe à la note').waitFor();
  await q.getByText('1 passage en décembre').waitFor();
  await q.getByRole('link', { name: 'Arbres' }).click();
  await q.getByRole('heading', { name: '53 arbres' }).waitFor();
  await cap(q, 'sombre-plan');
  await q.getByRole('link', { name: "Aujourd'hui" }).click();
  await cap(q, 'sombre-accueil');

  // Appareil déjà en service (base v3) : ses données restent, buis, haie et
  // pelouse arrivent, sans écraser une haie déjà complétée.
  const { p: v3 } = await ouvrir();
  await v3.route('**/ancienne', (r) => r.fulfill({ contentType: 'text/html', body: 'x' }));
  await v3.goto(`${URL_APP}ancienne`);
  await v3.evaluate(async () => {
    const attendre = (q) => new Promise((ok, ko) => { q.onsuccess = () => ok(q.result); q.onerror = ko; q.onblocked = ko; });
    await attendre(indexedDB.deleteDatabase('cajac-jardin'));
    const q = indexedDB.open('cajac-jardin', 3);
    q.onupgradeneeded = () => {
      for (const s of ['arbres', 'faits', 'journal', 'taches', 'fiches']) q.result.createObjectStore(s, { keyPath: 'id' });
      q.result.createObjectStore('synchro', { keyPath: 'cle' });
      q.result.createObjectStore('kv').put(['Tulipes'], 'plantes');
      const a = q.transaction.objectStore('arbres');
      a.put({ id: 7, espece: 'Pommier', variete: 'Témoin', zone: 'potager', position: 'isolé', forme: 'libre', plantation: '2020' });
      a.put({ id: 9002, espece: 'Haie', variete: 'Charmille', zone: 'fond', position: 'isolé', forme: 'libre', plantation: '2010' });
    };
    (await attendre(q)).close();
  });
  await v3.goto(`${URL_APP}#/arbres`);
  await v3.getByRole('heading', { name: '11 arbres' }).waitFor();
  for (const t of ['Pommier Témoin', 'Buis', 'Haie Charmille']) await v3.getByRole('link', { name: t }).first().waitFor();
  assert.equal(await v3.locator('a.arbre').count(), 15);
  await v3.goto(`${URL_APP}#/arbres/9001`);
  await v3.getByText('Tailler le buis').first().waitFor();
  await cap(v3, 'buis');
  await v3.goto(`${URL_APP}#/reglages`);
  await v3.locator('.bande-tete', { hasText: 'Mes autres plantes' }).click();
  assert.ok(await v3.getByLabel('Pelouse').isChecked());
  assert.ok(await v3.getByLabel('Tulipes').isChecked());
  assert.ok(!(await v3.getByLabel('Glaïeuls').isChecked()));
  // Retirer une plante, puis un arbre, avec date et explication
  await v3.getByLabel('Tulipes').click();
  await v3.getByLabel('Explication').fill('Mulots');
  await v3.getByRole('button', { name: 'Retirer Tulipes' }).click();
  await v3.getByRole('button', { name: 'Retirer Tulipes' }).waitFor({ state: 'detached' });
  assert.ok(!(await v3.getByLabel('Tulipes').isChecked()));
  await v3.goto(`${URL_APP}#/journal`);
  await v3.getByText('Tulipes : mort. Mulots').waitFor();
  await v3.goto(`${URL_APP}#/arbres/7`);
  await v3.getByText('Retirer du jardin').click();
  await v3.getByLabel('Date', { exact: true }).last().fill('2026-10-04');
  await v3.getByLabel('Explication').fill('Racines noyées');
  await cap(v3, 'retirer');
  await v3.getByRole('button', { name: 'Retirer cet arbre' }).click();
  await v3.getByRole('heading', { name: '10 arbres' }).waitFor();
  await v3.getByRole('heading', { name: 'Disparus' }).waitFor();
  await v3.getByText(/mort le .*4 octobre.*Racines noyées/).waitFor();
  await sansDebord(v3, 'disparus');
  await cap(v3, 'terrasse');
  await v3.getByRole('link', { name: 'Pommier Témoin' }).click();
  await v3.getByRole('button', { name: 'Remettre dans le jardin' }).click();
  await v3.getByText('Son année').waitFor();
  // Insectes récents, avec leurs liens
  await v3.goto(`${URL_APP}#/calendrier`);
  await v3.getByRole('button', { name: /^juillet/ }).click();
  await v3.getByText('Vider les eaux stagnantes').first().waitFor();
  await v3.locator('.bande-tete', { hasText: 'À surveiller' }).click();
  await v3.locator('.b-maladies summary', { hasText: 'Moustique tigre' }).first().click();
  await v3.getByText(/Bacillus thuringiensis israelensis/).first().waitFor();
  await sansDebord(v3, 'insectes');
  await cap(v3, 'insectes');
  // Version 5 déjà installée : le palmier passe de « à planter » à planté.
  const { p: v5 } = await ouvrir();
  await v5.route('**/ancienne', (r) => r.fulfill({ contentType: 'text/html', body: 'x' }));
  await v5.goto(`${URL_APP}ancienne`);
  await v5.evaluate(async () => {
    const attendre = (q) => new Promise((ok, ko) => { q.onsuccess = () => ok(q.result); q.onerror = ko; });
    await attendre(indexedDB.deleteDatabase('cajac-jardin'));
    const q = indexedDB.open('cajac-jardin', 5);
    q.onupgradeneeded = () => {
      for (const s of ['arbres', 'faits', 'journal', 'taches', 'fiches']) q.result.createObjectStore(s, { keyPath: 'id' });
      q.result.createObjectStore('synchro', { keyPath: 'cle' });
      q.result.createObjectStore('kv').put([], 'plantes');
      q.transaction.objectStore('arbres').put({ id: 9111, espece: 'Palmier', variete: '', zone: 'à préciser', position: 'à préciser', forme: 'libre', plantation: '', aPlanter: true });
    };
    (await attendre(q)).close();
  });
  await v5.goto(`${URL_APP}#/arbres`);
  await v5.getByRole('heading', { name: '3 arbres' }).waitFor();
  await v5.getByRole('heading', { name: 'Devant' }).waitFor();
  await cap(v5, 'plan-v5');
  await v5.getByText('Palmier').click();
  await v5.getByText('Plus de 20 ans.').waitFor();
  await cap(v5, 'palmier');
  await v3.goto(`${URL_APP}#/calendrier`);
  await v3.getByRole('button', { name: /^septembre/ }).click();
  await v3.locator('.depliable > summary', { hasText: 'Tailler les haies persistantes' }).click();
  await v3.locator('.depliable[open] .sources > summary', { hasText: '4 pages web, hors de tes livres' }).click();
  await sansDebord(v3, 'haies');
  await cap(v3, 'haies');

  // Hors ligne : l'app s'ouvre et garde sa prévision
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.waitForTimeout(500);
  await p.reload();
  await c.setOffline(true);
  await p.goto(URL_APP);
  await p.getByText("Gel, jusqu'à −3 °C").waitFor();

  // Météo en panne dès le premier lancement : message clair, app utilisable
  const { p: r } = await ouvrir({}, (x) => x.fulfill({ status: 500, json: { error: true, reason: 'panne' } }));
  await r.getByText(/Météo injoignable/).waitFor();
  await r.getByRole('button', { name: 'Actualiser' }).waitFor();
  await cap(r, 'sans-meteo');
  const { p: g } = await ouvrir({ viewport: { width: 1200, height: 850 } });
  await g.getByText(/^Gel, jusqu/).waitFor();
  await cap(g, 'bureau');
  const { p: s } = await ouvrir({ viewport: { width: 340, height: 700 } });
  await s.getByText(/^Gel, jusqu/).waitFor();
  await sansDebord(s, 'accueil 340 px');
  assert.deepEqual(erreurs, []);
  console.log('Parcours complet : OK');
} catch (e) {
  console.log('Erreurs de page :', erreurs);
  throw e;
} finally {
  await nav.close();
  await serveur.close();
}
process.exit(0);
