// Entrar, criar e sair de um grupo: escolhe qual repositório o AppStore usa.
import {codeFromText, newGroupCode, showCodeInUrl} from '../data/groupLink.js';

const OFFLINE_NOTICE = 'Não consegui conectar ao grupo agora (sem internet?). Mostrando os dados deste aparelho; recarregue quando tiver sinal.';

export class GroupSession {
  code = '';
  #store; #membership; #createLocal; #connectRemote; #enabled;

  /**
   * @param {object} deps
   * @param {import('./AppStore.js').AppStore} deps.store
   * @param {import('../data/groupLink.js').GroupMembership} deps.membership
   * @param {() => import('../data/Repository.js').Repository} deps.createLocal
   * @param {(code: string) => Promise<import('../data/Repository.js').Repository>} deps.connectRemote
   * @param {boolean} deps.enabled  sincronização configurada
   */
  constructor({store, membership, createLocal, connectRemote, enabled}) {
    this.#store = store;
    this.#membership = membership;
    this.#createLocal = createLocal;
    this.#connectRemote = connectRemote;
    this.#enabled = enabled;
  }

  get enabled() { return this.#enabled; }

  /** Ao abrir o app: grupo do link, ou o grupo lembrado, ou os dados do aparelho. */
  async resume(urlHash) {
    const code = codeFromText(urlHash) || this.#membership.savedCode;
    if (!this.#enabled || !code) return this.useDevice();
    try { await this.join(code); } catch { this.useDevice(OFFLINE_NOTICE); }
  }

  useDevice(notice = '') {
    this.code = '';
    this.#store.use(this.#createLocal(), {notice});
  }

  async join(code) {
    const repository = await this.#connectRemote(code);
    this.code = code;
    this.#membership.remember(code);
    showCodeInUrl(code);
    this.#store.use(repository);
  }

  leave() {
    this.#membership.forget();
    showCodeInUrl('');
    this.useDevice();
  }

  /** Cria um grupo novo e envia para ele os dados informados. */
  async create(data) {
    await this.join(newGroupCode());
    return this.#store.replaceAll(data);
  }
}
