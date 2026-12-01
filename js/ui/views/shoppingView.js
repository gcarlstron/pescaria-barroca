// Aba Compras: itens por categoria, quem compra, valores e o que já foi comprado.
import {brl, byOrder, formatNumber, parseNumber, sum} from '../../core/format.js';
import {CATEGORIES} from '../../domain/catalog.js';
import {newItem, settlement, subtotal, unitPrice} from '../../domain/finance.js';
import {personName} from '../../domain/people.js';
import {shoppingText} from '../../domain/share.js';
import {checked, esc, peopleOptions, progressBar, selected} from '../html.js';

/** Itens abertos para edição (estado só desta tela, não precisa ser salvo). */
const openItems = new Set();

const FILTERS = [['all', 'Todos'], ['pend', 'Pendentes'], ['ok', 'Comprados']];
const matchesFilter = (it, f) => f === 'all' || (f === 'pend' ? !it.bought : it.bought);
const categoriesOf = data => [...new Set([...CATEGORIES, ...data.items.map(i => i.cat)])];

function summary(data) {
  const s = settlement(data);
  return `<div class="card">
    <div class="stats">
      <div class="stat"><small>Total</small><b>${brl(s.total)}</b></div>
      <div class="stat"><small>Por pessoa (rateio igual)</small><b>${brl(s.total / s.people)}</b></div>
      <div class="stat"><small>Já comprado</small><b>${brl(s.boughtValue)}</b></div>
      <div class="stat"><small>Itens pendentes</small><b>${s.pending.length}</b></div>
    </div>
    <div style="margin-top:12px">${progressBar(s.boughtValue, s.total)}</div>
    <p class="muted small" style="margin-top:8px">Usa o <b>valor real</b> quando preenchido; senão, o estimado. Toque no item para editar.</p>
  </div>`;
}

function itemRow(ctx, it, cats) {
  const id = esc(it.id), resp = personName(ctx.data, it.resp);
  return `<div class="it ${it.bought ? 'done' : ''}">
    <input type="checkbox" data-f="it.bought" data-id="${id}" ${checked(it.bought)} aria-label="Comprado">
    <details data-key="it:${id}" ${openItems.has(it.id) ? 'open' : ''}>
      <summary>
        <span class="n">${esc(it.name)}${it.alcohol ? ' 🍺' : ''}</span>
        <span class="v">${brl(subtotal(it))}${it.real != null ? '<br><span class="real">valor real</span>' : ''}</span>
        <span class="m">${esc(formatNumber(it.qty))} ${esc(it.unit)} × ${brl(unitPrice(it))} · ${resp ? '👤 ' + esc(resp) : '<i>sem responsável</i>'}</span>
      </summary>
      <div class="fields">
        <label class="full">Item<input type="text" data-f="it.name" data-id="${id}" value="${esc(it.name)}"></label>
        <label>Categoria<select data-f="it.cat" data-id="${id}">${[...new Set([...cats, it.cat])].map(c => `<option ${selected(c === it.cat)}>${esc(c)}</option>`).join('')}</select></label>
        <label>Unidade<input type="text" data-f="it.unit" data-id="${id}" value="${esc(it.unit)}"></label>
        <label>Qtd.<input type="text" inputmode="decimal" data-f="it.qty" data-id="${id}" value="${esc(formatNumber(it.qty))}"></label>
        <label>Valor unit. est. (R$)<input type="text" inputmode="decimal" data-f="it.est" data-id="${id}" value="${esc(formatNumber(it.est))}"></label>
        <label>Valor unit. real (R$)<input type="text" inputmode="decimal" data-f="it.real" data-id="${id}" value="${esc(formatNumber(it.real))}" placeholder="= estimado"></label>
        <label>Responsável<select data-f="it.resp" data-id="${id}">${peopleOptions(ctx.data, it.resp, '—')}</select></label>
        <label class="inline full"><input type="checkbox" data-f="it.alcohol" data-id="${id}" ${checked(it.alcohol)}> Bebida alcoólica (rateio só entre quem bebe)</label>
        ${ctx.canWrite ? `<div class="full"><button class="btn danger" data-act="deleteItem" data-id="${id}">Excluir item</button></div>` : ''}
      </div>
    </details>
  </div>`;
}

function addForm(ctx, cats) {
  return `<div class="card">
    <h2>Adicionar item</h2>
    <form data-form="addItem" class="fields">
      <label class="full">Item<input type="text" name="name" id="newItemName" required placeholder="Ex.: Pão francês"></label>
      <label>Categoria<select name="cat" id="newItemCat">${cats.map(c => `<option>${esc(c)}</option>`).join('')}</select></label>
      <label>Unidade<input type="text" name="unit" id="newItemUnit" placeholder="Un"></label>
      <label>Qtd.<input type="text" inputmode="decimal" name="qty" id="newItemQty" value="1"></label>
      <label>Valor unit. est. (R$)<input type="text" inputmode="decimal" name="est" id="newItemEst" placeholder="0,00"></label>
      <label class="full">Responsável<select name="resp" id="newItemResp">${peopleOptions(ctx.data, '', '—')}</select></label>
      <div class="full"><button class="btn pri">+ Adicionar</button></div>
    </form>
  </div>`;
}

/** @type {import('../View.js').View} */
export const shoppingView = {
  id: 'compras', label: 'Compras', icon: '🛒',

  render(ctx) {
    const filter = ctx.prefs.get('fCompras');
    const cats = categoriesOf(ctx.data);
    const items = ctx.data.items.slice().sort(byOrder);
    const toolbar = `<div class="toolbar">
      ${FILTERS.map(([v, label]) => `<button class="chip ${filter === v ? 'on' : ''}" data-act="setFilter" data-v="${v}">${label}</button>`).join('')}
      <button class="chip" data-act="shareShopping">📤 Copiar lista</button>
    </div>`;
    const groups = cats.map(cat => {
      const all = items.filter(i => i.cat === cat);
      if (!all.length) return '';
      const visible = all.filter(i => matchesFilter(i, filter));
      return `<div class="card">
        <div class="cat-h"><h2>${esc(cat)}</h2><b>${brl(sum(all, subtotal))}</b></div>
        ${visible.map(i => itemRow(ctx, i, cats)).join('') || '<p class="empty small">Nenhum item neste filtro</p>'}
      </div>`;
    }).join('');
    return summary(ctx.data) + toolbar + groups + (ctx.canWrite ? addForm(ctx, cats) : '');
  },

  onToggle(ctx, details) {
    const id = details.dataset.key.slice(3);
    if (details.open) openItems.add(id); else openItems.delete(id);
  },

  actions: {
    setFilter: (ctx, el) => { ctx.prefs.set('fCompras', el.dataset.v); ctx.nav.render(); },
    shareShopping: ctx => ctx.ui.copy(shoppingText(ctx.data)),
    async deleteItem(ctx, el) {
      const it = ctx.data.items.find(i => i.id === el.dataset.id);
      if (!it || !await ctx.ui.confirm(`Excluir "${it.name}" das compras?`, 'Excluir')) return;
      openItems.delete(it.id);
      ctx.store.remove('items', it.id);
    },
  },

  forms: {
    addItem(ctx, form, el) {
      const name = String(form.get('name') || '').trim();
      if (!name) return;
      ctx.store.create('items', newItem(ctx.data, {
        cat: form.get('cat'), name, unit: String(form.get('unit') || '').trim(),
        qty: parseNumber(form.get('qty')), est: parseNumber(form.get('est')), resp: form.get('resp'),
      }));
      el.reset();
      ctx.ui.toast('Item adicionado');
    },
  },
};
