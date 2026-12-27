// Convertit le fichier « conseils-sources.json » en src/donnees/fiches.json.
// Usage : node outils/importer-conseils.mjs chemin/conseils-sources.json
// Les liens vers les fichiers privés et le bloc « jardin » ne sont pas repris :
// ce dépôt est public. Les conseils déjà rédigés dans conseils.json gardent leur
// texte ; seuls leur titre, leurs mois et leurs plantes sont ici.
import { readFileSync, writeFileSync } from 'node:fs';

const ici = (f) => new URL(`../src/donnees/${f}`, import.meta.url);
const brut = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const { conseils } = JSON.parse(readFileSync(ici('conseils.json'), 'utf8'));
const tous = [...brut.conseils, ...brut.nouveaux_conseils];
const titre = new Map(tous.map((c) => [c.id, c.titre]));
const rang = new Map(brut.documents.map((d, i) => [d.titre, i]));
const GESTES = { P: 'Maladies et ravageurs', C: 'Calendrier', M02: 'Semis', M01: 'Semis', M03: 'Semis', M04: 'Semis', M05: 'Semis', M06: 'Bouturage', M07: 'Bouturage', M08: 'Bouturage', M09: 'Marcottage', M10: 'Rejets', M11: 'Marcottage', M12: 'Division', M13: 'Greffe', M14: 'Greffe' };
const DE_REGLE = { taille: 'Taille', soin: 'Entretien', abri: 'Protection', eau: 'Arrosage', recolte: 'Récolte et conservation', plantation: 'Plantation' };
const { REGLES } = await import(ici('regles.js'));
const type = new Map(REGLES.map((r) => [r.id, r.type]));

// « voir R20 » ne dit rien au lecteur : on met le titre.
const renvois = (s) => s.replace(/\b[RPMNC]\d{2,3}\b/g, (id) => (titre.has(id) ? `« ${titre.get(id)} »` : id));
const maj = (s) => s && s[0].toUpperCase() + s.slice(1);
const garder = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v && v.length !== 0));

const fiches = tous.map((c) => {
  const note = (c.note_verification ?? '').replace(/PRODUITS? ?: (\S)/g, (_, x) => maj(x));
  const meta = {
    id: c.id,
    titre: c.titre,
    geste: c.categorie ?? GESTES[c.id] ?? GESTES[c.id[0]] ?? DE_REGLE[type.get(c.id)],
    plantes: c.especes_ou_plantes,
    // Noyaux : mars seulement, le plan interdit de les tailler en février.
    mois: c.id === 'R32' ? [3] : c.mois,
  };
  if (!meta.geste) throw new Error(`${c.id} : geste inconnu`);
  if (conseils[c.id]) return meta;
  return garder({
    ...meta,
    methode: renvois(c.comment_faire),
    condition: [c.condition_a_observer, c.condition_meteo].filter(Boolean).map((s) => s.replace(/\.$/, '')).join('. '),
    delai: c.delai,
    desaccord: renvois(c.desaccord ?? ''),
    limites: renvois(note),
    produit: /PRODUIT/.test(c.note_verification ?? ''),
    sources: c.sources.map((s) => {
      if (!rang.has(s.titre)) throw new Error(`${c.id} : document inconnu, ${s.titre}`);
      return [rang.get(s.titre), s.page.replace('Sans pagination fixe, ', ''), s.resume, s.article ?? ''];
    }),
  });
});
const documents = brut.documents.map((d) => ({ titre: d.titre, auteur: d.auteur, annee: d.annee_ou_numero }));
const lignes = (L) => L.map((x) => JSON.stringify(x)).join(',\n');
const sortie = `{"documents":[\n${lignes(documents)}\n],\n"fiches":[\n${lignes(fiches)}\n]}\n`;
if (/file:|\\\\|CAJACX|DataZ|\.pdf|\.xlsx/i.test(sortie)) throw new Error('chemin privé détecté, rien écrit');
writeFileSync(ici('fiches.json'), sortie);
console.log(`${fiches.length} conseils, ${documents.length} documents, ${Math.round(sortie.length / 1024)} Ko`);
