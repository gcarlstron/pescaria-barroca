// Dados guardados só neste aparelho (localStorage).
import {applyPatch, clone} from '../core/format.js';
import {STORAGE_KEYS, storage as defaultStorage} from '../core/storage.js';
import {defaultData} from '../domain/defaults.js';
import {normalize} from '../domain/model.js';
import {Repository} from './Repository.js';

export class LocalRepository extends Repository {
  #storage; #key; #data = null; #onData = null; #onStatus = null;

  constructor({storage = defaultStorage, key = STORAGE_KEYS.data} = {}) {
    super();
    this.#storage = storage;
    this.#key = key;
  }

  get mode() { return 'local'; }

  /** Lê os dados guardados no aparelho, ou o modelo inicial se ainda não houver nada. */
  static read({storage = defaultStorage, key = STORAGE_KEYS.data} = {}) {
    const saved = storage.readJson(key);
    return saved && saved.config ? normalize(saved) : defaultData();
  }

  start(onData, onStatus) {
    this.#onData = onData;
    this.#onStatus = onStatus;
    this.#data = LocalRepository.read({storage: this.#storage, key: this.#key});
    onStatus({ready: true, configExists: true, saveOk: true});
    this.#emit();
  }

  stop() { this.#onData = this.#onStatus = null; }

  async create(col, record) {
    this.#data[col].push(clone(record));
    this.#commit();
  }

  async patch(col, id, fields) {
    const target = col === 'config' ? this.#data.config : this.#data[col].find(x => x.id === id);
    if (!target) return;
    applyPatch(target, clone(fields));
    this.#commit();
  }

  async remove(col, id) {
    this.#data[col] = this.#data[col].filter(x => x.id !== id);
    this.#commit();
  }

  async replaceAll(data) {
    this.#data = normalize(clone(data));
    this.#commit();
  }

  #commit() {
    const saveOk = this.#storage.writeJson(this.#key, this.#data);
    this.#onStatus?.({saveOk});
    this.#emit();
  }

  #emit() { this.#onData?.(clone(this.#data)); }
}
