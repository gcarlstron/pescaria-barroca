// Estado central do app: os dados da viagem, o status do armazenamento e o repositório em uso.
// A tela lê daqui e pede alterações por aqui; quem decide onde gravar é o repositório.

const INITIAL_STATUS = {
  mode: 'local', ready: false, slow: false, sync: '', configExists: true, saveOk: true, readOnly: false, notice: '',
};

export class AppStore {
  /** @type {import('../domain/model.js').TripData | null} */
  data = null;
  status = {...INITIAL_STATUS};
  /** @type {import('../data/Repository.js').Repository | null} */
  #repository = null;
  #listeners = new Set();

  /** @param {(event: 'change'|'error', payload?: any) => void} listener */
  subscribe(listener) {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  /** Troca o repositório (aparelho ↔ grupo). */
  use(repository, {notice = ''} = {}) {
    this.#repository?.stop();
    this.#repository = repository;
    this.data = null;
    this.status = {...INITIAL_STATUS, mode: repository.mode, notice};
    repository.start(
      data => { this.data = data; this.#emit('change'); },
      status => { Object.assign(this.status, status); this.#emit('change'); },
    );
    this.#emit('change');
  }

  get mode() { return this.status.mode; }
  get isShared() { return this.status.mode === 'shared'; }
  get canWrite() { return !this.status.readOnly; }
  get isLoading() { return !this.data || !this.status.ready; }

  create(col, record) { return this.#write(r => r.create(col, record)); }
  patch(col, id, fields) { return this.#write(r => r.patch(col, id, fields)); }
  remove(col, id) { return this.#write(r => r.remove(col, id)); }
  replaceAll(data) { return this.#write(r => r.replaceAll(data)); }

  /** @returns {Promise<boolean>} se a gravação foi aceita */
  async #write(operation) {
    if (!this.canWrite) { this.#emit('error', {code: 'read-only'}); return false; }
    try {
      await operation(this.#repository);
      return true;
    } catch (err) {
      if (err?.code === 'permission-denied') { this.status.readOnly = true; this.#emit('change'); }
      this.#emit('error', err);
      return false;
    }
  }

  #emit(event, payload) { this.#listeners.forEach(fn => fn(event, payload)); }
}
