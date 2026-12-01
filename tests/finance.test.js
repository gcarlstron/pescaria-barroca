import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultData} from '../js/domain/defaults.js';
import {settlement, subtotal, transfers, unitPrice} from '../js/domain/finance.js';

test('total do modelo bate com a planilha original (R$ 1.626,00)', () => {
  const s = settlement(defaultData());
  assert.equal(s.total, 1626);
  assert.equal(s.alcohol, 210);
  assert.equal(s.fixed, (1626 - 210) / 8);
  assert.equal(s.alcoholShare, 210 / 8);
});

test('valor real substitui o estimado', () => {
  assert.equal(unitPrice({est: 10, real: null}), 10);
  assert.equal(unitPrice({est: 10, real: 12.5}), 12.5);
  assert.equal(subtotal({qty: 2, est: 10, real: 12.5}), 25);
});

test('cerveja só entra na cota de quem bebe', () => {
  const data = defaultData();
  data.people[1].alcohol = false;
  const s = settlement(data);
  const drinker = s.rows.find(r => r.person.id === 'p1');
  const sober = s.rows.find(r => r.person.id === 'p2');
  assert.equal(s.drinkers, 7);
  assert.equal(sober.due, s.fixed);
  assert.equal(drinker.due, s.fixed + 210 / 7);
});

const receivedBy = (list, id) => list.filter(t => t.to.id === id).reduce((a, t) => a + t.value, 0);

test('acerto: quem pagou tudo recebe exatamente o saldo', () => {
  const data = defaultData();
  data.items.forEach(i => { i.bought = true; i.resp = 'p1'; });
  const s = settlement(data);
  const list = transfers(s.rows);
  const p1 = s.rows.find(r => r.person.id === 'p1');
  assert.ok(list.every(t => t.to.id !== t.from.id));
  assert.ok(Math.abs(receivedBy(list, 'p1') - p1.balance) < 0.05);
  assert.equal(list.length, 7);
});

test('acerto: "outros pagamentos" entram no saldo (ex.: p2 pagou parte da hospedagem para p1)', () => {
  const data = defaultData();
  data.items.forEach(i => { i.bought = true; i.resp = 'p1'; });
  data.people[1].extra = 100;  // p2 pagou 100 ...
  data.people[0].extra = -100; // ... que saíram do bolso de p1
  const s = settlement(data);
  const p2 = s.rows.find(r => r.person.id === 'p2');
  assert.equal(p2.paid, 100);
  assert.ok(Math.abs(s.rows.reduce((a, r) => a + r.balance, 0)) < 0.01);
});

test('sem compras pagas, ninguém transfere', () => {
  assert.deepEqual(transfers(settlement(defaultData()).rows).filter(t => t.from.id !== 'p1'), []);
});
