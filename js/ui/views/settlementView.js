// Aba Acerto: cotas, quem paga quem e o saldo de cada pessoa.
import {brl, formatNumber, round2, sum} from '../../core/format.js';
import {settlement, transfers} from '../../domain/finance.js';
import {settlementText} from '../../domain/share.js';
import {esc} from '../html.js';

function summary(s, peopleCount) {
  return `<div class="card">
    <div class="stats">
      <div class="stat"><small>Total da viagem</small><b>${brl(s.total)}</b></div>
      <div class="stat"><small>Cota fixa (todos)</small><b>${brl(s.fixed)}</b></div>
      <div class="stat"><small>Cota bebida alcoólica</small><b>${brl(s.alcoholShare)}</b></div>
      <div class="stat"><small>Quem bebe</small><b>${s.drinkers} de ${peopleCount}</b></div>
    </div>
    <p class="muted small" style="margin-top:10px">Cota fixa = (total − bebidas alcoólicas) ÷ ${peopleCount} pessoas. As bebidas alcoólicas (${brl(s.alcohol)}) são divididas só entre quem bebe.
    O <b>pago em compras</b> soma os itens marcados como comprados em que a pessoa é a responsável.
    Nomes, Pix e quem bebe ficam em <button class="linkbtn" data-act="goto" data-tab="ajustes">Ajustes</button>.</p>
  </div>`;
}

function pendingNote(s) {
  if (!s.pending.length) return '';
  return `<div class="card note small"><b>${s.pending.length} itens ainda não estão marcados como comprados (${brl(s.pendingValue)}).</b>
    O custo deles já entra na cota, então o acerto só fecha quando tudo estiver comprado.</div>`;
}

function transfersCard(s) {
  const list = transfers(s.rows);
  const unpaid = sum(s.rows, r => r.balance);
  return `<div class="card">
    <h2>Quem paga quem</h2>
    ${list.length ? list.map(t => `<div class="tr">
        <b>${esc(t.from.name)}</b><span class="arrow">→</span><b>${esc(t.to.name)}</b><span class="val">${brl(t.value)}</span>
        ${t.to.pix ? `<span class="pix">Pix de ${esc(t.to.name)}: <span style="user-select:all">${esc(t.to.pix)}</span></span>` : ''}
      </div>`).join('') : '<p class="empty">Ninguém deve nada por enquanto</p>'}
    ${Math.abs(unpaid) > 0.009 && list.length ? `<p class="muted small" style="margin-top:8px">Faltam ${brl(-unpaid)} em compras ainda não pagas.</p>` : ''}
    <div class="btns"><button class="btn pri" data-act="shareSettlement">📤 Copiar acerto para o WhatsApp</button></div>
  </div>`;
}

function personCard(row) {
  const p = row.person, id = esc(p.id), balance = round2(row.balance);
  const tone = balance > 0 ? 'pos' : balance < 0 ? 'neg' : '';
  return `<div class="card person">
    <div class="row"><h2 style="margin:0">${esc(p.name)}</h2>${p.alcohol ? '<span class="badge">bebe</span>' : '<span class="badge" style="opacity:.7">não bebe</span>'}</div>
    <div class="nums">
      <div><small>Cota devida</small><b>${brl(row.due)}</b></div>
      <div><small>Pago em compras</small><b>${brl(row.paidItems)}</b></div>
      <div><small>Outros pagamentos</small><input type="text" inputmode="decimal" id="extra-${id}" data-f="p.extra" data-id="${id}" value="${esc(formatNumber(p.extra))}" placeholder="0,00" aria-label="Outros pagamentos de ${esc(p.name)}"></div>
      <div class="${tone}"><small>Saldo</small><b>${brl(Math.abs(balance))}</b><div class="lbl">${balance > 0 ? 'a receber' : balance < 0 ? 'a pagar' : 'quitado'}</div></div>
    </div>
  </div>`;
}

/** @type {import('../View.js').View} */
export const settlementView = {
  id: 'acerto', label: 'Acerto', icon: '💰',
  render(ctx) {
    const s = settlement(ctx.data);
    return summary(s, ctx.data.people.length) + pendingNote(s) + transfersCard(s) + s.rows.map(personCard).join('');
  },
  actions: {
    shareSettlement: ctx => ctx.ui.copy(settlementText(ctx.data)),
  },
};
