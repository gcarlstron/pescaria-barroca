// Compras, rateio e acerto de contas.
import {nextOrder, round2, sum, uid} from '../core/format.js';
import {sortedPeople} from './people.js';

/** Usa o valor real quando foi preenchido; senão, o estimado. */
export const unitPrice = it => it.real != null ? it.real : (+it.est || 0);

export const subtotal = it => (+it.qty || 0) * unitPrice(it);

/**
 * Rateio da viagem: bebida alcoólica só entre quem bebe; o resto igual entre todos.
 * "Pago" de cada pessoa = itens comprados em que ela é a responsável + outros pagamentos.
 */
export function settlement(data) {
  const N = data.people.length || 1;
  const total = sum(data.items, subtotal);
  const alcohol = sum(data.items.filter(i => i.alcohol), subtotal);
  const drinkers = data.people.filter(p => p.alcohol).length;
  const fixed = drinkers ? (total - alcohol) / N : total / N;
  const alcoholShare = drinkers ? alcohol / drinkers : 0;
  const rows = sortedPeople(data).map(p => {
    const due = fixed + (drinkers && p.alcohol ? alcoholShare : 0);
    const paidItems = sum(data.items.filter(i => i.resp === p.id && i.bought), subtotal);
    const paid = paidItems + (+p.extra || 0);
    return {person: p, due, paidItems, paid, balance: paid - due};
  });
  const pending = data.items.filter(i => !i.bought);
  return {
    people: N, total, alcohol, drinkers, fixed, alcoholShare, rows,
    boughtValue: sum(data.items.filter(i => i.bought), subtotal),
    pending, pendingValue: sum(pending, subtotal),
  };
}

/** Lista mínima de Pix: quem deve paga para quem tem a receber, maiores valores primeiro. */
export function transfers(rows) {
  const debtors = rows.filter(r => r.balance < -0.009).map(r => ({person: r.person, v: -r.balance})).sort((a, b) => b.v - a.v);
  const creditors = rows.filter(r => r.balance > 0.009).map(r => ({person: r.person, v: r.balance})).sort((a, b) => b.v - a.v);
  const out = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const v = Math.min(debtors[i].v, creditors[j].v);
    if (v > 0.009) out.push({from: debtors[i].person, to: creditors[j].person, value: round2(v)});
    debtors[i].v -= v; creditors[j].v -= v;
    if (debtors[i].v < 0.01) i++;
    if (creditors[j].v < 0.01) j++;
  }
  return out;
}

export const newItem = (data, {cat, name, unit, qty, est, resp}) => ({
  id: 'i' + uid(), cat, name, unit: unit || 'Un', qty: qty ?? 1, est: est ?? 0,
  real: null, resp: resp || '', bought: false, alcohol: false, order: nextOrder(data.items),
});
