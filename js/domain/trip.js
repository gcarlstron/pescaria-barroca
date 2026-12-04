// Datas, horários e contato da viagem (a partir da configuração).
import {nextOrder, uid} from '../core/format.js';

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const DAY_MS = 864e5;

/** "2026-12-12" → Date local (sem fuso). */
export function parseDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  return m ? new Date(+m[1], m[2] - 1, +m[3]) : null;
}

const dayMonth = d => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');

/** "12 e 13 de dezembro", "12 a 14 de dezembro" ou "30/12 a 02/01". */
export function dateRange(config) {
  const a = parseDate(config.dateStart), b = parseDate(config.dateEnd) || a;
  if (!a) return '';
  if (+a === +b) return `${a.getDate()} de ${MONTHS[a.getMonth()]}`;
  if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear())
    return `${a.getDate()} ${Math.round((b - a) / DAY_MS) === 1 ? 'e' : 'a'} ${b.getDate()} de ${MONTHS[a.getMonth()]}`;
  return `${dayMonth(a)} a ${dayMonth(b)}`;
}

/** Quantos dias a viagem tem (1 a 7). Sem data, assume 2. */
export function numDays(config) {
  const a = parseDate(config.dateStart), b = parseDate(config.dateEnd);
  if (!a) return 2;
  if (!b || b < a) return 1;
  return Math.min(7, Math.round((b - a) / DAY_MS) + 1);
}

/** Rótulo do dia k da viagem: "Sábado 12/12" ou, curto, "sáb 12/12". */
export function dayLabel(config, k, short = false) {
  const a = parseDate(config.dateStart);
  if (!a) return 'Dia ' + k;
  const d = new Date(a.getFullYear(), a.getMonth(), a.getDate() + k - 1);
  const name = WEEKDAYS[d.getDay()];
  return (short ? name.slice(0, 3).toLowerCase() : name) + ' ' + dayMonth(d);
}

/** "2026-12-12" → "Sábado 12/12" (ou "sáb 12/12", curto). */
export function weekdayLabel(isoDate, short = false) {
  const d = parseDate(isoDate);
  if (!d) return isoDate || '';
  const name = WEEKDAYS[d.getDay()];
  return (short ? name.slice(0, 3).toLowerCase() : name) + ' ' + dayMonth(d);
}

/** "08:00" → "8h", "08:30" → "8h30". */
export function hourText(t) {
  const m = /^(\d{1,2}):(\d{2})/.exec(t || '');
  return m ? `${+m[1]}h${m[2] === '00' ? '' : m[2]}` : (t || '');
}

/** Telefone em formato internacional para o wa.me (55 + DDD + número), ou vazio. */
export function phoneDigits(phone) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.length === 10 || d.length === 11) d = '55' + d;
  return d.length >= 12 ? d : '';
}

/** Texto da contagem regressiva até a chegada planejada. */
export function countdownText(config, now = new Date()) {
  const start = parseDate(config.dateStart);
  if (!start) return '';
  const m = /^(\d{1,2}):(\d{2})/.exec(config.arrival || '');
  if (m) start.setHours(+m[1], +m[2]);
  const end = parseDate(config.dateEnd) || parseDate(config.dateStart);
  end.setHours(23, 59);
  if (now < start) {
    const ms = start - now, d = Math.floor(ms / DAY_MS), h = Math.floor(ms % DAY_MS / 36e5);
    return d > 0 ? `⏳ faltam ${d} dia${d > 1 ? 's' : ''} e ${h}h` : `⏳ faltam ${h}h${String(Math.floor(ms % 36e5 / 6e4)).padStart(2, '0')}`;
  }
  return now <= end ? '🎣 É hoje! Boa pescaria' : '🐟 Até a próxima!';
}

export const tripSubtitle = data => [
  data.config.city, dateRange(data.config), data.people.length ? data.people.length + ' pessoas' : '', data.config.lodging,
].filter(Boolean).join(' · ');

/** Roteiro ordenado por dia e pela ordem de criação. */
export const sortedSchedule = data => data.schedule.slice().sort((a, b) => ((+a.day || 1) - (+b.day || 1)) || ((a.order ?? 0) - (b.order ?? 0)));

export const newActivity = data => ({id: 's' + uid(), day: 1, time: '', text: 'Nova atividade', order: nextOrder(data.schedule)});
