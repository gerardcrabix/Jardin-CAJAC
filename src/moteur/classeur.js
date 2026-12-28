// Fabrique un classeur Excel (.xlsx) sans bibliothèque : quelques fichiers XML
// dans une archive zip non compressée. Fonctions pures, sauf « remettre ».
const code = new TextEncoder();
const TABLE = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
const crc32 = (o) => {
  let c = 0xffffffff;
  for (const b of o) c = TABLE[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const octets = (...champs) => champs.flatMap(([v, n]) => Array.from({ length: n }, (_, i) => (v >>> (8 * i)) & 255));

function zip(fichiers) {
  const corps = [];
  const index = [];
  let position = 0;
  let tailleIndex = 0;
  for (const [nom, texte] of fichiers) {
    const [n, d] = [code.encode(nom), code.encode(texte)];
    // Noms en UTF-8, date fixe au 1er janvier 1980, aucune compression.
    const commun = octets([20, 2], [0x800, 2], [0, 2], [0, 2], [33, 2], [crc32(d), 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2]);
    const tete = [...octets([0x04034b50, 4]), ...commun];
    const fiche = [...octets([0x02014b50, 4], [20, 2]), ...commun, ...octets([0, 2], [0, 2], [0, 2], [0, 4], [position, 4])];
    corps.push(Uint8Array.from(tete), n, d);
    index.push(Uint8Array.from(fiche), n);
    position += tete.length + n.length + d.length;
    tailleIndex += fiche.length + n.length;
  }
  const fin = octets([0x06054b50, 4], [0, 2], [0, 2], [fichiers.length, 2], [fichiers.length, 2], [tailleIndex, 4], [position, 4], [0, 2]);
  return new Blob([...corps, ...index, Uint8Array.from(fin)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

const xml = (s) =>
  String(s)
    .replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
    .replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const TETE = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PAQUET = 'http://schemas.openxmlformats.org/package/2006';

// Styles, dans l'ordre de cellXfs plus bas.
export const S = { normal: 0, titre: 1, date: 2, heures: 3, paye: 4, du: 5, total: 6, totalHeures: 7 };
const STYLES = `${TETE}<styleSheet ${NS}><numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="0.00"/></numFmts>
<fonts count="5"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF1F6B45"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFB9430A"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${['FF1F6B45', 'FFDCECD8', 'FFFFE6D6'].map((c) => `<fill><patternFill patternType="solid"><fgColor rgb="${c}"/></patternFill></fill>`).join('')}</fills>
<borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs>
<cellXfs count="8">${[[0, 0, 0], [0, 1, 2], [164, 0, 0], [165, 0, 0], [0, 2, 3], [0, 3, 4], [0, 4, 0], [165, 4, 0]].map(([n, f, r]) => `<xf numFmtId="${n}" fontId="${f}" fillId="${r}" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"/>`).join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

const colonne = (i) => String.fromCharCode(65 + i);
// Une cellule : texte, nombre, ou [valeur, style].
const cellule = (c, ref) => {
  const [v, s] = Array.isArray(c) ? c : [c, S.normal];
  if (v === '' || v == null) return '';
  return typeof v === 'number' ? `<c r="${ref}" s="${s}"><v>${v}</v></c>` : `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
};
const feuille = ({ largeurs, lignes }) => `${TETE}<worksheet ${NS}><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${largeurs.map((l, i) => `<col min="${i + 1}" max="${i + 1}" width="${l}" customWidth="1"/>`).join('')}</cols><sheetData>${lignes.map((L, y) => `<row r="${y + 1}">${L.map((c, x) => cellule(c, `${colonne(x)}${y + 1}`)).join('')}</row>`).join('')}</sheetData></worksheet>`;

// Date AAAA-MM-JJ vers le numéro de jour d'Excel.
export const jourExcel = (d) => Date.parse(`${d}T00:00:00Z`) / 864e5 + 25569;

export function classeur(feuilles) {
  const n = feuilles.map((_, i) => i + 1);
  return zip([
    ['[Content_Types].xml', `${TETE}<Types xmlns="${PAQUET}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${n.map((i) => `<Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${TETE}<Relationships xmlns="${PAQUET}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${TETE}<workbook ${NS} xmlns:r="${REL}"><sheets>${feuilles.map((f, i) => `<sheet name="${xml(f.nom)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${TETE}<Relationships xmlns="${PAQUET}/relationships">${n.map((i) => `<Relationship Id="rId${i}" Type="${REL}/worksheet" Target="worksheets/sheet${i}.xml"/>`).join('')}<Relationship Id="rId${n.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', STYLES],
    ...feuilles.map((f, i) => [`xl/worksheets/sheet${i + 1}.xml`, feuille(f)]),
  ]);
}

// Téléphone : feuille de partage (Fichiers, Mail…). Ordinateur : téléchargement.
export async function remettre(blob, nom) {
  const fichier = new File([blob], nom, { type: blob.type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier] });
      return true;
    } catch (e) {
      if (e.name === 'AbortError') return false;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nom;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
  return true;
}
