// Contrato das telas (abas) e dos componentes reaproveitáveis.
//
// Cada tela é um objeto independente; para criar uma aba nova basta escrever um módulo com este formato
// e registrá-lo em views/index.js. O App não precisa mudar.

/**
 * @typedef {Object} ViewContext
 * @property {import('../domain/model.js').TripData} data
 * @property {object} status                         status do armazenamento (AppStore.status)
 * @property {import('../state/AppStore.js').AppStore} store
 * @property {import('../state/UiPrefs.js').UiPrefs} prefs
 * @property {import('../state/GroupSession.js').GroupSession} session
 * @property {boolean} canWrite
 * @property {{state: import('../data/WeatherService.js').WeatherState, refresh: () => void}} weather
 * @property {{toast: Function, confirm: Function, copy: Function, download: Function, pickFile: Function}} ui
 * @property {{goTo: (tab: string) => void, render: () => void}} nav
 */

/**
 * @typedef {Object} Component
 * @property {(ctx: ViewContext) => string} render
 * @property {Object<string, (ctx: ViewContext, el: HTMLElement) => any>} [actions]   cliques em [data-act]
 * @property {Object<string, (ctx: ViewContext, form: FormData, el: HTMLFormElement) => any>} [forms]  envios de [data-form]
 * @property {Object<string, (ctx: ViewContext, el: HTMLElement) => any>} [fields]    campos [data-f] especiais
 */

/**
 * @typedef {Component & {
 *   id: string, label: string, icon: string,
 *   onChange?: (ctx: ViewContext, el: HTMLElement) => boolean,
 *   onToggle?: (ctx: ViewContext, el: HTMLDetailsElement) => void,
 *   afterRender?: (ctx: ViewContext) => void,
 * }} View
 */

/** Junta as ações, formulários e campos de componentes numa tela. */
export function withComponents(view, ...components) {
  const merge = key => Object.assign({}, ...components.map(c => c[key] || {}), view[key] || {});
  return {...view, actions: merge('actions'), forms: merge('forms'), fields: merge('fields')};
}
