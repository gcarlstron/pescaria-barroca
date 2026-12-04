// Arquivos de exportação e importação (configurações e backup completo).
import {COLLECTIONS, CONFIG_BLANK, normalize} from './model.js';
import {scopeOf} from './checklist.js';

const FORMAT_VERSION = 2;

/** Configurações = a estrutura da viagem, sem o que cada um marcou (nem anotações, peixes, Pix e caronas). */
export function configFile(data, now = new Date()) {
  const {notes, ...config} = data.config;
  return {
    kind: 'config', v: FORMAT_VERSION, exportedAt: now.toISOString(), config,
    people: data.people.map(({extra, ...p}) => p),
    items: data.items.map(({bought, real, ...i}) => i),
    checklist: data.checklist.map(({d, dp, ...c}) => Object.assign(c, {scope: scopeOf(c)})),
    schedule: data.schedule,
  };
}

export function backupFile(data, now = new Date()) {
  const out = {kind: 'backup', v: FORMAT_VERSION, exportedAt: now.toISOString(), config: data.config};
  COLLECTIONS.forEach(c => { out[c] = data[c]; });
  return out;
}

export const fileName = (kind, now = new Date()) =>
  `pescaria-${kind === 'config' ? 'configuracoes' : 'backup'}-${now.toISOString().slice(0, 10)}.json`;

/**
 * Lê um arquivo exportado. Lança erro se não for da pescaria.
 * @returns {{isConfig: boolean, file: Object}}
 */
export function parseFile(text) {
  const file = JSON.parse(text);
  if (!file || !file.config || !Array.isArray(file.people) || !Array.isArray(file.items)) throw new Error('Arquivo inválido');
  return {isConfig: file.kind === 'config', file};
}

/** Aplica um arquivo de configurações mantendo as marcações atuais dos itens que continuam existindo. */
export function mergeConfig(current, incoming) {
  const keep = (list, id, fields) => {
    const o = list.find(x => x.id === id);
    return o ? Object.fromEntries(fields.filter(f => o[f] !== undefined).map(f => [f, o[f]])) : {};
  };
  const out = {config: Object.assign({}, CONFIG_BLANK, incoming.config, {notes: current.config.notes || ''})};
  out.people = (incoming.people || []).map(p => Object.assign({extra: null}, p, keep(current.people, p.id, ['extra'])));
  out.items = (incoming.items || []).map(i => Object.assign({bought: false, real: null}, i, keep(current.items, i.id, ['bought', 'real'])));
  out.checklist = (incoming.checklist || []).map(c => Object.assign({d: false, dp: {}}, c, keep(current.checklist, c.id, ['d', 'dp'])));
  out.schedule = incoming.schedule || [];
  const exists = id => out.people.some(p => p.id === id);
  out.catches = current.catches.filter(c => exists(c.who));
  out.payments = (current.payments || []).filter(x => exists(x.from) && exists(x.to));
  out.cars = (current.cars || []).map(car => ({...car, passengers: (car.passengers || []).filter(exists)}));
  return normalize(out);
}

/** Dados resultantes da importação de qualquer um dos dois tipos de arquivo. */
export const importedData = (current, {isConfig, file}) => isConfig ? mergeConfig(current, file) : normalize(file);
