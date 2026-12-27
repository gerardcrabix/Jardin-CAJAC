// Prévision Open-Meteo, appelée directement par le navigateur : gratuite pour
// un usage non commercial et sans clé. https://open-meteo.com/en/docs
import { iso } from './dates.js';

export const LIEU_DEFAUT = { nom: 'Sannois', lat: 48.972, lon: 2.258 };

export function urlMeteo({ lat, lon }) {
  const p = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code,wind_speed_10m_max',
    hourly: 'soil_temperature_6cm',
    past_days: 7,
    forecast_days: 16,
    timezone: 'Europe/Paris',
  });
  return `https://api.open-meteo.com/v1/forecast?${p}`;
}

export function lireReponse(r) {
  if (!r?.daily?.time?.length) throw new Error(r?.reason || 'réponse météo illisible');
  const sols = {};
  r.hourly?.time?.forEach((t, i) => {
    const v = r.hourly.soil_temperature_6cm?.[i];
    if (v != null) (sols[t.slice(0, 10)] ??= []).push(v);
  });
  const D = r.daily;
  return D.time.map((d, i) => ({
    d,
    tmin: D.temperature_2m_min[i],
    tmax: D.temperature_2m_max[i],
    pluie: D.precipitation_sum[i],
    code: D.weather_code?.[i] ?? null,
    vent: D.wind_speed_10m_max?.[i] ?? null,
    sol: sols[d] ? sols[d].reduce((a, b) => a + b, 0) / sols[d].length : null,
  }));
}

export async function chargerMeteo(lieu) {
  const rep = await fetch(urlMeteo(lieu), { signal: AbortSignal.timeout(20000) });
  const corps = await rep.json().catch(() => null);
  if (!rep.ok) throw new Error(corps?.reason || `erreur ${rep.status}`);
  return { releveLe: Date.now(), jour: iso(new Date()), lieu: lieu.nom, jours: lireReponse(corps) };
}

// Codes météo WMO documentés par Open-Meteo.
export function ciel(code) {
  if (code == null) return '';
  if (code === 0) return 'ciel dégagé';
  if (code <= 2) return 'éclaircies';
  if (code === 3) return 'couvert';
  if (code <= 48) return 'brouillard';
  if (code <= 57) return 'bruine';
  if (code <= 67) return 'pluie';
  if (code <= 77) return 'neige';
  if (code <= 82) return 'averses';
  if (code <= 86) return 'averses de neige';
  return 'orage';
}

// Pictogramme correspondant au texte ci-dessus.
export function picto(code) {
  const t = ciel(code);
  return (
    { 'ciel dégagé': 'soleil', éclaircies: 'eclaircies', couvert: 'nuage', brouillard: 'brouillard', neige: 'neige', 'averses de neige': 'neige', orage: 'orage' }[t] ?? (t ? 'pluie' : null)
  );
}
