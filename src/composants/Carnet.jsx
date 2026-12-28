import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useJardin } from '../Jardin.jsx';
import { nomCourt, numero } from '../moteur/moteur.js';
import { dateLongue } from '../moteur/dates.js';
import { Icone } from './Icone.jsx';
import { Picto } from './Picto.jsx';
import * as base from '../donnees/base.js';

export const TYPES = ['observation', 'récolte', 'taille', 'traitement', 'floraison', 'plantation', 'retrait'];

// 1600 px suffisent pour identifier une maladie ; une photo d'origine pèse
// plusieurs Mo et saturerait le stockage du téléphone.
async function reduire(fichier) {
  const url = URL.createObjectURL(fichier);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const e = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * e);
    c.height = Math.round(img.naturalHeight * e);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82));
    if (!b) throw new Error();
    return b;
  } catch {
    throw new Error('photo illisible');
  } finally {
    URL.revokeObjectURL(url);
  }
}

function Photo({ blob }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url && <img src={url} alt="Photo jointe à la note" />;
}

export function SaisieJournal({ arbreId, entree, fini }) {
  const { agir, auj, arbres } = useJardin();
  const vierge = { type: 'observation', date: auj, texte: '', kg: '', arbreId: arbreId ?? '' };
  const [f, setF] = useState(entree ? { ...vierge, ...entree, kg: entree.kg ?? '', arbreId: entree.arbreId ?? '' } : vierge);
  const [occupe, setOccupe] = useState(false);
  const photo = useRef(null);
  const p = entree?.id ?? 'j';
  const champ = (k) => ({ id: `${p}-${k}`, value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  async function valider(e) {
    e.preventDefault();
    setOccupe(true);
    const fichier = photo.current.files[0];
    const ok = await agir(async () => {
      const image = fichier ? await reduire(fichier) : entree?.photo;
      const kg = Number(String(f.kg).replace(',', '.'));
      await base.ecrire('journal', {
        id: entree?.id ?? base.nouvelId(),
        type: f.type,
        date: f.date,
        texte: f.texte.trim(),
        arbreId: f.arbreId === '' ? null : Number(f.arbreId),
        ...(f.type === 'récolte' && kg > 0 ? { kg } : {}),
        ...(image ? { photo: image } : {}),
      });
    }, 'Note enregistrée');
    setOccupe(false);
    if (!ok) return;
    if (fini) return fini();
    setF(vierge);
    photo.current.value = '';
  }
  return (
    <form className="formulaire" onSubmit={valider}>
      <div className="deux">
        <label htmlFor={`${p}-type`}>Type<select {...champ('type')}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label htmlFor={`${p}-date`}>Date<input type="date" {...champ('date')} max={auj} required /></label>
      </div>
      {arbreId == null && (
        <label htmlFor={`${p}-arbreId`}>Arbre
          <select {...champ('arbreId')}><option value="">Tout le jardin</option>{arbres.map((a) => <option key={a.id} value={a.id}>{nomCourt(a.espece)} {a.variete}{numero(a)}</option>)}</select>
        </label>
      )}
      {f.type === 'récolte' && <label htmlFor={`${p}-kg`}>Poids en kg<input {...champ('kg')} inputMode="decimal" pattern="\d+([.,]\d+)?" title="Un nombre, par exemple 2,5" /></label>}
      <label htmlFor={`${p}-texte`}>Note<textarea {...champ('texte')} required={f.type !== 'récolte'} /></label>
      <label htmlFor={`${p}-photo`}>{entree?.photo ? 'Remplacer la photo' : 'Photo'}<input id={`${p}-photo`} ref={photo} type="file" accept="image/*" /></label>
      <div className="actions"><button className="plein" disabled={occupe}>{occupe ? 'Enregistrement…' : 'Enregistrer'}</button>{fini && <button type="button" onClick={fini}>Annuler</button>}</div>
    </form>
  );
}

// Icône et couleur d'une note, celles des bandes.
const SIGNE = { observation: ['loupe', 'entretien'], récolte: ['recolte', 'recolte'], taille: ['taille', 'taille'], traitement: ['soin', 'maladies'], floraison: ['soleil', 'multiplier'], plantation: ['plantation', 'plantation'], retrait: ['interdit', 'mensuel'] };

// Une note dans une bande : l'essentiel sur la ligne, la photo en grand au toucher.
export function Entree({ j, avecArbre }) {
  const { tousArbres, agir } = useJardin();
  const [edition, setEdition] = useState(false);
  const [ouvert, setOuvert] = useState(false);
  const a = tousArbres.find((x) => x.id === j.arbreId);
  if (edition) return <li className="edition"><SaisieJournal entree={j} fini={() => { setEdition(false); setOuvert(false); }} /></li>;
  const type = j.type[0].toUpperCase() + j.type.slice(1) + (j.kg ? ` de ${String(j.kg).replace('.', ',')} kg` : '');
  const arbre = a ? `${nomCourt(a.espece)} ${a.variete ?? ''}`.trim() + numero(a) : j.arbreId != null ? `Arbre n° ${j.arbreId} (supprimé)` : 'Tout le jardin';
  const [icone, couleur] = SIGNE[j.type] ?? SIGNE.observation;
  return (
    <li>
      <details className="depliable entree" onToggle={(e) => setOuvert(e.currentTarget.open)}>
        <summary>
          <span className={`pastille b-${couleur}`}><Icone nom={icone} taille={20} /></span>
          <span>
            <strong>{avecArbre && a && <Picto nom={a.espece} variete={a.variete} taille={22} />}{avecArbre ? arbre : type}</strong>
            <span className="date">{avecArbre && `${type}, `}{dateLongue(j.date)}</span>
            {j.texte && <span className="texte">{j.texte}</span>}
          </span>
          {j.photo && !ouvert && <Photo blob={j.photo} />}
        </summary>
        <div className="entree-suite">
          {j.photo && ouvert && <Photo blob={j.photo} />}
          <div className="actions">
            {avecArbre && a && <Link className="lien-simple" to={`/arbres/${a.id}`}>Voir l'arbre ›</Link>}
            <button className="lien" onClick={() => setEdition(true)}>Modifier</button>
            <button className="lien" onClick={() => agir(() => base.effacer('journal', j.id), 'Note supprimée', () => agir(() => base.ecrire('journal', j)))}>Supprimer</button>
          </div>
        </div>
      </details>
    </li>
  );
}
