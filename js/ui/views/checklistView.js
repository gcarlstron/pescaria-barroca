// Aba Checklist: parte "Do grupo" (um ok só, com quem leva) e parte "Pessoal" (cada um marca o seu).
import {SECTIONS} from '../../domain/catalog.js';
import {
  GROUP, PERSONAL, groupsOf, isDone, isNotNeeded, isPending, itemsIn, newChecklistItem, personalField,
  personalProgress, personalState, progress, scopeOf, toggledNotNeeded,
} from '../../domain/checklist.js';
import {findPerson, personName, sortedPeople} from '../../domain/people.js';
import {checklistText} from '../../domain/share.js';
import {checked, collapsible, esc, peopleOptions, progressBar, selected} from '../html.js';

const currentView = ctx => ctx.prefs.get('ckView') === PERSONAL ? PERSONAL : GROUP;
const currentPerson = ctx => findPerson(ctx.data, ctx.prefs.get('me')) ? ctx.prefs.get('me') : '';
const editing = ctx => ctx.prefs.get('editCheck') && ctx.canWrite;

function header(ctx, view, me) {
  const showItems = view === GROUP || me;
  const total = showItems ? progress(itemsIn(ctx.data, view), view, me) : {done: 0, total: 0};
  const edit = editing(ctx);
  return `<div class="card">
    <div class="toolbar" style="margin-bottom:10px">
      <button class="chip ${view === GROUP ? 'on' : ''}" data-act="setView" data-v="${GROUP}">👥 Do grupo</button>
      <button class="chip ${view === PERSONAL ? 'on' : ''}" data-act="setView" data-v="${PERSONAL}">👤 Pessoal</button>
    </div>
    ${view === PERSONAL ? `<label class="mepick">Checklist de <select data-ui="me" id="mePick">${peopleOptions(ctx.data, me, 'Escolha a pessoa')}</select></label>` : ''}
    <p class="muted small">${view === GROUP
      ? 'Coisas de todo mundo: marque quando estiver garantido e escolha quem leva (ou "Todos").'
      : 'Cada um confere o que vai levar. Toque em "não preciso" no que não vale para você; o item sai da sua conta.'}</p>
    ${showItems ? `<div class="cat-h" style="margin-top:8px"><span class="small muted">${view === GROUP ? 'Itens do grupo' : 'Itens de ' + esc(personName(ctx.data, me))}</span><b>${total.done}/${total.total}</b></div>
      ${progressBar(total.done, total.total)}` : ''}
    <div class="toolbar" style="margin:12px 0 0">
      <button class="chip ${ctx.prefs.get('onlyPending') ? 'on' : ''}" data-act="togglePending">Só pendentes</button>
      ${ctx.canWrite ? `<button class="chip ${edit ? 'on' : ''}" data-act="toggleEdit">✏️ ${edit ? 'Concluir edição' : 'Editar itens'}</button>` : ''}
      <button class="chip" data-act="shareChecklist">📤 Copiar pendências</button>
    </div>
  </div>`;
}

function itemRow(ctx, it, view, me) {
  const id = esc(it.id);
  if (editing(ctx)) return `<div class="ck">
    <input type="text" data-f="ck.text" data-id="${id}" value="${esc(it.text)}" aria-label="Texto do item">
    <select class="who" data-f="ck.scope" data-id="${id}" aria-label="Tipo do item">
      <option value="${GROUP}" ${selected(scopeOf(it) === GROUP)}>👥 Grupo</option>
      <option value="${PERSONAL}" ${selected(scopeOf(it) === PERSONAL)}>👤 Pessoal</option>
    </select>
    <button class="x" data-act="deleteItem" data-id="${id}" aria-label="Excluir item">×</button></div>`;
  if (view === GROUP) return `<div class="ck ${it.d ? 'done' : ''}">
    <label><input type="checkbox" data-f="ck.d" data-id="${id}" ${checked(it.d)}><span>${esc(it.text)}</span></label>
    <select class="who" data-f="ck.w" data-id="${id}" aria-label="Quem leva">${peopleOptions(ctx.data, it.w, 'quem leva?', {withAll: true})}</select>
  </div>`;
  const state = personalState(it, me), notNeeded = isNotNeeded(it, view, me);
  return `<div class="ck ${state === true ? 'done' : ''} ${notNeeded ? 'na' : ''}">
    <label><input type="checkbox" data-f="personalDone" data-id="${id}" ${checked(state === true)} ${notNeeded ? 'disabled' : ''}><span>${esc(it.text)}</span></label>
    <button class="chip nachip ${notNeeded ? 'on' : ''}" data-act="toggleNotNeeded" data-id="${id}">não preciso</button>
  </div>`;
}

function section(ctx, s, view, me) {
  const edit = editing(ctx);
  const groups = groupsOf(ctx.data, s.id)
    .map(g => ({title: g.title, items: g.items.filter(i => scopeOf(i) === view)}))
    .filter(g => g.items.length);
  if (!groups.length && !edit) return '';
  const items = groups.flatMap(g => g.items);
  const count = progress(items, view, me);
  const onlyPending = ctx.prefs.get('onlyPending');
  const body = groups.map(g => {
    const visible = g.items.filter(it => edit || !onlyPending || isPending(it, view, me));
    return visible.length ? `<div class="grp"><h3>${esc(g.title)}</h3>${visible.map(it => itemRow(ctx, it, view, me)).join('')}</div>` : '';
  }).join('') || `<p class="empty">${items.length ? 'Tudo certo por aqui ✅' : 'Nenhum item nesta parte.'}</p>`;
  const groupNames = [...new Set([...groupsOf(ctx.data, s.id).map(g => g.title), 'Extras'])];
  const addForm = ctx.canWrite ? `<form class="add" data-form="addItem" data-sec="${s.id}">
      <input type="text" name="t" id="add-${s.id}" placeholder="Adicionar item ${view === GROUP ? 'do grupo' : 'pessoal'}..." autocomplete="off">
      <select name="grp" aria-label="Parte">${groupNames.map(g => `<option>${esc(g)}</option>`).join('')}</select>
      <button class="btn">+</button>
    </form>` : '';
  return collapsible(ctx, s.id, {icon: s.icon, title: s.title, count: `${count.done}/${count.total}`},
    progressBar(count.done, count.total) + body + addForm);
}

function everyoneCard(ctx, me) {
  const rows = sortedPeople(ctx.data).map(p => {
    const st = personalProgress(ctx.data, p.id);
    return `<button class="prog ${p.id === me ? 'on' : ''}" data-act="pickPerson" data-id="${esc(p.id)}">
      <span>${esc(p.name)}</span>${progressBar(st.done, st.total)}<b>${st.done}/${st.total}</b></button>`;
  }).join('');
  return collapsible(ctx, 'progresso', {icon: '📊', title: 'Como está cada um'}, `<div style="margin-top:6px">${rows}</div>`);
}

const findItem = (ctx, id) => ctx.data.checklist.find(x => x.id === id);

/** @type {import('../View.js').View} */
export const checklistView = {
  id: 'check', label: 'Checklist', icon: '✅',

  render(ctx) {
    const view = currentView(ctx), me = currentPerson(ctx);
    let html = header(ctx, view, me);
    if (view === PERSONAL && !me) html += '<div class="card empty">Escolha a pessoa acima para ver o checklist dela.</div>';
    else html += SECTIONS.map(s => section(ctx, s, view, me)).join('');
    if (view === PERSONAL && ctx.data.people.length) html += everyoneCard(ctx, me);
    return html;
  },

  actions: {
    setView: (ctx, el) => { ctx.prefs.set('ckView', el.dataset.v); ctx.nav.render(); },
    togglePending: ctx => { ctx.prefs.toggle('onlyPending'); ctx.nav.render(); },
    toggleEdit: ctx => { ctx.prefs.toggle('editCheck'); ctx.nav.render(); },
    shareChecklist: ctx => ctx.ui.copy(checklistText(ctx.data, currentView(ctx), currentPerson(ctx))),
    pickPerson(ctx, el) {
      ctx.prefs.set('me', el.dataset.id);
      ctx.prefs.set('ckView', PERSONAL);
      ctx.nav.render();
      window.scrollTo(0, 0);
    },
    toggleNotNeeded(ctx, el) {
      const me = currentPerson(ctx), it = findItem(ctx, el.dataset.id);
      if (it && me) ctx.store.patch('checklist', it.id, personalField(me, toggledNotNeeded(it, me)));
    },
    async deleteItem(ctx, el) {
      const it = findItem(ctx, el.dataset.id);
      if (it && await ctx.ui.confirm(`Excluir "${it.text}" do checklist?`, 'Excluir')) ctx.store.remove('checklist', it.id);
    },
  },

  fields: {
    personalDone(ctx, el) {
      const me = currentPerson(ctx);
      if (me) ctx.store.patch('checklist', el.dataset.id, personalField(me, el.checked));
    },
  },

  forms: {
    addItem(ctx, form, el) {
      const text = String(form.get('t') || '').trim();
      if (!text) return;
      ctx.store.create('checklist', newChecklistItem(ctx.data, {sec: el.dataset.sec, grp: form.get('grp'), text, scope: currentView(ctx)}));
      el.querySelector('input[name=t]').value = '';
    },
  },
};
