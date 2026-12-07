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

/** Previsão por hora só aparece quando o dia está a até 7 dias (antes disso ela muda muito). */
export const HOURLY_DETAIL_DAYS = 7;

/** Horas do dia (local) que interessam para a pescaria. */
const FIRST_HOUR = 4, LAST_HOUR = 23;

/** Converte a parte por hora da resposta em {data: [horas]}. */
function parseHourly(h) {
  if (!h || !Array.isArray(h.time)) return {};
  const at = (key, i) => (Array.isArray(h[key]) && h[key][i] != null ? h[key][i] : null);
  const byDate = {};
  h.time.forEach((time, i) => {
    const [date, clock] = time.split('T');
    (byDate[date] = byDate[date] || []).push({
      hour: +clock.slice(0, 2), temp: at('temperature_2m', i), rainProb: at('precipitation_probability', i),
      rain: at('precipitation', i), code: at('weather_code', i), wind: at('wind_speed_10m', i),
      cloud: at('cloud_cover', i), pressure: at('pressure_msl', i),
    });
  });
  return byDate;
}

/** Converte a resposta do Open-Meteo em uma lista de dias (com as horas, quando vierem). */
export function parseForecast(json) {
  const d = json && json.daily;
  if (!d || !Array.isArray(d.time)) throw new Error('Resposta sem previsão diária');
  const at = (key, i) => (Array.isArray(d[key]) && d[key][i] != null ? d[key][i] : null);
  const hours = parseHourly(json.hourly);
  return d.time.map((date, i) => ({
    hours: hours[date] || [],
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

/** Dia a até 7 dias de hoje (contando hoje): a previsão por hora já vale a pena mostrar. */
export function showsHourly(day, now = new Date()) {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day.date || '');
  if (!d || !day.hours?.length) return false;
  const date = new Date(+d[1], d[2] - 1, +d[3]);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return (date - today) / 864e5 < HOURLY_DETAIL_DAYS;
}

/**
 * Nota de pesca de barranco para cada hora (0 a 100), com os motivos.
 * Luz baixa (amanhecer/entardecer) ajuda; chuva, vento e sol a pino atrapalham; trovoada zera (perigo com a vara na água).
 * Pressão caindo costuma deixar o peixe mais ativo; subindo rápido (depois de uma frente fria), mais parado.
 * @returns {Array<{hour: number, score: number, label: string, reasons: string[], temp, rainProb, code}>}
 */
export function hourlyScores(day) {
  const rise = minutesOf(day.sunrise), set = minutesOf(day.sunset);
  const hours = day.hours || [];
  return hours.filter(h => h.hour >= FIRST_HOUR && h.hour <= LAST_HOUR).map(h => {
    const reasons = [];
    let score = 50;
    const m = h.hour * 60 + 30; // meio da hora
    if (describeCode(h.code).thunder) {
      return {...h, score: 0, label: 'Evitar', reasons: ['trovoada: recolham as varas']};
    }
    if (rise != null && set != null) {
      if (m >= rise - 45 && m <= rise + 120) { score += 30; reasons.push('amanhecer'); }
      else if (m >= set - 120 && m <= set + 45) { score += 30; reasons.push('entardecer'); }
      else if (m > set + 45 || m < rise - 45) { score += 5; reasons.push('noite (bom para bagre)'); }
      else if (h.hour >= 11 && h.hour <= 15 && (h.cloud ?? 100) < 40) { score -= 15; reasons.push('sol a pino'); }
      else if ((h.cloud ?? 0) >= 70) { score += 5; reasons.push('nublado'); }
    }
    if (h.rainProb >= 70) { score -= 25; reasons.push(`chuva ${Math.round(h.rainProb)}%`); }
    else if (h.rainProb >= 40) { score -= 10; reasons.push(`chuva ${Math.round(h.rainProb)}%`); }
    if (h.wind >= 30) { score -= 15; reasons.push('vento forte'); }
    else if (h.wind >= 18) { score -= 5; reasons.push('vento'); }
    const before = hours.find(x => x.hour === h.hour - 3);
    if (before && h.pressure != null && before.pressure != null) {
      const trend = h.pressure - before.pressure;
      if (trend <= -1) { score += 10; reasons.push('pressão caindo'); }
      else if (trend >= 1.5) { score -= 10; reasons.push('pressão subindo'); }
    }
    score = Math.max(0, Math.min(100, score));
    const label = score >= 75 ? 'Ótimo' : score >= 55 ? 'Bom' : score >= 35 ? 'Regular' : 'Fraco';
    return {...h, score, label, reasons};
  });
}

/** "5h–8h"; a janela que vai até a meia-noite termina em "0h". */
export const windowLabel = w => `${w.from}h–${w.to % 24}h`;

/**
 * Melhores janelas do dia: horas seguidas com nota boa (55+), até 3, em ordem de horário.
 * @returns {Array<{from: number, to: number, score: number, label: string, reasons: string[]}>}
 */
export function bestWindows(day, {min = 55, max = 3} = {}) {
  const windows = [];
  let current = null;
  for (const h of hourlyScores(day)) {
    if (h.score < min) { current = null; continue; }
    if (current && h.hour === current.to) {
      current.to++;
      current.hours.push(h);
    } else {
      current = {from: h.hour, to: h.hour + 1, hours: [h]};
      windows.push(current);
    }
  }
  return windows
    .map(w => {
      const score = Math.round(w.hours.reduce((a, h) => a + h.score, 0) / w.hours.length);
      const reasons = [...new Set(w.hours.flatMap(h => h.reasons))].slice(0, 3);
      return {from: w.from, to: w.to, score, label: score >= 75 ? 'Ótimo' : 'Bom', reasons};
    })
    .sort((a, b) => b.score - a.score).slice(0, max)
    .sort((a, b) => a.from - b.from);
}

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
