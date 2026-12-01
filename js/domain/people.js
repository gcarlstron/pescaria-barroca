// Pessoas do grupo.
import {byOrder, nextOrder, uid} from '../core/format.js';

/** Valor especial de "quem leva" para itens que todo mundo leva ou que são divididos. */
export const WHO_ALL = 'todos';

export const sortedPeople = data => data.people.slice().sort(byOrder);

export const findPerson = (data, id) => data.people.find(p => p.id === id);

export const personName = (data, id) => findPerson(data, id)?.name || '';

export const whoName = (data, who) => who === WHO_ALL ? 'Todos' : personName(data, who);

export const newPerson = data => ({
  id: 'p' + uid(), name: 'Participante ' + (data.people.length + 1),
  alcohol: true, extra: null, pix: '', lic: '', order: nextOrder(data.people),
});
