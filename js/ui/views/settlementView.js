// Aba Acerto: cotas, Pix já feitos, quem ainda paga quem e o saldo de cada pessoa.
import {brl, formatNumber, parseNumber, round2, sum} from '../../core/format.js';
import {newPayment, paymentsNewestFirst, settlement, transfers} from '../../domain/finance.js';
import {personName} from '../../domain/people.js';
import {settlementText} from '../../domain/share.js';
import {esc, peopleOptions} from '../html.js';

/** Rascunho do formulário de Pix: fica entre um registro e outro (ex.: vários Pix para a mesma pessoa). */
const draft = {from: '', to: '', value: '', note: ''};

const canRegister = ctx => ctx.canWrite && !ctx.store.isBlocked('payments');

const shortDate = ts => {
  const d = new Date(ts);
  return isNaN(d) ? '' : `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
};

function summary(s, peopleCount) {
  return `<div class="card">
    <div class="stats">
      <div class="stat"><small>Total da viagem</small><b>${brl(s.total)}</b></div>
      <div class="stat"><small>Cota fixa (todos)</small><b>${brl(s.fixed)}</b></div>
      <div class="stat"><small>Cota bebida alcoólica</small><b>${brl(s.alcoholShare)}</b></div>
      <div class="stat"><small>Quem bebe</small><b>${s.drinkers} de ${peopleCount}</b></div>
    </div>
    <p class="muted small" style="margin-top:10px">Cota fixa = (total − bebidas alcoólicas) ÷ ${peopleCount} pessoas. As bebidas alcoólicas (${brl(s.alcohol)}) são divididas só entre quem bebe.
    O que cada um já pagou soma as compras marcadas em que a pessoa é a responsável, os outros pagamentos e os Pix que ela mandou, menos os Pix que recebeu.
    Nomes, Pix e quem bebe ficam em <button class="linkbtn" data-act="goto" data-tab="ajustes">Ajustes</button>.</p>
  </div>`;
}

function pendingNote(s) {
  if (!s.pending.length) return '';
  return `<div class="card note small"><b>${s.pending.length} itens ainda não estão marcados como comprados (${brl(s.pendingValue)}).</b>
    O custo deles já entra na cota, então o acerto só fecha quando tudo estiver comprado.</div>`;
}

function transfersCard(ctx, s) {
  const list = transfers(s.rows);
  const unpaid = sum(s.rows, r => r.balance);
  const markButton = t => canRegister(ctx)
    ? `<button class="chip" data-act="markPaid" data-from="${esc(t.from.id)}" data-to="${esc(t.to.id)}" data-value="${t.value}">Marcar como pago</button>`
    : '';
  return `<div class="card">
    <h2>Quem ainda paga quem</h2>
    ${list.length ? list.map(t => `<div class="tr">
        <b>${esc(t.from.name)}</b><span class="arrow">→</span><b>${esc(t.to.name)}</b><span class="val">${brl(t.value)}</span>
        ${t.to.pix ? `<span class="pix">Pix de ${esc(t.to.name)}: <span style="user-select:all">${esc(t.to.pix)}</span></span>` : ''}
        ${markButton(t)}
      </div>`).join('') : '<p class="empty">Ninguém deve nada por enquanto</p>'}
    ${Math.abs(unpaid) > 0.009 && list.length ? `<p class="muted small" style="margin-top:8px">Faltam ${brl(-unpaid)} em compras ainda não pagas.</p>` : ''}
    <div class="btns"><button class="btn pri" data-act="shareSettlement">📤 Copiar acerto para o WhatsApp</button></div>
  </div>`;
}

function paymentForm(ctx) {
  if (ctx.store.isBlocked('payments')) {
    return '<p class="small" style="color:var(--warn)">O registro de Pix ainda não está liberado no banco do grupo. Quem organiza precisa atualizar as regras do Firestore.</p>';
  }
  if (!ctx.canWrite) return '';
  return `<form data-form="addPayment" class="fields" style="margin-top:0">
    <label>Quem mandou<select name="from" id="payFrom">${peopleOptions(ctx.data, draft.from, 'Escolha')}</select></label>
    <label>Para quem<select name="to" id="payTo">${peopleOptions(ctx.data, draft.to, 'Escolha')}</select></label>
    <label>Valor (R$)<input type="text" inputmode="decimal" name="value" id="payValue" value="${esc(draft.value)}" placeholder="0,00"></label>
    <label>Observação<input type="text" name="note" id="payNote" value="${esc(draft.note)}" placeholder="Ex.: estadia"></label>
    <div class="full"><button class="btn pri">Registrar Pix</button></div>
  </form>`;
}

function paymentsCard(ctx) {
  const payments = paymentsNewestFirst(ctx.data);
  const total = sum(payments, p => +p.value);
  const rows = payments.map(p => `<div class="payrow">
      <span><b>${esc(personName(ctx.data, p.from) || '?')}</b> <span class="muted">→</span> <b>${esc(personName(ctx.data, p.to) || '?')}</b></span>
      <b class="val">${brl(p.value)}</b>
      <span class="muted small">${esc(shortDate(p.ts))}${p.note ? ' · ' + esc(p.note) : ''}</span>
      ${canRegister(ctx) ? `<button class="x" data-act="deletePayment" data-id="${esc(p.id)}" aria-label="Apagar este Pix">×</button>` : '<span></span>'}
    </div>`).join('');
  return `<div class="card">
    <div class="cat-h"><h2>Pix já feitos</h2>${payments.length ? `<span class="muted small">${payments.length} · ${brl(total)}</span>` : ''}</div>
    <p class="muted small">Registre aqui o dinheiro que já passou de uma pessoa para outra. O saldo de cada um e o "quem ainda paga quem" já descontam esses Pix.</p>
    ${paymentForm(ctx)}
    ${rows ? `<div style="margin-top:10px">${rows}</div>` : '<p class="empty small">Nenhum Pix registrado ainda.</p>'}
  </div>`;
}

function personCard(row) {
  const p = row.person, id = esc(p.id), balance = round2(row.balance);
  const tone = balance > 0 ? 'pos' : balance < 0 ? 'neg' : '';
  const pix = [row.sent ? `mandou ${brl(row.sent)}` : '', row.received ? `recebeu ${brl(row.received)}` : ''].filter(Boolean).join(' · ');
  return `<div class="card person">
    <div class="row"><h2 style="margin:0">${esc(p.name)}</h2>${p.alcohol ? '<span class="badge">bebe</span>' : '<span class="badge" style="opacity:.7">não bebe</span>'}</div>
    <div class="nums">
      <div><small>Cota devida</small><b>${brl(row.due)}</b></div>
      <div><small>Pago em compras</small><b>${brl(row.paidItems)}</b></div>
      <div><small>Outros pagamentos</small><input type="text" inputmode="decimal" id="extra-${id}" data-f="p.extra" data-id="${id}" value="${esc(formatNumber(p.extra))}" placeholder="0,00" aria-label="Outros pagamentos de ${esc(p.name)}"></div>
      <div class="${tone}"><small>Saldo</small><b>${brl(Math.abs(balance))}</b><div class="lbl">${balance > 0 ? 'a receber' : balance < 0 ? 'a pagar' : 'quitado'}</div></div>
    </div>
    ${pix ? `<p class="muted small" style="margin:8px 0 0">Pix: ${pix}</p>` : ''}
  </div>`;
}

async function register(ctx, fields, question) {
  let payment;
  try { payment = newPayment(fields); } catch (err) { return ctx.ui.toast(err.message); }
  if (question && !await ctx.ui.confirm(question, 'Registrar')) return false;
  const ok = await ctx.store.create('payments', payment);
  if (ok) ctx.ui.toast(`Pix registrado: ${personName(ctx.data, payment.from)} → ${personName(ctx.data, payment.to)} ${brl(payment.value)}`);
  return ok;
}

/** @type {import('../View.js').View} */
export const settlementView = {
  id: 'acerto', label: 'Acerto', icon: '💰',

  render(ctx) {
    const s = settlement(ctx.data);
    return summary(s, ctx.data.people.length) + pendingNote(s) + transfersCard(ctx, s) + paymentsCard(ctx) + s.rows.map(personCard).join('');
  },

  /** Guarda o rascunho enquanto a pessoa preenche (a tela pode ser redesenhada por mudanças de outros). */
  onChange(ctx, el) {
    const field = {payFrom: 'from', payTo: 'to', payValue: 'value', payNote: 'note'}[el.id];
    if (!field) return false;
    draft[field] = el.value;
    return true;
  },

  actions: {
    shareSettlement: ctx => ctx.ui.copy(settlementText(ctx.data)),
    markPaid(ctx, el) {
      const {from, to} = el.dataset, value = +el.dataset.value;
      register(ctx, {from, to, value},
        `Registrar que ${personName(ctx.data, from)} mandou ${brl(value)} para ${personName(ctx.data, to)}?`);
    },
    async deletePayment(ctx, el) {
      const p = ctx.data.payments.find(x => x.id === el.dataset.id);
      if (!p) return;
      const label = `${personName(ctx.data, p.from)} → ${personName(ctx.data, p.to)} ${brl(p.value)}`;
      if (await ctx.ui.confirm(`Apagar o registro do Pix ${label}?`, 'Apagar')) ctx.store.remove('payments', p.id);
    },
  },

  forms: {
    async addPayment(ctx, form) {
      Object.assign(draft, {from: form.get('from'), to: form.get('to'), value: form.get('value'), note: form.get('note')});
      const done = await register(ctx, {from: draft.from, to: draft.to, value: parseNumber(draft.value), note: draft.note});
      // Mantém "para quem", valor e observação: facilita registrar vários Pix iguais em seguida.
      if (done) { draft.from = ''; ctx.nav.render(); }
    },
  },
};
