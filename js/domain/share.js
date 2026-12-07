// Textos prontos para colar no WhatsApp.
import {brl, byOrder, formatNumber, labeledLines} from '../core/format.js';
import {LICENSE_URL, SECTIONS} from './catalog.js';
import {GROUP, PERSONAL, groupsOf, isPending, personalProgress, scopeOf} from './checklist.js';
import {paymentsNewestFirst, settlement, subtotal, transfers} from './finance.js';
import {missingLicenses} from './license.js';
import {personName, sortedPeople, whoName} from './people.js';
import {dateRange, dayLabel, hourText, weekdayLabel} from './trip.js';
import {bestWindows, daySummary, windowLabel} from './weather.js';

const tripTitle = data => data.config.title || 'Pescaria';

/** @param {Array} [forecast] dias da previsão automática (domain/weather), quando houver */
export function tipsText(data, forecast = []) {
  const c = data.config;
  const lines = [`🎣 *${tripTitle(data)}*`];
  const when = [c.city, dateRange(c)].filter(Boolean).join(' · ');
  if (when) lines.push('📍 ' + when);
  if (c.arrival) lines.push(`🚗 Chegada: ${dayLabel(c, 1, true)} às *${hourText(c.arrival)}*${c.checkout ? ' · check-out ' + c.checkout : ''}`);
  if (forecast.length) {
    lines.push('', '🌦️ *Previsão do tempo:*');
    forecast.forEach(d => {
      lines.push(`• ${weekdayLabel(d.date, true)}: ${daySummary(d)}`);
      const best = d.hours?.length ? bestWindows(d) : [];
      if (best.length) lines.push(`  🎣 melhores horários: ${best.map(windowLabel).join(', ')}`);
    });
  }
  lines.push('', '⚠️ *Piracema:* nativas (traíra, lambari selvagem, jundiá, robalo) voltam para a água. Não nativas: até 10 kg + 1 exemplar por pescador.');
  const missing = missingLicenses(data);
  lines.push('🪪 *Licença:* só vara de mão não precisa. Com molinete/carretilha precisa: gov.br, "Solicitar Licença de Pescador Amador", modalidade desembarcada (R$ 20).'
    + (missing.length ? ` Falta tirar: ${missing.join(', ')}.` : ''));
  lines.push(LICENSE_URL);
  labeledLines(c.tips).forEach(({label, rest}) => lines.push(label ? `• *${label}:*${rest}` : '• ' + rest));
  return lines.join('\n');
}

/** Pendências da parte aberta do checklist; na parte pessoal sem pessoa escolhida, o andamento de todos. */
export function checklistText(data, view, personId) {
  if (view === PERSONAL && !personId) {
    const lines = ['🎒 *Checklist pessoal: como está cada um*', ''];
    sortedPeople(data).forEach(p => {
      const st = personalProgress(data, p.id);
      lines.push(`${st.done === st.total ? '✅' : '⏳'} ${p.name}: ${st.done}/${st.total}`);
    });
    return lines.join('\n');
  }
  const lines = [view === GROUP ? '✅ *Checklist do grupo: o que falta*' : `🎒 *Checklist de ${personName(data, personId)}: o que falta*`];
  SECTIONS.forEach(s => {
    const pending = groupsOf(data, s.id).flatMap(g => g.items)
      .filter(i => scopeOf(i) === view && isPending(i, view, personId));
    if (!pending.length) return;
    lines.push('', `${s.icon} *${s.title}*`);
    pending.forEach(i => {
      const who = view === GROUP ? whoName(data, i.w) : '';
      lines.push(`• ${i.text}${who ? ' (' + who + ')' : ''}`);
    });
  });
  if (lines.length === 1) lines.push('Tudo pronto! 🎉');
  return lines.join('\n');
}

export function shoppingText(data) {
  const lines = [`🛒 *Compras: ${tripTitle(data)}*`];
  const items = data.items.slice().sort(byOrder);
  [...sortedPeople(data).map(p => [p.id, p.name]), ['', 'Sem responsável']].forEach(([id, name]) => {
    const mine = items.filter(i => (i.resp || '') === id);
    if (!mine.length) return;
    lines.push('', `👤 *${name}*`);
    mine.forEach(i => lines.push(`${i.bought ? '✅' : '⏳'} ${i.name}: ${formatNumber(i.qty)} ${i.unit} (${brl(subtotal(i))})`));
  });
  const s = settlement(data);
  lines.push('', `Total: *${brl(s.total)}* · por pessoa: ${brl(s.total / s.people)}`);
  return lines.join('\n');
}

export function settlementText(data) {
  const s = settlement(data), list = transfers(s.rows);
  const lines = [`💰 *Acerto: ${tripTitle(data)}*`, `Total: ${brl(s.total)}`, `Cota fixa: ${brl(s.fixed)}`];
  if (s.alcohol) lines.push(`+ bebida alcoólica (${s.drinkers} pessoas): ${brl(s.alcoholShare)}`);
  lines.push('');
  if (list.length) {
    lines.push('*Transferências:*');
    list.forEach(t => lines.push(`• ${t.from.name} → ${t.to.name}: *${brl(t.value)}*${t.to.pix ? ' (Pix: ' + t.to.pix + ')' : ''}`));
  } else lines.push('Ninguém deve nada 🎉');
  const done = paymentsNewestFirst(data);
  if (done.length) {
    lines.push('', '*Pix já feitos:*');
    done.forEach(p => lines.push(`✅ ${personName(data, p.from) || '?'} → ${personName(data, p.to) || '?'}: ${brl(p.value)}${p.note ? ' (' + p.note + ')' : ''}`));
  }
  if (s.pending.length) lines.push('', `_Ainda faltam ${s.pending.length} itens a comprar (${brl(s.pendingValue)})._`);
  return lines.join('\n');
}
