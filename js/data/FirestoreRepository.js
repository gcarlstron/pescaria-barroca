// Dados do grupo no Firebase Firestore, em tempo real e com cache no aparelho (funciona sem sinal).
//
// Caminhos (iguais aos da versão anterior, para os grupos já criados continuarem funcionando):
//   grupos/<código>/trip/config      configuração da viagem
//   grupos/<código>/<coleção>/<id>   pessoas, compras, checklist, peixes e roteiro
import {FIREBASE_CONFIG, FIREBASE_SDK_URL} from '../config/firebase.js';
import {applyPatch, clone} from '../core/format.js';
import {COLLECTIONS, CONFIG_BLANK, OPTIONAL_COLLECTIONS, emptyData, normalize} from '../domain/model.js';
import {Repository} from './Repository.js';

const SLOW_MS = 10000;
let sdkPromise = null;

/** Carrega o SDK do Firestore sob demanda (só quem entra num grupo baixa o Firebase). */
export function loadFirestore() {
  if (!sdkPromise) {
    sdkPromise = (async () => {
      const [{initializeApp}, fs] = await Promise.all([
        import(`${FIREBASE_SDK_URL}/firebase-app.js`),
        import(`${FIREBASE_SDK_URL}/firebase-firestore.js`),
      ]);
      const app = initializeApp(FIREBASE_CONFIG);
      let db;
      try {
        db = fs.initializeFirestore(app, {localCache: fs.persistentLocalCache({tabManager: fs.persistentMultipleTabManager()})});
      } catch {
        db = fs.getFirestore(app); // navegador sem IndexedDB: funciona, só não guarda offline
      }
      return {db, fs};
    })();
    sdkPromise.catch(() => { sdkPromise = null; });
  }
  return sdkPromise;
}

export class FirestoreRepository extends Repository {
  #db; #fs; #prefix; #data = emptyData(); #unsubs = []; #queues = new Map(); #blocked = [];

  /** @param {{db: object, fs: object}} sdk */
  constructor(code, sdk) {
    super();
    this.code = code;
    this.#db = sdk.db;
    this.#fs = sdk.fs;
    this.#prefix = `grupos/${code}/`;
  }

  static async connect(code, loader = loadFirestore) {
    return new FirestoreRepository(code, await loader());
  }

  get mode() { return 'shared'; }

  start(onData, onStatus) {
    const {onSnapshot, collection} = this.#fs;
    const pending = new Set(['config', ...COLLECTIONS]);
    const blocked = this.#blocked;
    let ready = false;
    const timer = setTimeout(() => { if (!ready) onStatus({slow: true}); }, SLOW_MS);
    const received = key => {
      pending.delete(key);
      if (!ready && !pending.size) { ready = true; clearTimeout(timer); onStatus({ready: true, slow: false}); }
      onData(clone(this.#data));
    };
    const failed = err => {
      clearTimeout(timer);
      ready = true;
      onStatus({ready: true, readOnly: err?.code === 'permission-denied',
                notice: 'Não consegui ler os dados do grupo agora. Recarregue a página mais tarde.'});
    };

    this.#unsubs.push(onSnapshot(this.#ref('config'), {includeMetadataChanges: true}, snap => {
      const exists = snap.exists();
      this.#data.config = {...CONFIG_BLANK, ...(exists ? snap.data() : {})};
      onStatus({sync: snap.metadata.fromCache ? 'offline' : 'ok', configExists: exists});
      received('config');
    }, failed));

    COLLECTIONS.forEach(col => this.#unsubs.push(onSnapshot(collection(this.#db, this.#prefix + col), snap => {
      this.#data[col] = snap.docs.map(d => ({...d.data(), id: d.id}));
      received(col);
    }, err => {
      // Coleção nova que as regras ainda não liberam: fica vazia e o resto segue funcionando.
      if (!OPTIONAL_COLLECTIONS.includes(col) || err?.code !== 'permission-denied') return failed(err);
      blocked.push(col);
      onStatus({blocked: [...blocked]});
      received(col);
    })));
  }

  stop() {
    this.#unsubs.forEach(unsubscribe => unsubscribe());
    this.#unsubs = [];
  }

  create(col, record) {
    const body = clone(record);
    return this.#enqueue(`${col}/${record.id}`, () => this.#fs.setDoc(this.#ref(col, record.id), body));
  }

  patch(col, id, fields) {
    const body = clone(fields);
    return this.#enqueue(col === 'config' ? 'config' : `${col}/${id}`, async () => {
      try {
        await this.#fs.updateDoc(this.#ref(col, id), body);
      } catch (err) {
        // Documento ainda não existe no servidor: grava ele inteiro com a alteração.
        if (err?.code !== 'not-found') throw err;
        const current = col === 'config' ? this.#data.config : this.#data[col].find(x => x.id === id);
        if (!current) throw err;
        await this.#fs.setDoc(this.#ref(col, id), applyPatch(clone(current), body));
      }
    });
  }

  remove(col, id) {
    return this.#enqueue(`${col}/${id}`, () => this.#fs.deleteDoc(this.#ref(col, id)));
  }

  /** Uma única operação atômica: apaga o que saiu e grava o resto. */
  async replaceAll(data) {
    const next = normalize(clone(data));
    const batch = this.#fs.writeBatch(this.#db);
    batch.set(this.#ref('config'), next.config);
    COLLECTIONS.filter(col => !this.#blocked.includes(col)).forEach(col => {
      const keep = new Set(next[col].map(x => x.id));
      this.#data[col].forEach(old => { if (!keep.has(old.id)) batch.delete(this.#ref(col, old.id)); });
      next[col].forEach(x => batch.set(this.#ref(col, x.id), x));
    });
    await batch.commit();
  }

  #ref(col, id) {
    const {doc} = this.#fs;
    return col === 'config' ? doc(this.#db, this.#prefix + 'trip/config') : doc(this.#db, this.#prefix + col, id);
  }

  /** Uma gravação por vez em cada documento, na ordem em que foram pedidas. */
  #enqueue(key, task) {
    const previous = this.#queues.get(key) || Promise.resolve();
    const next = previous.catch(() => {}).then(task);
    this.#queues.set(key, next);
    return next;
  }
}
