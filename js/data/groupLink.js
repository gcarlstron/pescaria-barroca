// Código e link do grupo (#grupo=<código>) e a lembrança de qual grupo este aparelho usa.
import {STORAGE_KEYS, storage as defaultStorage} from '../core/storage.js';

const CODE = /^[a-z0-9]{16,40}$/;
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

/** Aceita o link completo ou só o código; devolve '' se não for válido. */
export function codeFromText(text) {
  const m = /grupo=([a-z0-9]{16,40})/.exec(text || '');
  if (m) return m[1];
  const s = String(text || '').trim().toLowerCase();
  return CODE.test(s) ? s : '';
}

/** 20 caracteres aleatórios: impossível de adivinhar, e é o que protege o grupo. */
export const newGroupCode = () => Array.from(crypto.getRandomValues(new Uint8Array(20)), b => ALPHABET[b % 36]).join('');

export const groupLink = (code, href = location.href) => href.split('#')[0] + '#grupo=' + code;

/** Mostra (ou tira) o código do grupo no endereço da página, sem recarregar. */
export function showCodeInUrl(code) {
  try { history.replaceState(null, '', location.href.split('#')[0] + (code ? '#grupo=' + code : '')); } catch { /* file:// */ }
}

export class GroupMembership {
  #storage; #key;
  constructor({storage = defaultStorage, key = STORAGE_KEYS.group} = {}) {
    this.#storage = storage;
    this.#key = key;
  }
  get savedCode() { return this.#storage.read(this.#key); }
  remember(code) { this.#storage.write(this.#key, code); }
  forget() { this.#storage.remove(this.#key); }
}
