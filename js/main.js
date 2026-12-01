// Ponto de montagem do app: cria as peças e liga umas nas outras (injeção de dependências).
// É o único lugar que conhece as implementações concretas.
import {FIREBASE_CONFIG} from './config/firebase.js';
import {FirestoreRepository} from './data/FirestoreRepository.js';
import {codeFromText, GroupMembership} from './data/groupLink.js';
import {LocalRepository} from './data/LocalRepository.js';
import {AppStore} from './state/AppStore.js';
import {GroupSession} from './state/GroupSession.js';
import {UiPrefs} from './state/UiPrefs.js';
import {App} from './ui/App.js';
import {toast} from './ui/dom.js';
import {VIEWS} from './ui/views/index.js';

const store = new AppStore();
const prefs = new UiPrefs();
const session = new GroupSession({
  store,
  membership: new GroupMembership(),
  createLocal: () => new LocalRepository(),
  connectRemote: code => FirestoreRepository.connect(code),
  enabled: !!FIREBASE_CONFIG,
});
const app = new App({store, prefs, session, views: VIEWS});

app.start();
session.resume(location.hash);

// Abrir outro link de grupo com o app já aberto troca de grupo.
window.addEventListener('hashchange', () => {
  const code = codeFromText(location.hash);
  if (session.enabled && code && code !== session.code) {
    session.join(code).catch(() => toast('Não consegui conectar. Confira a internet.'));
  }
});

// Guarda o site no aparelho para abrir mesmo sem sinal (só funciona em http/https).
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* sem cache offline; o site funciona igual */ });
}
