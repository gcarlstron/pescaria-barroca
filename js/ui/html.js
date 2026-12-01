// Pedaços de HTML reaproveitados pelas telas. Todo texto vindo dos dados passa por esc().
import {labeledLines} from '../core/format.js';
import {sortedPeople, WHO_ALL} from '../domain/people.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

/** Linhas "Rótulo: texto" com o rótulo em negrito. */
export const richLines = text => labeledLines(text).map(({label, rest}) => label ? `<b>${esc(label)}:</b>${esc(rest)}` : esc(rest));

export const progressBar = (done, total) => `<div class="bar"><i style="width:${total ? Math.round(done / total * 100) : 0}%"></i></div>`;

export const selected = cond => cond ? 'selected' : '';
export const checked = cond => cond ? 'checked' : '';

/** Opções de pessoa para um <select>; com `withAll`, inclui "Todos". */
export function peopleOptions(data, current, emptyLabel, {withAll = false} = {}) {
  return `<option value="">${esc(emptyLabel)}</option>`
    + (withAll ? `<option value="${WHO_ALL}" ${selected(current === WHO_ALL)}>Todos</option>` : '')
    + sortedPeople(data).map(p => `<option value="${esc(p.id)}" ${selected(p.id === current)}>${esc(p.name)}</option>`).join('');
}

/** Seção recolhível que lembra se estava aberta (via data-key). */
export function collapsible(ctx, key, {icon, title, count = ''}, body) {
  return `<details class="card sec" data-key="sec:${key}" ${ctx.prefs.isClosed('sec:' + key) ? '' : 'open'}>
    <summary><span style="font-size:20px" aria-hidden="true">${icon}</span><h2>${esc(title)}</h2>${count ? `<span class="cnt">${count}</span>` : ''}</summary>
    ${body}
  </details>`;
}
