// Aba Info: hospedagem, clima, contato, piracema, licença, roteiro, dicas e anotações.
import {tipsText} from '../../domain/share.js';
import {dayLabel, hourText, numDays, phoneDigits, sortedSchedule} from '../../domain/trip.js';
import {emptyGroupCard} from '../components/emptyGroupCard.js';
import {licenseCard} from '../components/licenseCard.js';
import {esc, richLines} from '../html.js';
import {withComponents} from '../View.js';

function summaryCards(c) {
  const weather = richLines(c.weather);
  return `<div class="grid3">
    <div class="card"><h3>Hospedagem${c.lodging ? ' (' + esc(c.lodging) + ')' : ''}</h3>
      ${c.arrival ? `<p><b>Chegada planejada: ${esc(dayLabel(c, 1, true))} às ${esc(hourText(c.arrival))}</b></p>` : ''}
      ${c.checkin ? `<p>Check-in: ${esc(c.checkin)}</p>` : ''}
      ${c.checkout ? `<p>Check-out: ${esc(c.checkout)}</p>` : ''}
      ${c.included ? `<p class="muted small">Incluso: ${esc(c.included)}</p>` : ''}</div>
    <div class="card"><h3>Clima previsto</h3>
      ${weather.map(l => `<p>${l}</p>`).join('') || '<p class="muted small">Sem previsão cadastrada.</p>'}
      ${c.weatherNote ? `<p class="muted small">${esc(c.weatherNote)}</p>` : ''}</div>
    <div class="card"><h3>Contato & estrutura</h3>
      ${c.phone ? `<p>WhatsApp: <span style="user-select:all">${esc(c.phone)}</span></p>` : ''}
      ${c.structure ? `<p class="muted small">${esc(c.structure)}</p>` : ''}</div>
  </div>`;
}

function contactCard(c) {
  const phone = phoneDigits(c.phone);
  const q = encodeURIComponent(c.mapsQuery || '');
  return `<div class="card">
    <h2>Como chegar e contato</h2>
    ${c.place ? `<p class="muted small">${esc(c.place)}</p>` : ''}
    <div class="btns">
      ${phone ? `<a class="btn pri" href="https://wa.me/${phone}" target="_blank" rel="noopener">💬 WhatsApp do local</a>
        <button class="btn" data-act="copyPhone">📋 Copiar telefone</button>` : ''}
      ${c.mapsQuery ? `<a class="btn" href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">🗺️ Google Maps</a>
        <a class="btn" href="https://waze.com/ul?q=${q}" target="_blank" rel="noopener">🚗 Waze</a>` : ''}
    </div>
  </div>`;
}

const PIRACEMA = `<div class="card alert">
  <h2>⚠️ Piracema (01/11 a 28/02)</h2>
  <ul class="clean">
    <li><b>Proibido capturar, transportar ou guardar espécies nativas</b> (traíra, lambari selvagem, jundiá, robalo). Se fisgar, devolva na hora.</li>
    <li><b>Permitido pescar espécies não nativas/híbridas</b> (tilápia, tucunaré, carpa, bagre-africano): cota de <b>10 kg + 1 exemplar</b> por pescador.</li>
    <li><b>Distâncias legais:</b> nada de pesca a menos de 500 m de confluências/desembocaduras nem a menos de 1.500 m de barragens, cachoeiras e corredeiras.</li>
  </ul>
</div>`;

function scheduleCard(data) {
  const c = data.config;
  const schedule = sortedSchedule(data);
  const days = [...new Set([...Array(numDays(c)).keys()].map(k => k + 1).concat(schedule.map(s => +s.day || 1)))];
  const body = days.map(d => {
    const items = schedule.filter(s => (+s.day || 1) === d);
    if (!items.length) return '';
    return `<div class="day">${esc(dayLabel(c, d))}</div><ul class="timeline">${items.map(s =>
      `<li><b>${esc(s.time)}</b><span>${esc(s.text)}</span></li>`).join('')}</ul>`;
  }).join('');
  return `<div class="card">
    <div class="cat-h"><h2>Roteiro</h2><button class="linkbtn" data-act="goto" data-tab="ajustes">editar</button></div>
    ${body || '<p class="muted small">Nenhuma atividade no roteiro. Adicione em Ajustes.</p>'}
  </div>`;
}

function tipsCard(c) {
  const tips = richLines(c.tips);
  return `<div class="card tip">
    <div class="cat-h"><h2>Dicas para o grupo</h2><button class="linkbtn" data-act="goto" data-tab="ajustes">editar</button></div>
    ${tips.length ? `<ul class="clean">${tips.map(t => `<li>${t}</li>`).join('')}</ul>` : '<p class="muted small">Nenhuma dica cadastrada.</p>'}
    <div class="btns"><button class="btn" data-act="shareTips">📤 Copiar resumo para o WhatsApp</button></div>
  </div>`;
}

function notesCard(ctx) {
  return `<div class="card">
    <h2>Anotações</h2>
    <textarea id="notes" data-f="cfg.notes" data-live placeholder="Pix do organizador, placas dos carros, quem vai com quem...">${esc(ctx.data.config.notes)}</textarea>
    ${ctx.store.isShared ? '<p class="muted small" style="margin-top:6px">Todo mundo do grupo vê estas anotações.</p>' : ''}
  </div>`;
}

/** @type {import('../View.js').View} */
export const infoView = withComponents({
  id: 'info', label: 'Info', icon: 'ℹ️',
  render(ctx) {
    const c = ctx.data.config;
    return emptyGroupCard.render(ctx) + summaryCards(c) + contactCard(c) + PIRACEMA
      + licenseCard.render(ctx) + scheduleCard(ctx.data) + tipsCard(c) + notesCard(ctx);
  },
  actions: {
    copyPhone: ctx => ctx.ui.copy(ctx.data.config.phone),
    shareTips: ctx => ctx.ui.copy(tipsText(ctx.data)),
  },
}, emptyGroupCard, licenseCard);
