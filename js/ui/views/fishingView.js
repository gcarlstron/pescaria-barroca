// Aba Pesca: registrar peixes, placar e diário (respeitando a piracema).
import {formatNumber, parseNumber, round2} from '../../core/format.js';
import {SPECIES_ALLOWED, SPECIES_NATIVE} from '../../domain/catalog.js';
import {catchesNewestFirst, isNative, newCatch, scoreboard} from '../../domain/fishing.js';
import {personName} from '../../domain/people.js';
import {WEEKDAYS} from '../../domain/trip.js';
import {esc, peopleOptions} from '../html.js';

const options = list => list.map(s => `<option>${s}</option>`).join('');

const catchTime = ts => {
  const d = new Date(ts);
  return isNaN(d) ? '' : WEEKDAYS[d.getDay()].slice(0, 3).toLowerCase() + ' ' + d.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'});
};

const RULES = `<div class="card alert small">
  <b>Piracema:</b> nativas (traíra, lambari selvagem, jundiá, robalo) voltam para a água na hora. Não nativas: até <b>10 kg + 1 exemplar</b> por pescador.
</div>`;

function registerForm(ctx) {
  return `<div class="card">
    <h2>Registrar peixe</h2>
    <form data-form="addCatch" class="fields plain">
      <label>Pescador<select name="who" id="catchWho">${peopleOptions(ctx.data, ctx.prefs.get('lastWho'), 'Quem pescou?')}</select></label>
      <label>Espécie<select name="sp" id="spSel">
        <optgroup label="Permitidas (não nativas)">${options(SPECIES_ALLOWED)}</optgroup>
        <optgroup label="Nativas: devolver">${options(SPECIES_NATIVE)}</optgroup>
      </select></label>
      <label>Peso (kg)<input type="text" inputmode="decimal" name="kg" id="catchKg" placeholder="opcional"></label>
      <label>Destino<select name="dest" id="destSel"><option value="solto">Devolvido à água</option><option value="guardado">Guardado</option></select></label>
      <p class="full small" id="spWarn" style="margin:0;color:var(--warn)" hidden>Espécie nativa: proibido guardar durante a piracema. Devolva na hora.</p>
      <div class="full"><button class="btn pri">🐟 Registrar</button></div>
    </form>
  </div>`;
}

function scoreCard(data) {
  const board = scoreboard(data);
  if (!board.length) return '<div class="card"><h2>Placar</h2><p class="empty">Nenhum peixe ainda. Bora! 🎣</p></div>';
  return `<div class="card">
    <h2>Placar</h2>
    <div class="tablewrap"><table><thead><tr><th>Pescador</th><th class="r">Peixes</th><th class="r">Maior</th><th class="r">Guardado</th></tr></thead><tbody>
      ${board.map((s, i) => `<tr><td>${i === 0 ? '🏆 ' : ''}${esc(s.person.name)}</td><td class="r">${s.count}</td>
        <td class="r">${s.biggest ? formatNumber(s.biggest) + ' kg' : '–'}</td>
        <td class="r" ${s.overLimit ? 'style="color:var(--warn);font-weight:600"' : ''}>${formatNumber(round2(s.keptKg))} kg${s.overLimit ? ' ⚠️' : ''}</td></tr>`).join('')}
    </tbody></table></div>
    <p class="muted small" style="margin-top:8px">⚠️ = passou da cota de 10 kg (+1 exemplar).</p>
  </div>`;
}

function logCard(ctx) {
  if (!ctx.data.catches.length) return '';
  return `<div class="card"><h2>Diário de pesca</h2>
    ${catchesNewestFirst(ctx.data).map(c => `<div class="tr">
      <span class="muted small">${esc(catchTime(c.ts))}</span><b>${esc(personName(ctx.data, c.who) || '?')}</b>
      <span>${esc(c.sp)}${c.kg ? ' · ' + esc(formatNumber(c.kg)) + ' kg' : ''}</span>
      <span class="badge ${c.native ? 'red' : ''}">${c.kept ? 'guardado' : 'devolvido'}</span>
      ${ctx.canWrite ? `<button class="x" data-act="deleteCatch" data-id="${esc(c.id)}" aria-label="Remover registro" style="margin-left:auto">×</button>` : ''}
    </div>`).join('')}
  </div>`;
}

/** Espécie nativa: trava o destino em "devolvido" e mostra o aviso. */
function syncSpeciesRule() {
  const species = document.getElementById('spSel');
  if (!species) return;
  const native = isNative(species.value);
  const dest = document.getElementById('destSel');
  dest.querySelector('option[value=guardado]').disabled = native;
  if (native) dest.value = 'solto';
  document.getElementById('spWarn').hidden = !native;
}

/** @type {import('../View.js').View} */
export const fishingView = {
  id: 'pesca', label: 'Pesca', icon: '🎣',
  render: ctx => RULES + (ctx.canWrite ? registerForm(ctx) : '') + scoreCard(ctx.data) + logCard(ctx),
  afterRender: syncSpeciesRule,
  onChange(ctx, el) {
    if (el.id !== 'spSel') return false;
    syncSpeciesRule();
    return true;
  },
  actions: {
    async deleteCatch(ctx, el) {
      if (await ctx.ui.confirm('Remover este registro de peixe?', 'Remover')) ctx.store.remove('catches', el.dataset.id);
    },
  },
  forms: {
    addCatch(ctx, form) {
      const who = form.get('who');
      if (!who) return ctx.ui.toast('Escolha quem pescou');
      const record = newCatch({who, species: form.get('sp'), kg: parseNumber(form.get('kg')), keep: form.get('dest') === 'guardado'});
      ctx.prefs.set('lastWho', who);
      document.getElementById('catchKg').value = '';
      ctx.store.create('catches', record);
      ctx.ui.toast(record.native ? 'Registrado. Devolve ele para a água! 🐟' : 'Peixe registrado 🎣');
    },
  },
};
