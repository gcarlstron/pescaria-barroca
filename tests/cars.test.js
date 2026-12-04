import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assignments, carCosts, costPerPerson, freeSeats, movePassenger, newCar, peopleWithoutCar, ridesText} from '../js/domain/cars.js';
import {defaultData} from '../js/domain/defaults.js';
import {settlement} from '../js/domain/finance.js';

const scenario = () => {
  const data = defaultData();
  data.cars = [
    {...newCar(data, 'p1'), id: 'c1', seats: 5, passengers: ['p2', 'p3', 'p4'], fuel: 200, tolls: 40, order: 0},
    {...newCar(data, 'p5'), id: 'c2', seats: 4, passengers: ['p6'], fuel: 120, tolls: 0, order: 1},
  ];
  return data;
};

test('vagas, custo por pessoa e quem está sem carro', () => {
  const data = scenario();
  assert.equal(freeSeats(data.cars[0]), 1);
  assert.equal(costPerPerson(data.cars[0]), 60);
  assert.equal(costPerPerson(data.cars[1]), 60);
  assert.deepEqual(peopleWithoutCar(data).map(p => p.id), ['p7', 'p8']);
  assert.equal(assignments(data).p3, 'c1');
  assert.match(ridesText(data), /Sem carro: Participante 7, Participante 8/);
});

test('trocar alguém de carro tira a pessoa do carro anterior', () => {
  const data = scenario();
  const changes = movePassenger(data, 'p2', 'c2');
  assert.deepEqual(changes, [
    {id: 'c1', fields: {passengers: ['p3', 'p4']}},
    {id: 'c2', fields: {passengers: ['p6', 'p2']}},
  ]);
  assert.deepEqual(movePassenger(data, 'p1', 'c1'), []); // motorista não vira passageiro do próprio carro
});

test('gasolina e pedágio entram no acerto só para quem foi no carro', () => {
  const data = scenario();
  const costs = carCosts(data);
  assert.deepEqual(costs.p1, {share: 60, paid: 240});
  assert.deepEqual(costs.p2, {share: 60, paid: 0});
  assert.equal(costs.p7, undefined);
  const s = settlement(data);
  const row = id => s.rows.find(r => r.person.id === id);
  assert.equal(row('p1').due - row('p7').due, 60);
  assert.equal(row('p1').ridePaid, 240);
  assert.equal(s.rideTotal, 360);
  assert.ok(Math.abs(s.rows.reduce((a, r) => a + r.balance, 0) + s.pendingValue) < 0.01);
});
