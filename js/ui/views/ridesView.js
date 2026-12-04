// Aba Caronas: carros, quem vai em cada um, saída e rateio da gasolina e do pedágio.
import {brl, formatNumber} from '../../core/format.js';
import {
  assignments, carCost, costPerPerson, freeSeats, movePassenger, newCar, occupants, peopleWithoutCar, ridesText, sortedCars,
} from '../../domain/cars.js';
import {personName, sortedPeople} from '../../domain/people.js';
import {esc, peopleOptions} from '../html.js';

const blocked = ctx => ctx.store.isBlocked('cars');
const editable = ctx => ctx.canWrite && !blocked(ctx);

function summary(ctx) {
  const cars = sortedCars(ctx.data);
  const without = peopleWithoutCar(ctx.data);
  const seats = cars.reduce((a, c) => a + freeSeats(c), 0);
  return `<div class="card">
    <div class="stats">
      <div class="stat"><small>Carros</small><b>${cars.length}</b></div>
      <div class="stat"><small>Vagas livres</small><b>${seats}</b></div>
      <div class="stat"><small>Sem carro</small><b>${without.length}</b></div>
    </div>
    ${without.length ? `<p class="small" style="margin-top:10px;color:var(--warn)">Ainda sem carro: ${without.map(p => esc(p.name)).join(', ')}</p>` : ''}
    <p class="muted small" style="margin-top:8px">A gasolina e o pedágio de cada carro são divididos só entre quem foi nele e entram sozinhos no Acerto, como pagos por quem dirigiu.</p>
    <div class="btns"><button class="btn" data-act="shareRides">📤 Copiar caronas para o WhatsApp</button></div>
  </div>`;
}

function passengerRow(ctx, car, id) {
  return `<div class="ck">
    <span style="flex:1">${esc(personName(ctx.data, id) || '?')}</span>
    ${editable(ctx) ? `<button class="x" data-act="removePassenger" data-car="${esc(car.id)}" data-id="${esc(id)}" aria-label="Tirar do carro">×</button>` : ''}
  </div>`;
}

function carCard(ctx, car, index) {
  const id = esc(car.id), edit = editable(ctx);
  const taken = assignments(ctx.data);
  const candidates = sortedPeople(ctx.data).filter(p => !occupants(car).includes(p.id));
  const label = p => taken[p.id] ? `${p.name} (trocar de carro)` : p.name;
  const free = freeSeats(car);
  return `<div class="card">
    <div class="cat-h"><h2>Carro ${index + 1}${car.driver ? ': ' + esc(personName(ctx.data, car.driver)) : ''}</h2>
      <span class="badge ${free ? '' : 'red'}">${free ? `${free} ${free === 1 ? 'vaga' : 'vagas'}` : 'lotado'}</span></div>
    <div class="fields">
      <label>Motorista<select data-f="car.driver" data-id="${id}" ${edit ? '' : 'disabled'}>${peopleOptions(ctx.data, car.driver, 'Escolha')}</select></label>
      <label>Lugares (com o motorista)<input type="text" inputmode="numeric" data-f="car.seats" data-id="${id}" value="${esc(formatNumber(car.seats))}" ${edit ? '' : 'disabled'}></label>
      <label class="full">Saída (dia, horário e local)<input type="text" id="dep-${id}" data-f="car.departure" data-id="${id}" value="${esc(car.departure)}" placeholder="Ex.: sáb 6h30, metrô Butantã" ${edit ? '' : 'disabled'}></label>
      <label>Gasolina (R$)<input type="text" inputmode="decimal" data-f="car.fuel" data-id="${id}" value="${esc(formatNumber(car.fuel))}" placeholder="0,00" ${edit ? '' : 'disabled'}></label>
      <label>Pedágio (R$)<input type="text" inputmode="decimal" data-f="car.tolls" data-id="${id}" value="${esc(formatNumber(car.tolls))}" placeholder="0,00" ${edit ? '' : 'disabled'}></label>
    </div>
    <div class="grp"><h3>Passageiros</h3>
      ${(car.passengers || []).map(p => passengerRow(ctx, car, p)).join('') || '<p class="muted small">Ninguém de carona ainda.</p>'}
      ${edit && candidates.length ? `<form class="add" data-form="addPassenger" data-car="${id}">
        <select name="person" aria-label="Pessoa">${candidates.map(p => `<option value="${esc(p.id)}">${esc(label(p))}</option>`).join('')}</select>
        <button class="btn">+ Colocar no carro</button></form>` : ''}
    </div>
    ${carCost(car) ? `<p class="small" style="margin-top:10px">Gasolina + pedágio: <b>${brl(carCost(car))}</b> · por pessoa: <b>${brl(costPerPerson(car))}</b> (${occupants(car).length} no carro)</p>` : ''}
    ${edit ? `<div class="btns"><button class="btn danger" data-act="deleteCar" data-id="${id}">Excluir carro</button></div>` : ''}
  </div>`;
}

/** @type {import('../View.js').View} */
export const ridesView = {
  id: 'caronas', label: 'Caronas', icon: '🚗',

  render(ctx) {
    if (blocked(ctx)) {
      return '<div class="card note small">As caronas ainda não estão liberadas no banco do grupo. Quem organiza precisa atualizar as regras do Firestore (veja o README).</div>';
    }
    const cars = sortedCars(ctx.data);
    return summary(ctx)
      + cars.map((car, i) => carCard(ctx, car, i)).join('')
      + (editable(ctx) ? '<div class="btns" style="margin-top:0"><button class="btn pri" data-act="addCar">+ Adicionar carro</button></div>' : '');
  },

  actions: {
    shareRides: ctx => ctx.ui.copy(ridesText(ctx.data)),
    addCar(ctx) {
      const driver = peopleWithoutCar(ctx.data)[0]?.id || '';
      ctx.store.create('cars', newCar(ctx.data, driver));
    },
    async deleteCar(ctx, el) {
      const car = ctx.data.cars.find(c => c.id === el.dataset.id);
      const name = car && personName(ctx.data, car.driver);
      if (car && await ctx.ui.confirm(`Excluir o carro${name ? ' de ' + name : ''}? Quem estava nele fica sem carro.`, 'Excluir')) {
        ctx.store.remove('cars', car.id);
      }
    },
    removePassenger(ctx, el) {
      const car = ctx.data.cars.find(c => c.id === el.dataset.car);
      if (car) ctx.store.patch('cars', car.id, {passengers: (car.passengers || []).filter(id => id !== el.dataset.id)});
    },
  },

  forms: {
    addPassenger(ctx, form, el) {
      const person = form.get('person');
      if (!person) return;
      movePassenger(ctx.data, person, el.dataset.car).forEach(c => ctx.store.patch('cars', c.id, c.fields));
    },
  },
};
