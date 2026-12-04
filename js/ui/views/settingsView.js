// Aba Ajustes: sincronização, viagem, pessoas, roteiro, dicas e dados.
import {newPerson, sortedPeople} from '../../domain/people.js';
import {dayLabel, newActivity, numDays, sortedSchedule} from '../../domain/trip.js';
import {dataCard} from '../components/dataCard.js';
import {installCard} from '../components/installCard.js';
import {syncCard} from '../components/syncCard.js';
import {checked, esc, selected} from '../html.js';
import {withComponents} from '../View.js';

/** Campo da configuração da viagem (input ou textarea). */
function configField(ctx, key, label, {full = false, type = 'text', area = false, rows = 3, placeholder = ''} = {}) {
  const value = esc(ctx.data.config[key]);
  const control = area
    ? `<textarea id="cfg-${key}" data-f="cfg.${key}" data-live rows="${rows}">${value}</textarea>`
    : `<input type="${type}" id="cfg-${key}" data-f="cfg.${key}" value="${value}"${placeholder ? ` placeholder="${esc(placeholder)}"` : ''}>`;
  return `<label class="${full ? 'full' : ''}">${label}${control}</label>`;
}

function tripCard(ctx) {
  const f = (key, label, opts) => configField(ctx, key, label, opts);
  return `<div class="card">
    <h2>Viagem</h2>
    <div class="fields">
      ${f('title', 'Nome da viagem', {full: true})}
      ${f('city', 'Cidade')}
      ${f('lodging', 'Hospedagem', {placeholder: '2 chalés'})}
      ${f('place', 'Local / endereço', {full: true})}
      ${f('dateStart', 'Primeiro dia', {type: 'date'})}
      ${f('dateEnd', 'Último dia', {type: 'date'})}
      ${f('arrival', 'Chegada planejada', {type: 'time'})}
      ${f('phone', 'WhatsApp do local')}
      ${f('checkin', 'Check-in')}
      ${f('checkout', 'Check-out')}
      ${f('mapsQuery', 'Busca no Google Maps / Waze', {full: true})}
      ${f('included', 'O que está incluso', {full: true, area: true, rows: 2})}
      ${f('structure', 'Estrutura do local', {full: true, area: true, rows: 2})}
      ${f('coords', 'Coordenadas para a previsão do tempo (opcional; vazio usa a cidade)', {full: true, placeholder: '-23.93, -47.07'})}
      ${f('weather', 'Clima manual (aparece quando não há previsão automática; uma linha por dia)', {full: true, area: true, rows: 3})}
      ${f('weatherNote', 'Observação do clima', {full: true})}
    </div>
  </div>`;
}

function peopleCard(ctx) {
  const rows = sortedPeople(ctx.data).map(p => {
    const id = esc(p.id);
    return `<div class="prow">
      <input type="text" class="name" id="pname-${id}" data-f="p.name" data-id="${id}" value="${esc(p.name)}" aria-label="Nome">
      <label class="sw"><input type="checkbox" data-f="p.alcohol" data-id="${id}" ${checked(p.alcohol)}> bebe</label>
      ${ctx.canWrite ? `<button class="x" data-act="deletePerson" data-id="${id}" aria-label="Remover ${esc(p.name)}">×</button>` : '<span></span>'}
      <input type="text" class="pix" data-f="p.pix" data-id="${id}" value="${esc(p.pix)}" placeholder="Chave Pix (celular com +55, CPF, e-mail ou aleatória)" aria-label="Chave Pix de ${esc(p.name)}">
    </div>`;
  }).join('');
  return `<div class="card">
    <div class="cat-h"><h2>Pessoas</h2><span class="muted small">${ctx.data.people.length} no grupo</span></div>
    <p class="muted small">Todo mundo entra no rateio. Desmarque "bebe" para quem não divide a bebida alcoólica.</p>
    ${rows}
    ${ctx.canWrite ? '<div class="btns"><button class="btn" data-act="addPerson">+ Adicionar pessoa</button></div>' : ''}
  </div>`;
}

function scheduleCard(ctx) {
  const c = ctx.data.config;
  const dayOptions = current => {
    const max = Math.max(numDays(c), +current || 1);
    return [...Array(max).keys()].map(k => `<option value="${k + 1}" ${selected(+current === k + 1)}>${esc(dayLabel(c, k + 1, true))}</option>`).join('');
  };
  const rows = sortedSchedule(ctx.data).map(s => {
    const id = esc(s.id);
    return `<div class="srow">
      <select data-f="sch.day" data-id="${id}" aria-label="Dia">${dayOptions(s.day)}</select>
      <input type="text" data-f="sch.time" data-id="${id}" value="${esc(s.time)}" placeholder="Horário" aria-label="Horário">
      ${ctx.canWrite ? `<button class="x" data-act="deleteActivity" data-id="${id}" aria-label="Remover atividade">×</button>` : '<span></span>'}
      <input type="text" class="txt" id="sched-${id}" data-f="sch.text" data-id="${id}" value="${esc(s.text)}" placeholder="O que acontece" aria-label="Atividade">
    </div>`;
  }).join('');
  return `<div class="card">
    <h2>Roteiro</h2>
    <p class="muted small">Horário é texto livre (ex.: 8h, Tarde, até 12h). Os dias seguem as datas da viagem.</p>
    ${rows || '<p class="empty small">Nenhuma atividade.</p>'}
    ${ctx.canWrite ? '<div class="btns"><button class="btn" data-act="addActivity">+ Adicionar atividade</button></div>' : ''}
  </div>`;
}

const tipsCard = ctx => `<div class="card">
  <h2>Dicas para o grupo</h2>
  <div class="fields plain">${configField(ctx, 'tips', 'Uma dica por linha. O texto antes de ":" fica em negrito.', {full: true, area: true, rows: 7})}</div>
</div>`;

const LISTS_HINT = `<div class="card">
  <h2>Checklist e compras</h2>
  <p class="small">Para editar os itens do checklist, abra o <button class="linkbtn" data-act="goto" data-tab="check">Checklist</button> e toque em "Editar itens".
  Os itens de compra se editam tocando neles em <button class="linkbtn" data-act="goto" data-tab="compras">Compras</button>.</p>
</div>`;

/** Depois de criar um registro, deixa o campo de texto dele selecionado para digitar. */
const selectAfterRender = id => setTimeout(() => document.getElementById(id)?.select(), 60);

/** @type {import('../View.js').View} */
export const settingsView = withComponents({
  id: 'ajustes', label: 'Ajustes', icon: '⚙️',

  render(ctx) {
    const readOnly = ctx.canWrite ? '' : '<div class="card note small">O banco recusou a gravação, então os dados estão só para leitura. Confira as regras do Firestore.</div>';
    return syncCard.render(ctx) + installCard.render(ctx) + readOnly + tripCard(ctx) + peopleCard(ctx) + scheduleCard(ctx) + tipsCard(ctx) + LISTS_HINT + dataCard.render(ctx);
  },

  actions: {
    addPerson(ctx) {
      const person = newPerson(ctx.data);
      ctx.store.create('people', person);
      selectAfterRender('pname-' + person.id);
    },
    async deletePerson(ctx, el) {
      const id = el.dataset.id, person = ctx.data.people.find(p => p.id === id);
      if (!person || !await ctx.ui.confirm(`Remover ${person.name} do grupo? Os itens sob responsabilidade dessa pessoa ficam sem responsável.`, 'Remover')) return;
      ctx.store.remove('people', id);
      ctx.data.items.filter(i => i.resp === id).forEach(i => ctx.store.patch('items', i.id, {resp: ''}));
      ctx.data.checklist.filter(c => c.w === id).forEach(c => ctx.store.patch('checklist', c.id, {w: ''}));
    },
    addActivity(ctx) {
      const activity = newActivity(ctx.data);
      ctx.store.create('schedule', activity);
      selectAfterRender('sched-' + activity.id);
    },
    deleteActivity: (ctx, el) => ctx.store.remove('schedule', el.dataset.id),
  },
}, syncCard, installCard, dataCard);
