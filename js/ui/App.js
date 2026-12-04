// Casca do app: desenha cabeçalho, abas e a tela ativa, e repassa cada evento para a tela certa.
// Não conhece regra de negócio nem onde os dados ficam.
import {countdownText, tripSubtitle} from '../domain/trip.js';
import {applyField} from './FieldBinder.js';
import {$, captureFocus, confirmDialog, copyText, downloadJson, isTyping, pickTextFile, restoreFocus, toast} from './dom.js';

const LIVE_DELAY_MS = 900;

const ERROR_MESSAGES = {
  'read-only': 'Você só pode visualizar estes dados',
  'blocked': 'Esta parte ainda não está liberada no banco do grupo. Atualize as regras do Firestore.',
  'permission-denied': 'O banco recusou a gravação. Confira as regras do Firestore.',
  'resource-exhausted': 'O limite gratuito do banco acabou por hoje. Amanhã volta a funcionar.',
};

/** Texto do selo de sincronização no topo, com as alterações que ainda não foram enviadas. */
export function syncLabel(shared, status) {
  if (!shared) return '📱 Neste aparelho';
  if (status.readOnly) return '👁️ Só leitura';
  const n = status.pending || 0;
  const changes = `${n} ${n === 1 ? 'alteração' : 'alterações'}`;
  if (status.sync === 'offline') return n ? `☁️ Sem sinal · ${changes} para enviar` : '☁️ Sem sinal: sincroniza depois';
  return n ? `☁️ Enviando ${changes}...` : '☁️ Sincronizado';
}

export class App {
  #store; #prefs; #session; #views; #weather; #root;
  #renderQueued = false;
  #renderPending = false;
  #liveTimers = new Map();

  /**
   * @param {object} deps
   * @param {import('../state/AppStore.js').AppStore} deps.store
   * @param {import('../state/UiPrefs.js').UiPrefs} deps.prefs
   * @param {import('../state/GroupSession.js').GroupSession} deps.session
   * @param {import('./View.js').View[]} deps.views
   * @param {import('../data/WeatherService.js').WeatherService} deps.weather
   */
  constructor({store, prefs, session, views, weather}) {
    this.#store = store;
    this.#prefs = prefs;
    this.#session = session;
    this.#views = views;
    this.#weather = weather;
    this.#root = $('#app');
  }

  start() {
    this.#store.subscribe((event, payload) => event === 'change' ? this.requestRender() : this.#showError(payload));
    this.#weather.subscribe(() => this.requestRender());
    this.#bindEvents();
    setInterval(() => this.#renderCountdown(), 60000);
    this.render();
  }

  get #activeView() {
    return this.#views.find(v => v.id === this.#prefs.get('tab')) || this.#views[0];
  }

  /** @returns {import('./View.js').ViewContext} */
  #context() {
    return {
      data: this.#store.data,
      status: this.#store.status,
      store: this.#store,
      prefs: this.#prefs,
      session: this.#session,
      canWrite: this.#store.canWrite,
      weather: {
        state: this.#weather.state,
        refresh: () => this.#store.data && this.#weather.refresh(this.#store.data.config, {force: true}),
      },
      ui: {toast, confirm: confirmDialog, copy: copyText, download: downloadJson, pickFile: pickTextFile},
      nav: {goTo: tab => this.#goTo(tab), render: () => this.render()},
    };
  }

  /** Junta várias mudanças num só desenho e não atrapalha quem está digitando. */
  requestRender() {
    if (this.#renderQueued) return;
    this.#renderQueued = true;
    queueMicrotask(() => {
      this.#renderQueued = false;
      if (isTyping(this.#root)) { this.#renderPending = true; return; }
      this.render();
    });
  }

  render() {
    this.#renderPending = false;
    const view = this.#activeView;
    const {status} = this.#store;
    $('#tabs').innerHTML = this.#views.map(v => `<button data-tab="${v.id}" class="${v === view ? 'on' : ''}" ${v === view ? 'aria-current="page"' : ''}>
      <span class="ic" aria-hidden="true">${v.icon}</span>${v.label}</button>`).join('');
    $('#syncPill').textContent = syncLabel(this.#store.isShared, status);
    $('#bannerText').textContent = status.notice;
    $('#banner').hidden = !status.notice;

    if (this.#store.isLoading) {
      this.#root.innerHTML = `<div class="card empty">${status.slow
        ? 'Os dados do grupo estão demorando para chegar. Confira a conexão; a página continua tentando.'
        : 'Carregando os dados do grupo...'}</div>`;
      return;
    }
    const ctx = this.#context();
    const title = ctx.data.config.title || 'Pescaria';
    $('#hTitle').textContent = '🎣 ' + title;
    $('#hSub').textContent = tripSubtitle(ctx.data);
    document.title = title;
    const focus = captureFocus(this.#root);
    this.#root.innerHTML = view.render(ctx);
    restoreFocus(focus);
    view.afterRender?.(ctx);
    this.#renderCountdown();
  }

  #renderCountdown() {
    const el = $('#countdown');
    const text = this.#store.data ? countdownText(this.#store.data.config) : '';
    el.textContent = text;
    el.hidden = !text;
  }

  #goTo(tab) {
    this.#prefs.set('tab', tab);
    this.render();
    window.scrollTo(0, 0);
  }

  #showError(err) {
    toast(ERROR_MESSAGES[err?.code] || 'Não salvou. Confira a conexão e tente de novo.');
    if (err?.code === 'read-only') this.render();
  }

  #bindEvents() {
    $('#tabs').addEventListener('click', e => {
      const tab = e.target.closest('[data-tab]');
      if (!tab) return;
      if (isTyping(this.#root)) document.activeElement.blur();
      this.#goTo(tab.dataset.tab);
    });

    this.#root.addEventListener('click', e => {
      const el = e.target.closest('[data-act]');
      if (!el || this.#store.isLoading) return;
      const act = el.dataset.act;
      if (act === 'goto') return this.#goTo(el.dataset.tab);
      this.#activeView.actions?.[act]?.(this.#context(), el);
    });

    this.#root.addEventListener('submit', e => {
      e.preventDefault();
      const form = e.target;
      this.#activeView.forms?.[form.dataset.form]?.(this.#context(), new FormData(form), form);
    });

    this.#root.addEventListener('change', e => {
      const el = e.target;
      const view = this.#activeView;
      const ctx = this.#context();
      if (el.dataset.ui) { this.#prefs.set(el.dataset.ui, el.value); return this.render(); }
      if (view.onChange?.(ctx, el)) return;
      if (!el.dataset.f) return;
      if ('live' in el.dataset) clearTimeout(this.#liveTimers.get(el.dataset.f));
      if (!ctx.canWrite) { toast(ERROR_MESSAGES['read-only']); return this.render(); }
      const special = view.fields?.[el.dataset.f];
      if (special) special(ctx, el); else applyField(ctx, el);
    });

    // Textos longos (data-live) salvam sozinhos depois de uma pausa na digitação.
    this.#root.addEventListener('input', e => {
      const el = e.target;
      if (!('live' in el.dataset) || !el.dataset.f) return;
      clearTimeout(this.#liveTimers.get(el.dataset.f));
      this.#liveTimers.set(el.dataset.f, setTimeout(() => {
        if (this.#store.canWrite && !this.#store.isLoading) applyField(this.#context(), el);
      }, LIVE_DELAY_MS));
    });

    document.addEventListener('toggle', e => {
      const key = e.target.dataset?.key;
      if (!key) return;
      if (key.startsWith('sec:')) this.#prefs.setClosed(key, !e.target.open);
      else this.#activeView.onToggle?.(this.#context(), e.target);
    }, true);

    document.addEventListener('focusout', () => setTimeout(() => {
      if (this.#renderPending && !isTyping(this.#root)) this.render();
    }, 0));
  }
}
