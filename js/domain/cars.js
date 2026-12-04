// Caronas: quem vai em qual carro e o rateio da gasolina e do pedágio entre quem foi em cada carro.
import {byOrder, nextOrder, round2, uid} from '../core/format.js';
import {personName, sortedPeople} from './people.js';

export const newCar = (data, driver = '') => ({
  id: 'car' + uid(), driver, seats: 5, departure: '', passengers: [], fuel: null, tolls: null, order: nextOrder(data.cars || []),
});

export const sortedCars = data => (data.cars || []).slice().sort(byOrder);

/** Quem vai no carro: motorista e passageiros, sem repetir. */
export const occupants = car => [...new Set([car.driver, ...(car.passengers || [])].filter(Boolean))];

export const carCost = car => (+car.fuel || 0) + (+car.tolls || 0);

export const costPerPerson = car => {
  const n = occupants(car).length;
  return n ? round2(carCost(car) / n) : 0;
};

export const freeSeats = car => Math.max(0, (+car.seats || 0) - occupants(car).length);

/** Carro de cada pessoa: {pessoa: id do carro}. */
export function assignments(data) {
  const out = {};
  sortedCars(data).forEach(car => occupants(car).forEach(id => { if (!out[id]) out[id] = car.id; }));
  return out;
}

export const peopleWithoutCar = data => {
  const taken = assignments(data);
  return sortedPeople(data).filter(p => !taken[p.id]);
};

/**
 * Para colocar alguém num carro: as alterações nos carros (tira a pessoa de onde estava como passageira).
 * @returns {Array<{id: string, fields: object}>}
 */
export function movePassenger(data, personId, targetCarId) {
  const changes = [];
  (data.cars || []).forEach(car => {
    const list = car.passengers || [];
    if (car.id === targetCarId) {
      if (!list.includes(personId) && car.driver !== personId) changes.push({id: car.id, fields: {passengers: [...list, personId]}});
    } else if (list.includes(personId)) {
      changes.push({id: car.id, fields: {passengers: list.filter(x => x !== personId)}});
    }
  });
  return changes;
}

/**
 * Parte de cada pessoa nos carros: quem foi divide o custo; o motorista é quem pagou gasolina e pedágio.
 * @returns {Object<string, {share: number, paid: number}>}
 */
export function carCosts(data) {
  const out = {};
  const at = id => (out[id] = out[id] || {share: 0, paid: 0});
  (data.cars || []).forEach(car => {
    const people = occupants(car), cost = carCost(car);
    if (!people.length || !cost) return;
    people.forEach(id => { at(id).share += cost / people.length; });
    if (car.driver) at(car.driver).paid += cost;
  });
  return out;
}

export function ridesText(data) {
  const cars = sortedCars(data);
  if (!cars.length) return '🚗 *Caronas*\nNenhum carro cadastrado ainda.';
  const lines = ['🚗 *Caronas*'];
  cars.forEach((car, i) => {
    const driver = personName(data, car.driver) || 'sem motorista';
    const passengers = (car.passengers || []).map(id => personName(data, id)).filter(Boolean);
    lines.push('', `*Carro ${i + 1}: ${driver}*${car.departure ? ` · ${car.departure}` : ''}`);
    lines.push(passengers.length ? `Com: ${passengers.join(', ')}` : 'Ninguém de carona ainda');
    const free = freeSeats(car);
    if (free) lines.push(`${free} ${free === 1 ? 'vaga livre' : 'vagas livres'}`);
  });
  const without = peopleWithoutCar(data).map(p => p.name);
  if (without.length) lines.push('', `⚠️ Sem carro: ${without.join(', ')}`);
  return lines.join('\n');
}
