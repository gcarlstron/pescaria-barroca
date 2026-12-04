// Campos editáveis genéricos. Um campo declara o que edita no HTML:
//   data-f="<prefixo>.<campo>" data-id="<id do registro>"
// e este módulo converte o valor e pede a gravação ao store. Nenhuma tela precisa tratar isso.
import {parseNumber} from '../core/format.js';

const COLLECTION_BY_PREFIX = {cfg: 'config', it: 'items', p: 'people', sch: 'schedule', ck: 'checklist', car: 'cars'};
const NUMERIC = new Set(['qty', 'est', 'real', 'extra', 'day', 'seats', 'fuel', 'tolls']);
const REQUIRED = new Set(['name', 'text']);

function readValue(el, key) {
  if (el.type === 'checkbox') return el.checked;
  if (NUMERIC.has(key)) return parseNumber(el.value);
  return el.value;
}

/**
 * Grava o valor de um campo data-f genérico.
 * @returns {boolean} se o campo era genérico (tratado aqui)
 */
export function applyField(ctx, el) {
  const [prefix, key] = (el.dataset.f || '').split('.');
  const col = COLLECTION_BY_PREFIX[prefix];
  if (!col || !key) return false;
  const record = col === 'config' ? ctx.data.config : ctx.data[col].find(x => x.id === el.dataset.id);
  if (!record) return true;
  let value = readValue(el, key);
  if (REQUIRED.has(key)) {
    value = String(value).trim();
    if (!value) { el.value = record[key]; return true; }
  }
  if (record[key] === value) return true;
  ctx.store.patch(col, col === 'config' ? null : record.id, {[key]: value});
  return true;
}
