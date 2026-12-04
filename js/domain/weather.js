// Previsão do tempo: tradução dos códigos, quais dias já têm previsão e alertas para a pescaria.
// Funções puras; quem busca os dados é o WeatherService.
import {parseDate} from './trip.js';

/** O serviço de previsão (Open-Meteo) prevê até 16 dias à frente, contando hoje. */
export const MAX_FORECAST_DAYS = 16;

/** Códigos de tempo da OMM usados pelo Open-Meteo. */
const CODES = {
  0: ['Céu limpo', '☀️'], 1: ['Poucas nuvens', '🌤️'], 2: ['Parcialmente nublado', '⛅'], 3: ['Nublado', '☁️'],
  45: ['Neblina', '🌫️'], 48: ['Neblina com geada', '🌫️'],
  51: ['Garoa fraca', '🌦️'], 53: ['Garoa', '🌦️'], 55: ['Garoa forte', '🌧️'], 56: ['Garoa congelante', '🌧️'], 57: ['Garoa congelante forte', '🌧️'],
  61: ['Chuva fraca', '🌦️'], 63: ['Chuva', '🌧️'], 65: ['Chuva forte', '🌧️'], 66: ['Chuva congelante', '🌧️'], 67: ['Chuva congelante forte', '🌧️'],
  71: ['Neve fraca', '🌨️'], 73: ['Neve', '🌨️'], 75: ['Neve forte', '🌨️'], 77: ['Grãos de neve', '🌨️'],
  80: ['Pancadas de chuva fracas', '🌦️'], 81: ['Pancadas de chuva', '🌧️'], 82: ['Pancadas de chuva fortes', '🌧️'],
  85: ['Pancadas de neve', '🌨️'], 86: ['Pancadas de neve fortes', '🌨️'],
  95: ['Trovoadas', '⛈️'], 96: ['Trovoadas com granizo', '⛈️'], 97: ['Trovoadas fortes', '⛈️'], 99: ['Trovoadas com granizo forte', '⛈️'],
};

export function describeCode(code) {
  const [label, icon] = CODES[code] || ['Sem descrição', '🌡️'];
  return {label, icon, thunder: code >= 95, rain: (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95};
}

const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/**
 * Quais dias da viagem já podem ser previstos hoje.
 * @returns {{state: 'no-dates'|'past'|'too-early'|'ok', start?: string, end?: string, availableFrom?: Date}}
 */
export function forecastWindow(config, now = new Date()) {
  const tripStart = parseDate(config.dateStart);
  if (!tripStart) return {state: 'no-dates'};
  const tripEnd = parseDate(config.dateEnd) && parseDate(config.dateEnd) >= tripStart ? parseDate(config.dateEnd) : tripStart;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const lastForecastDay = addDays(today, MAX_FORECAST_DAYS - 1);
  if (tripEnd < today) return {state: 'past'};
  if (tripStart > lastForecastDay) return {state: 'too-early', availableFrom: addDays(tripStart, -(MAX_FORECAST_DAYS - 1))};
  const start = tripStart < today ? today : tripStart;
  const end = tripEnd > lastForecastDay ? lastForecastDay : tripEnd;
  return {state: 'ok', start: iso(start), end: iso(end)};
}

/** Converte a resposta diária do Open-Meteo em uma lista de dias. */
export function parseForecast(json) {
  const d = json && json.daily;
  if (!d || !Array.isArray(d.time)) throw new Error('Resposta sem previsão diária');
  const at = (key, i) => (Array.isArray(d[key]) && d[key][i] != null ? d[key][i] : null);
  return d.time.map((date, i) => ({
    date,
    code: at('weather_code', i),
    tmax: at('temperature_2m_max', i),
    tmin: at('temperature_2m_min', i),
    rainProb: at('precipitation_probability_max', i),
    rainMm: at('precipitation_sum', i),
    windMax: at('wind_speed_10m_max', i),
    sunrise: at('sunrise', i),
    sunset: at('sunset', i),
  }));
}

/** "2026-12-12T05:16" → minutos desde a meia-noite. */
const minutesOf = isoTime => {
  const m = /T(\d{2}):(\d{2})/.exec(isoTime || '');
  return m ? +m[1] * 60 + +m[2] : null;
};
const clock = minutes => {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return `${h}h${m ? String(m).padStart(2, '0') : ''}`;
};

/**
 * Melhores horários de pesca de barranco: a luz baixa do amanhecer e do entardecer.
 * Manhã: 30 min antes do nascer até 2 h depois. Tarde: 1h30 antes do pôr do sol até 1 h depois.
 * @returns {{sunrise: string, sunset: string, morning: string, evening: string} | null}
 */
export function bestTimes(day) {
  const rise = minutesOf(day.sunrise), set = minutesOf(day.sunset);
  if (rise == null || set == null) return null;
  return {
    sunrise: clock(rise), sunset: clock(set),
    morning: `${clock(rise - 30)} às ${clock(rise + 120)}`,
    evening: `${clock(set - 90)} às ${clock(set + 60)}`,
  };
}

/** Alertas práticos para quem vai pescar de barranco naquele dia. */
export function dayAdvice(day) {
  const out = [];
  if (describeCode(day.code).thunder) out.push('Trovoada: ao primeiro trovão, recolham as varas da água.');
  if (day.rainProb >= 60) out.push('Chuva provável: capa de chuva e saco estanque para o celular.');
  if (day.tmin != null && day.tmin <= 15) out.push('Noite fria: levem agasalho.');
  if (day.windMax != null && day.windMax >= 30) out.push('Vento forte: arremessos a favor do vento e cuidado com o guarda-sol.');
  return out;
}

const round = v => (v == null ? '–' : Math.round(v));

/** Resumo curto de um dia, ex.: "⛈️ Trovoadas · 18° a 26° · chuva 80% (12 mm)". */
export function daySummary(day) {
  const {label, icon} = describeCode(day.code);
  const rain = day.rainProb != null ? ` · chuva ${round(day.rainProb)}%${day.rainMm ? ` (${round(day.rainMm)} mm)` : ''}` : '';
  return `${icon} ${label} · ${round(day.tmin)}° a ${round(day.tmax)}°${rain}`;
}

/** Nome da cidade para buscar as coordenadas: "Juquitiba/SP" → "Juquitiba". */
export const cityQuery = city => String(city || '').split(/[/,-]/)[0].trim();

/** Coordenadas digitadas em Ajustes ("-23.93, -47.07"), ou null. */
export function parseCoordinates(text) {
  const m = /^\s*(-?\d+(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d+(?:[.,]\d+)?)\s*$/.exec(text || '');
  if (!m) return null;
  const lat = parseFloat(m[1].replace(',', '.')), lon = parseFloat(m[2].replace(',', '.'));
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? {lat, lon} : null;
}
