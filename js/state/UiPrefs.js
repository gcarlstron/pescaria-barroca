// Preferências de tela deste aparelho (aba aberta, filtros, seções fechadas, quem sou eu no checklist).
// Ficam só no aparelho: não são dados da viagem.
import {STORAGE_KEYS, storage as defaultStorage} from '../core/storage.js';

const DEFAULTS = {
  tab: 'info', closed: {}, onlyPending: false, fCompras: 'all', editCheck: false, lastWho: '', ckView: 'grupo', me: '',
};

export class UiPrefs {
  #storage; #key; #values;

  constructor({storage = defaultStorage, key = STORAGE_KEYS.ui} = {}) {
    this.#storage = storage;
    this.#key = key;
    this.#values = {...DEFAULTS, ...(storage.readJson(key) || {})};
  }

  get(name) { return this.#values[name]; }

  set(name, value) {
    this.#values[name] = value;
    this.#storage.writeJson(this.#key, this.#values);
  }

  toggle(name) { this.set(name, !this.#values[name]); }

  isClosed(key) { return !!this.#values.closed[key]; }

  setClosed(key, closed) {
    const next = {...this.#values.closed};
    if (closed) next[key] = 1; else delete next[key];
    this.set('closed', next);
  }
}
