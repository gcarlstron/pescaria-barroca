// Checklist: itens "do grupo" (um ok só, com quem leva) e "pessoais" (cada pessoa marca o seu em dp[pessoa]).
import {byOrder, nextOrder, uid} from '../core/format.js';
import {DEFAULT_SCOPE} from './defaults.js';

export const GROUP = 'grupo';
export const PERSONAL = 'pessoal';
/** Estado pessoal "não preciso": o item sai da conta daquela pessoa. */
export const NOT_NEEDED = 'na';

/** Itens antigos não têm `scope`; nesse caso vale o escopo do modelo, pelo id. */
export const scopeOf = it => it.scope || DEFAULT_SCOPE[it.id] || GROUP;

/** true = separado, 'na' = não preciso, vazio = pendente. */
export const personalState = (it, personId) => (it.dp || {})[personId];

export const isDone = (it, view, personId) => view === GROUP ? !!it.d : personalState(it, personId) === true;

export const isNotNeeded = (it, view, personId) => view === PERSONAL && personalState(it, personId) === NOT_NEEDED;

export const isPending = (it, view, personId) => !isDone(it, view, personId) && !isNotNeeded(it, view, personId);

export const itemsIn = (data, view) => data.checklist.filter(i => scopeOf(i) === view);

export function progress(items, view, personId) {
  const valid = items.filter(i => !isNotNeeded(i, view, personId));
  return {done: valid.filter(i => isDone(i, view, personId)).length, total: valid.length};
}

export const personalProgress = (data, personId) => progress(itemsIn(data, PERSONAL), PERSONAL, personId);

/** Grupos de uma seção, na ordem dos itens: [{title, items}]. */
export function groupsOf(data, sectionId) {
  const groups = [];
  data.checklist.filter(i => i.sec === sectionId).sort(byOrder).forEach(i => {
    let g = groups.find(x => x.title === i.grp);
    if (!g) groups.push(g = {title: i.grp, items: []});
    g.items.push(i);
  });
  return groups;
}

/** Campo a gravar para mudar a marcação pessoal (caminho com ponto, para não sobrescrever as outras pessoas). */
export const personalField = (personId, value) => ({['dp.' + personId]: value});

export const toggledNotNeeded = (it, personId) => personalState(it, personId) === NOT_NEEDED ? false : NOT_NEEDED;

export const newChecklistItem = (data, {sec, grp, text, scope}) => ({
  id: 'c' + uid(), sec, grp: grp || 'Extras', text, scope, d: false, w: '', dp: {}, order: nextOrder(data.checklist),
});
