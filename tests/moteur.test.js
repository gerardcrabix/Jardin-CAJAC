import test from 'node:test';
import assert from 'node:assert/strict';
import { REGLES, TRAVAUX } from '../src/donnees/regles.js';
import { readFileSync } from 'node:fs';
import { THEMES, versLot, assembler, chercher, cleDe, clesDuJardin, conflit, estAMoi, plantesDesFiches, themeDe } from '../src/moteur/fiches.js';
import { alertesMeteo, joursAEviter } from '../src/moteur/alertes.js';
import { MULTIPLICATION } from '../src/donnees/regles.js';
import { PARASITES } from '../src/donnees/parasites.js';
import { ARBRES_INITIAUX, PLANTES_AJOUTEES, PLANTES_INITIALES, FAITS_INITIAUX, HAIES_AJOUTEES, POTS_AJOUTES } from '../src/donnees/inventaire.js';
import { ciblesDe, debutSaison, evaluer, planifier, surveiller, normaliserEspece, prochainGel, repartir, resumeCibles, decalage } from '../src/moteur/moteur.js';
import { lireReponse, urlMeteo, picto } from '../src/moteur/meteo.js';
import { ajouterJours, ecartJours } from '../src/moteur/dates.js';

const serie = (auj, n, f = {}, debut = 0) =>
  Array.from({ length: n }, (_, i) => ({ d: ajouterJours(auj, i + debut), tmin: 4, tmax: 9, pluie: 0, sol: 6, ...(typeof f === 'function' ? f(i + debut) : f) }));
const ctx = (auj, o = {}) => ({ auj, arbres: ARBRES_INITIAUX, plantes: PLANTES_INITIALES, faits: [], offsets: {}, reports: {}, jours: serie(auj, 16), ...o });
const de = (plan, id) => plan.find((p) => p.regle.id === id);

test('données : reprise complète et cohérente', () => {
  assert.equal(ARBRES_INITIAUX.length, 42);
  assert.equal(new Set(ARBRES_INITIAUX.map((a) => a.id)).size, 42);
  assert.equal(REGLES.length, 68);
  assert.equal(new Set(REGLES.map((r) => r.id)).size, 68);
  assert.equal(PARASITES.length, 26);
  assert.equal(Object.keys(TRAVAUX).length, 12);
  for (const r of [...REGLES, ...PARASITES]) {
    assert.ok(r.especes || r.plantes || r.jardin, r.id);
    assert.ok([...r.mois, ...(r.interdit ?? [])].every((m) => m >= 1 && m <= 12), r.id);
    assert.ok(!r.mois.some((m) => r.interdit?.includes(m)), `${r.id} : mois à la fois conseillé et interdit`);
    assert.doesNotMatch(evaluer(r.decl, serie('2026-12-27', 16), '2026-12-27').why, /inconnu|NaN|undefined/, r.id);
  }
});

const lire = (f) => JSON.parse(readFileSync(new URL(`../src/donnees/${f}`, import.meta.url), 'utf8'));
const { conseils } = lire('conseils.json');
const biblio = lire('fiches.json');
const { documents } = biblio;
const FICHES = assembler(biblio, conseils);
const CHEZ_MOI = { miennes: clesDuJardin(ARBRES_INITIAUX, [...PLANTES_INITIALES, ...PLANTES_AJOUTEES]), moisActuel: 12 };
const cherche = (f) => chercher(FICHES, f, CHEZ_MOI);

test('bibliothèque : fiches complètes, sans chemin privé', () => {
  assert.equal(FICHES.length, 1063);
  assert.equal(new Set(FICHES.map((f) => f.id)).size, 1063);
  for (const f of FICHES) {
    assert.ok(f.titre && f.geste && f.methode && f.sources.length, f.id);
    for (const s of f.sources) assert.ok(documents[s.doc]?.titre === s.titre && s.page && s.resume, f.id);
  }
  assert.doesNotMatch(JSON.stringify([biblio, conseils]).replace(/"https:[^"]*"/g, ''), /file:|\.pdf|undefined/);
  assert.equal(documents.filter((_, i) => !cherche({ doc: i }).length).length, 0);
});

test('météo : un pictogramme pour chaque code WMO', () => {
  const attendu = { 0: 'soleil', 2: 'eclaircies', 3: 'nuage', 45: 'brouillard', 51: 'pluie', 63: 'pluie', 75: 'neige', 81: 'pluie', 86: 'neige', 95: 'orage' };
  for (const [c, p] of Object.entries(attendu)) assert.equal(picto(Number(c)), p, c);
  assert.equal(picto(null), null);
});

test('alertes : gel, pluie, chaleur, vent', () => {
  const plantes = [...PLANTES_INITIALES, ...PLANTES_AJOUTEES];
  const al = (auj, f, plus) => alertesMeteo(ctx(auj, { plantes, jours: serie(auj, 16, f), ...plus }));
  const un = (L, t) => L.find((x) => x.type === t);
  const dit = (L, re) => L.some((c) => re.test(c.texte));

  const g = al('2026-12-27', (i) => ({ tmin: i === 3 || i === 4 ? -5 : 4, tmax: 8, pluie: 0 }));
  assert.deepEqual(g.map((x) => x.type), ['gel']);
  assert.equal(g[0].quand, 'mer. 30 déc. et jeu. 31 déc.');
  assert.ok(dit(g[0].eviter, /taille/) && dit(g[0].eviter, /pulv/) && dit(g[0].faire, /figuier/) && dit(g[0].faire, /véranda/));
  assert.ok(!dit(g[0].faire, /fleur|tomates/));
  assert.ok(dit(un(al('2027-03-20', { tmin: -1, tmax: 9, pluie: 0 }), 'gel').faire, /fleur/));
  assert.ok(!dit(un(al('2026-12-27', { tmin: -6, tmax: 2, pluie: 0 }, { arbres: [], plantes: [] }), 'gel').faire, /agrumes|figuier/));

  const c = al('2027-07-10', (i) => ({ tmin: 18, tmax: i < 3 ? 34 : 25, pluie: 0 }));
  assert.deepEqual(c.map((x) => x.type), ['chaud']);
  assert.ok(dit(c[0].faire, /Arrose au pied/) && dit(c[0].eviter, /taille/));
  assert.equal(c[0].quand, "jusqu'au lun. 12 juil.");

  const p = al('2027-05-10', (i) => ({ tmin: 9, tmax: 16, pluie: i === 1 ? 25 : 0 }));
  assert.deepEqual(p.map((x) => x.type), ['pluie']);
  assert.ok(dit(p[0].eviter, /pulvérisation/) && dit(p[0].eviter, /argileuse/));
  assert.equal(un(al('2027-05-10', { tmin: 9, tmax: 16, pluie: 0, vent: 60 }), 'vent').quand, "jusqu'au dim. 16 mai");
  assert.deepEqual(al('2027-05-10', { tmin: 9, tmax: 20, pluie: 0 }), []);
  assert.deepEqual(alertesMeteo(ctx('2027-05-10', { plantes, jours: [] })), []);

  // Chaque source citée existe.
  const tout = [...g, ...c, ...p].flatMap((x) => [...x.eviter, ...x.faire]).filter((x) => x.src);
  for (const x of tout) assert.ok(FICHES.some((f) => f.id === x.src), x.src);
});

test('jours à éviter sur une tâche', () => {
  const r = (id) => REGLES.find((x) => x.id === id);
  const k = ctx('2026-12-27', { jours: serie('2026-12-27', 16, (i) => ({ tmin: i === 2 ? -3 : 4, tmax: 9, pluie: i === 5 ? 6 : 0 })) });
  assert.deepEqual(joursAEviter(r('R50'), k).map((x) => [x.raison, x.quand]), [['gel', 'mar. 29 déc.']]);
  assert.deepEqual(joursAEviter(r('R140'), k).map((x) => x.raison), ['gel', 'pluie', 'pluie le lendemain']);
  assert.deepEqual(joursAEviter(r('R70'), k), []);
});

test('recherche : mots, filtres et ordre', () => {
  const r = cherche({ q: 'bouture figuier' });
  assert.ok(r.length >= 4 && r.slice(0, 4).every((f) => f.cles.includes('figuier')));
  assert.deepEqual(cherche({ q: 'BOUTURAGE figuiers' }).map((f) => f.id), r.map((f) => f.id));
  assert.equal(cherche({ mois: 12 }).length, 120);
  assert.ok(cherche({ geste: 'Greffe', plante: 'pommier' }).every((f) => f.geste === 'Greffe' && f.cles.includes('pommier')));
  assert.equal(cherche({ q: 'zzzz' }).length, 0);
  const tout = cherche({});
  assert.ok(estAMoi(tout[0], CHEZ_MOI.miennes) && tout[0].mois.includes(12));
  assert.ok(!estAMoi(tout.at(-1), CHEZ_MOI.miennes));
  assert.equal(cleDe('Rosiers'), cleDe('Rosier grimpant'));
  assert.equal(cleDe('Kaki (plaqueminier)'), cleDe('Plaqueminier (kaki)'));
});

test('bibliothèque : une taille contraire au calendrier est signalée', () => {
  const f = (id) => conflit(FICHES.find((x) => x.id === id));
  assert.deepEqual(f('N425')[0].mois, [1, 2]);
  assert.ok(f('N308').length >= 3);
  assert.equal(f('N182').length, 0);
});

test('buis et haies : une seule cible, nids respectés, pages web signalées', () => {
  const arbres = [...ARBRES_INITIAUX, ...HAIES_AJOUTEES];
  const r = (id) => REGLES.find((x) => x.id === id);
  assert.equal(ciblesDe(r('W10'), { ...ctx('2027-05-25'), arbres }).length, 1);
  assert.equal(ciblesDe(r('W10'), ctx('2027-05-25')).length, 1);
  const plan = (d) => planifier(REGLES, { ...ctx(d), arbres });
  assert.equal(de(plan('2027-05-25'), 'W20').statut, 'interdit');
  assert.equal(de(plan('2027-08-10'), 'W20').statut, 'attente');
  assert.equal(de(plan('2027-08-20'), 'W20').statut, 'faire');
  const web = FICHES.filter((f) => f.id.startsWith('W') || f.id > 'P20' && f.id < 'P27');
  assert.equal(web.length, 32);
  for (const f of web) assert.ok(f.sources.every((s) => s.url?.startsWith('https://')) && /pas de tes livres/.test(f.limites), f.id);
});

test('insectes récents : tout le jardin, palmier, rythme', () => {
  const s = (auj, o) => surveiller(PARASITES, ctx(auj, o)).map((x) => x.p.id);
  assert.ok(['P21', 'P22', 'P25', 'P26'].every((i) => s('2027-07-10').includes(i)) && !s('2027-07-10').includes('P23'));
  assert.ok(s('2027-07-10', { arbres: POTS_AJOUTES }).includes('P23'));
  assert.ok(!s('2027-01-10').some((i) => i > 'P20'));
  const faits = [{ regleId: 'W41', cle: 'jardin', date: '2027-07-05' }];
  assert.equal(de(planifier(REGLES, ctx('2027-07-10', { faits })), 'W41').statut, 'fait');
  assert.equal(de(planifier(REGLES, ctx('2027-07-13', { faits })), 'W41').statut, 'faire');
});

test('agrumes en pot et arbres à planter', () => {
  const o = { arbres: [...ARBRES_INITIAUX, ...POTS_AJOUTES] };
  const r = (id) => REGLES.find((x) => x.id === id);
  // Chaque agrume est une cible, sans doublon avec la ligne « Agrumes ».
  assert.equal(ciblesDe(r('R01'), { ...ctx('2027-10-20'), ...o }).length, 9);
  assert.deepEqual(ciblesDe(r('R01'), ctx('2027-10-20')).map((c) => c.cle), ['p:Agrumes (9 pots)']);
  // Un travail déjà coché pour tous les agrumes reste fait.
  const faits = [{ regleId: 'R01', cle: 'p:Agrumes (9 pots)', date: '2027-10-16' }];
  assert.equal(de(planifier(REGLES, ctx('2027-10-20', { ...o, faits })), 'R01').statut, 'fait');
  // À planter : une tâche de plantation, mais ni récolte ni protection.
  assert.equal(ciblesDe(r('W31'), { ...ctx('2027-03-20'), ...o }).length, 2);
  assert.equal(ciblesDe(r('W33'), { ...ctx('2027-09-20'), ...o }).length, 0);
  assert.equal(ciblesDe(r('W35'), { ...ctx('2027-01-20'), ...o }).length, 1);
  assert.equal(ciblesDe(r('W34'), { ...ctx('2027-04-20'), ...o }).length, 0);
  assert.equal(ciblesDe(r('N2101'), { ...ctx('2027-04-20'), ...o }).length, 9);
  // Le palmier n'est protégé que par grand froid.
  const froid = (tmin) => de(planifier(REGLES, ctx('2027-01-20', { ...o, jours: serie('2027-01-20', 16, { tmin, tmax: 1 }) })), 'W35').statut;
  assert.deepEqual([froid(-6), froid(-9)], ['attente', 'faire']);
  assert.ok([...clesDuJardin(POTS_AJOUTES.slice(0, 9), [])].every((k) => k === 'agrume'));
});

test('travaux généraux : chaque ligne ouvre des fiches qui existent', () => {
  for (const [m, lignes] of Object.entries(TRAVAUX)) for (const { t, f } of lignes) {
    assert.ok(t && f.length, `${m} : ${t}`);
    for (const id of f) {
      const x = FICHES.find((y) => y.id === id);
      assert.ok(x ? x.methode || x.sources.length : conseils[id]?.methode && REGLES.some((r) => r.id === id), `${t} : ${id}`);
    }
  }
});

test('sources : chaque conseil a sa fiche, chaque citation un document et une page', () => {
  const titres = new Set(documents.map((d) => d.titre));
  const ids = [...REGLES, ...PARASITES, ...MULTIPLICATION].map((x) => x.id).concat(Object.keys(TRAVAUX).map((m) => `C${m.padStart(2, '0')}`));
  for (const id of ids) assert.ok(conseils[id], `${id} sans fiche`);
  for (const [id, c] of Object.entries(conseils)) {
    assert.ok(ids.includes(id) || id === 'N02', `${id} : fiche orpheline`);
    assert.ok(c.methode ? c.sources.length : !c.sources.length, `${id} : méthode et sources vont ensemble`);
    for (const s of c.sources) assert.ok(titres.has(s.titre) && s.page && s.resume, id);
  }
  for (const p of PARASITES) assert.ok(conseils[p.id].reconnaitre && conseils[p.id].prevenir && conseils[p.id].traiter, p.id);
});

test('aucun mois où une espèce serait à la fois à tailler et interdite de taille', () => {
  const tailles = REGLES.filter((r) => r.type === 'taille');
  for (const a of tailles) for (const b of tailles) {
    if (!a.especes?.some((e) => b.especes?.includes(e)) && !a.plantes?.some((e) => b.plantes?.includes(e))) continue;
    assert.ok(!a.interdit?.some((m) => b.mois.includes(m)), `${a.id} interdit, ${b.id} conseille`);
  }
});

test('récolte et abri : la date suffit, le gel rend urgent', () => {
  const t = (auj, tmin) => de(planifier(REGLES, ctx(auj, { jours: serie(auj, 16, { tmin }) })), 'R70');
  assert.equal(t('2026-10-10', 8).statut, 'attente');
  assert.equal(t('2026-10-10', 0).urgent, true);
  assert.equal(t('2026-10-28', 8).statut, 'faire');
  assert.equal(t('2026-10-28', 8).urgent, false);
});

test('date de début : agrumes et légumes pas avant la mi-mai, et sol à 18 °C', () => {
  const p = (auj, sol) => planifier(REGLES, ctx(auj, { jours: serie(auj, 16, { tmin: 12, tmax: 22, sol }) }));
  assert.equal(de(p('2027-05-05', 20), 'R02').statut, 'attente');
  assert.match(de(p('2027-05-05', 20), 'R130').why, /15 mai/);
  assert.equal(de(p('2027-05-20', 15), 'R130').statut, 'attente');
  assert.equal(de(p('2027-05-20', 19), 'R130').statut, 'faire');
  assert.equal(de(p('2027-06-02', 19), 'R02').statut, 'faire');
});

test('glaïeuls : après la première gelée, pas avant', () => {
  const g = (f) => de(planifier(REGLES, ctx('2026-11-10', { jours: serie('2026-11-10', 23, f, -7) })), 'R111');
  assert.equal(g({ tmin: 5 }).statut, 'attente');
  assert.equal(g((i) => ({ tmin: i === -3 ? -1 : 5 })).quand, "Dès aujourd'hui");
  assert.equal(g((i) => ({ tmin: i === 2 ? -1 : 5 })).quand, 'Dès ven. 13 nov.');
});

test('saison : décembre à février forme une seule période', () => {
  assert.equal(debutSaison([12, 1, 2], '2027-01-15'), '2026-12-01');
  assert.equal(debutSaison([12, 1, 2], '2026-12-27'), '2026-12-01');
  assert.equal(debutSaison([11, 2], '2027-02-10'), '2027-02-01');
  assert.equal(debutSaison([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], '2026-12-27'), '2026-01-01');
});

test('une tâche faite ne revient pas la semaine suivante, mais revient l\'année suivante', () => {
  const faits = [{ regleId: 'R50', date: '2026-12-10' }];
  assert.equal(de(planifier(REGLES, ctx('2027-01-20', { faits })), 'R50').statut, 'fait');
  assert.equal(de(planifier(REGLES, ctx('2027-12-10', { faits })), 'R50').statut, 'faire');
});

test('avancement arbre par arbre', () => {
  const faits = [{ regleId: 'R50', cle: 'a4', date: '2026-12-10' }];
  const t = de(planifier(REGLES, ctx('2026-12-27', { faits })), 'R50');
  assert.equal(t.cibles.length - t.restantes.length, 1);
  assert.ok(!t.restantes.some((c) => c.cle === 'a4'));
});

test('tâche à rythme : arrosage reproposé après 7 jours', () => {
  const c = (date) => ctx('2026-07-10', { faits: [{ regleId: 'R57', date }], jours: serie('2026-07-10', 16, { tmin: 16, tmax: 30 }) });
  assert.equal(de(planifier(REGLES, c('2026-07-04')), 'R57').statut, 'fait');
  assert.equal(de(planifier(REGLES, c('2026-07-03')), 'R57').statut, 'faire');
});

test('la pluie déjà tombée suspend l\'arrosage', () => {
  const j = serie('2026-07-10', 23, (i) => ({ tmin: 16, tmax: 30, pluie: i === -2 ? 15 : 0 }), -7);
  assert.equal(evaluer({ k: 'sec_chaud', v: 25 }, j, '2026-07-10').ok, false);
});

test('les jours passés ne déclenchent rien (défaut de l\'ancienne app)', () => {
  const vieux = serie('2026-11-28', 10, { tmin: -5 });
  const e = evaluer({ k: 'tmin_le', v: 3, h: 6 }, vieux, '2026-12-27');
  assert.equal(e.ok, false);
  assert.equal(e.sansMeteo, true);
  const mixte = serie('2026-12-27', 12, (i) => ({ tmin: i < 0 ? -5 : 8 }), -5);
  assert.equal(evaluer({ k: 'tmin_le', v: 3, h: 6 }, mixte, '2026-12-27').ok, false);
});

test('gel : urgence, tri en tête, et report ignoré', () => {
  const auj = '2026-10-20';
  const jours = serie(auj, 16, (i) => ({ tmin: i === 3 ? 0 : 9 }));
  const plan = planifier(REGLES, ctx(auj, { jours, reports: { R01: '2026-11-20' } }));
  const t = de(plan, 'R01');
  assert.equal(t.statut, 'faire');
  assert.equal(t.quand, 'Avant ven. 23 oct.');
  assert.ok(plan[0].urgent);
  assert.deepEqual(prochainGel(jours, auj, {}), { jour: '2026-10-23', tmin: 0 });
});

test('report d\'une tâche non urgente', () => {
  const plan = planifier(REGLES, ctx('2026-12-27', { reports: { R50: '2027-01-03' } }));
  assert.equal(de(plan, 'R50').statut, 'attente');
  assert.equal(de(planifier(REGLES, ctx('2027-01-03', { reports: { R50: '2027-01-03' } })), 'R50').statut, 'faire');
});

test('microclimat : la zone la plus froide décide', () => {
  const c = ciblesDe(REGLES.find((r) => r.id === 'R20'), ctx('2026-07-10'));
  assert.equal(decalage(c, { 'mur nord': -1.5, 'mur sud': 2 }), -1.5);
});

test('taille : jour sec préféré au premier jour sans gel', () => {
  const j = serie('2026-12-27', 10, (i) => ({ pluie: i < 2 ? 5 : 0 }));
  assert.equal(evaluer({ k: 'sansgel' }, j, '2026-12-27').jour, '2026-12-29');
});

test('fin décembre : prunier interdit, pommier à tailler, tâches reprises non reproposées', () => {
  const plan = planifier(REGLES, ctx('2026-12-27', { faits: FAITS_INITIAUX }));
  assert.equal(de(plan, 'R30').statut, 'interdit');
  assert.equal(de(plan, 'R50').statut, 'faire');
  assert.equal(de(plan, 'R01'), undefined);
  assert.equal(de(planifier(REGLES, ctx('2026-11-27', { faits: FAITS_INITIAUX })), 'R01').statut, 'fait');
});

test('plante retirée de la liste : plus de conseil', () => {
  assert.equal(de(planifier(REGLES, ctx('2026-12-27', { plantes: [] })), 'R110'), undefined);
});

test('parasites : hiver, agrumes sous surveillance', () => {
  assert.ok(surveiller(PARASITES, ctx('2026-12-27')).some((s) => s.p.id === 'P02'));
});

test('tâche personnelle', () => {
  const t = { id: 'T1', perso: true, titre: 'Vidanger', mois: [12] };
  assert.equal(planifier([t], ctx('2026-12-27'))[0].statut, 'faire');
  assert.equal(planifier([{ ...t, arbreId: 24 }], ctx('2026-12-27'))[0].cibles[0].arbre.espece, 'Noyer');
});

test('saisie libre d\'espèce', () => {
  const connues = ['Pommier', 'Kaki (plaqueminier)', 'Pêcher'];
  assert.equal(normaliserEspece(' pommier ', connues), 'Pommier');
  assert.equal(normaliserEspece('KAKI', connues), 'Kaki (plaqueminier)');
  assert.equal(normaliserEspece('pecher', connues), 'Pêcher');
  assert.equal(normaliserEspece('Cognassier', connues), 'Cognassier');
});

test('résumé des cibles', () => {
  const c = ciblesDe(REGLES.find((r) => r.id === 'R50'), ctx('2026-12-27'));
  assert.match(resumeCibles(c), /^\d+ pommiers, 3 poiriers$/);
});

test('météo : lecture de la réponse et URL', () => {
  const j = lireReponse({
    daily: { time: ['2026-12-27'], temperature_2m_min: [1], temperature_2m_max: [5], precipitation_sum: [0], weather_code: [3], wind_speed_10m_max: [12] },
    hourly: { time: ['2026-12-27T00:00', '2026-12-27T12:00'], soil_temperature_6cm: [4, 6] },
  });
  assert.equal(j[0].sol, 5);
  assert.throws(() => lireReponse({ error: true, reason: 'x' }), /x/);
  assert.match(urlMeteo({ lat: 48.9, lon: 2.2 }), /past_days=7/);
});

test('dates : passage à l\'heure d\'été', () => {
  assert.equal(ajouterJours('2027-03-27', 2), '2027-03-29');
  assert.equal(ecartJours('2027-03-27', '2027-03-29'), 2);
});

test('thèmes et plantes : aucune fiche perdue', () => {
  const connus = new Set(THEMES.flatMap((t) => t.gestes));
  for (const f of FICHES) assert.ok(connus.has(f.geste), f.geste);
  assert.equal(themeDe('Geste inconnu').nom, 'Arroser et entretenir');
  // Sans filtre : tout. « Mes plantes » : le jardin et les conseils généraux.
  assert.equal(cherche({}).length, FICHES.length);
  const miennes = cherche({ plante: 'miennes' });
  assert.ok(miennes.length < FICHES.length && miennes.some((f) => f.id === 'P21'));
  // Chaque fiche s'atteint par le choix d'une plante, avec le bon nombre.
  const P = plantesDesFiches(FICHES, new Map([['agrume', 'Agrumes'], ['abricotier', 'Abricotier']]));
  assert.deepEqual(P.miennes.map((p) => p.nom), ['Abricotier', 'Agrumes']);
  const toutes = Object.values(P).flat();
  assert.equal(new Set(toutes.map((p) => p.cle)).size, toutes.length);
  const vues = new Set();
  for (const p of toutes) {
    const L = cherche({ plante: p.cle });
    assert.equal(L.length, p.n, p.nom);
    for (const f of L) vues.add(f.id);
  }
  assert.equal(vues.size, FICHES.filter((f) => f.plantes.length).length);
  assert.ok(P.autres.some((p) => p.nom === 'Lavande') && P.groupes.some((p) => p.nom === 'Fruitiers'));
  assert.ok(!P.autres.some((p) => p.cle === 'abricot'));
});

test('plan : au plus six arbres de front, le moins de rangées possible', () => {
  assert.deepEqual(repartir([0, 9, 9]), [0, 3, 3]);
  assert.deepEqual(repartir([7, 3, 3]).map((k, i) => Math.ceil([7, 3, 3][i] / k)), [3, 3, 3]);
  assert.deepEqual(repartir([0, 1, 3]), [0, 1, 3]);
  assert.deepEqual(repartir([0, 0, 0]), [0, 0, 0]);
});

test('chaque plante du jardin a son dessin', async () => {
  const { readFileSync } = await import('node:fs');
  const I = await import('../src/donnees/inventaire.js');
  const { cleDe, sansAccent } = await import('../src/moteur/fiches.js');
  const code = readFileSync(new URL('../src/composants/Picto.jsx', import.meta.url), 'utf8');
  const cles = new Set([...code.matchAll(/^ {2}'?([a-z ]+?)'?: /gm)].map((m) => m[1]));
  const noms = [...I.PLANTES_INITIALES, ...I.PLANTES_AJOUTEES, ...I.AGRUMES, ...[...I.ARBRES_INITIAUX, ...I.POTS_AJOUTES, ...I.HAIES_AJOUTEES].map((a) => a.espece)];
  const sans = noms.filter((n) => !cles.has(sansAccent(n.replace(/ \(.*/, ''))) && !cles.has(cleDe(n)));
  assert.deepEqual(sans, []);
});

test('jardinier : heures lues, dites et additionnées par mois', async () => {
  const { lireHeures, direHeures, recapituler } = await import('../src/moteur/passages.js');
  assert.deepEqual(['3', '3,5', '3.25', '3h30', '3 h 30', '3 h', '45 min', '3:15'].map(lireHeures), [3, 3.5, 3.25, 3.5, 3.5, 3, 0.75, 3.25]);
  assert.deepEqual(['', '0', '25', 'trois', '3h75', '-2'].map(lireHeures), [null, null, null, null, null, null]);
  assert.deepEqual([3, 3.5, 0.75, 1 / 3, 10.0833].map(direHeures), ['3 h', '3 h 30', '45 min', '20 min', '10 h 05']);
  for (const h of [0.25, 1 / 3, 2.6, 7]) assert.equal(direHeures(lireHeures(direHeures(h))), direHeures(h));
  const p = (id, date, heures, type = 'jardinier') => ({ id, date, heures, type });
  const [a, b] = recapituler([p('1', '2026-11-30', 2), p('2', '2026-12-01', 3.5), p('3', '2026-12-15', 1 / 3), p('4', '2025-12-31', 4), p('5', '2026-12-02', 9, 'taille')]);
  assert.deepEqual([a.cle, direHeures(a.heures), a.passages.length], ['2026', '5 h 50', 3]);
  assert.deepEqual(a.mois.map((m) => [m.cle, direHeures(m.heures), m.passages.map((j) => j.id)]), [['2026-12', '3 h 50', ['3', '2']], ['2026-11', '2 h', ['1']]]);
  assert.deepEqual([b.cle, b.heures], ['2025', 4]);
  assert.deepEqual(recapituler([]), []);
});

test('jardinier : heures payées et classeur Excel', async () => {
  const { exporterPassages, recapituler } = await import('../src/moteur/passages.js');
  const { jourExcel } = await import('../src/moteur/classeur.js');
  assert.equal(jourExcel('2026-12-28'), 46384);
  const J = [{ id: '1', type: 'jardinier', date: '2026-12-01', heures: 2, texte: '=A1 & <b>', paye: true }, { id: '2', type: 'jardinier', date: '2026-12-05', heures: 3.5, texte: '' }];
  const [a] = recapituler(J);
  assert.deepEqual([a.heures, a.du, a.mois[0].du], [5.5, 3.5, 3.5]);
  const o = Buffer.from(await exporterPassages(J).arrayBuffer());
  assert.equal(o.readUInt32LE(0), 0x04034b50);
  const t = o.toString('utf8');
  for (const x of ['=A1 &amp; &lt;b&gt;', '<v>3.5</v>', 'Payé', 'À payer', 'décembre 2026', 'Total 2026']) assert.ok(t.includes(x), x);
});

test('jardinier : prévisions et absences ne comptent pas', async () => {
  const { exporterPassages, prevus, recapituler } = await import('../src/moteur/passages.js');
  const p = (id, date, x) => ({ id, type: 'jardinier', date, texte: '', ...x });
  const J = [p('1', '2026-12-01', { heures: 2 }), p('2', '2026-12-08', { absent: true }), p('3', '2027-02-01', { prevu: true }), p('4', '2027-01-05', { prevu: true }), p('5', '2026-11-03', { absent: true })];
  const L = recapituler(J);
  assert.deepEqual(L.map((a) => [a.cle, a.heures, a.du, a.passages.length, a.lignes.length]), [['2026', 2, 2, 1, 3]]);
  assert.deepEqual(L[0].mois.map((m) => [m.cle, m.heures, m.passages.length]), [['2026-12', 2, 1], ['2026-11', 0, 0]]);
  assert.deepEqual(prevus(J).map((j) => j.id), ['4', '3']);
  const t = Buffer.from(await exporterPassages(J).arrayBuffer()).toString('utf8');
  assert.ok(t.includes('Prévu') && t.includes('Pas venu') && !t.includes('NaN') && !t.includes('novembre 2026'));
});

test('jardinier : chronologie sans trou, un an de chaque côté au moins', async () => {
  const { chronologie } = await import('../src/moteur/passages.js');
  const p = (date, x) => ({ id: date, type: 'jardinier', date, texte: '', ...x });
  const vide = chronologie([], '2026-12-28');
  assert.deepEqual([vide.length, vide[0].cle, vide[12].cle, vide.at(-1).cle], [25, '2025-12', '2026-12', '2027-12']);
  const L = chronologie([p('2024-11-03', { heures: 3 }), p('2026-12-01', { heures: 4, paye: true }), p('2027-01-05', { prevu: true }), p('2028-02-01', { prevu: true })], '2026-12-28');
  assert.deepEqual([L[0].cle, L.at(-1).cle, L.length], ['2024-11', '2028-02', 40]);
  assert.deepEqual(L.find((m) => m.cle === '2027-01'), { cle: '2027-01', heures: 0, du: 0, jours: 1 });
  assert.deepEqual(L.find((m) => m.cle === '2026-12'), { cle: '2026-12', heures: 4, du: 0, jours: 0 });
});

test('export complet : chaque fiche a son texte et ses passages, livre connu', () => {
  const { documents, fiches } = versLot({ documents: biblio.documents, fiches: FICHES }, { documents: [{ id: 'neuf', titre: 'Neuf' }], fiches: [{ id: 'R50', titre: 'en ligne', resume: 'x', passages: [{ document_id: 'neuf', page: '1', resume: 'y' }] }] });
  const ids = new Set(documents.map((d) => d.id));
  assert.deepEqual([fiches.length, ids.size, documents.length], [FICHES.length, biblio.documents.length + 1, biblio.documents.length + 1]);
  assert.equal(fiches.find((f) => f.id === 'R50').titre, 'en ligne');
  for (const f of fiches) {
    assert.ok(f.resume && f.passages.length, f.id);
    for (const p of f.passages) assert.ok(ids.has(p.document_id) && p.page && p.resume, f.id);
  }
});
