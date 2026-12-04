// Aba Pesca: registrar peixes (com foto), placar, diário e álbum, respeitando a piracema.
import {formatNumber, parseNumber, round2} from '../../core/format.js';
import {SPECIES_ALLOWED, SPECIES_NATIVE} from '../../domain/catalog.js';
import {catchesNewestFirst, catchesWithPhoto, isNative, newCatch, scoreboard} from '../../domain/fishing.js';
import {personName} from '../../domain/people.js';
import {WEEKDAYS} from '../../domain/trip.js';
import {esc, peopleOptions} from '../html.js';
import {pickImage, shrinkImage} from '../image.js';

/** Foto escolhida para o próximo registro, campos já preenchidos e foto ampliada no diário (estado só desta tela). */
let draftPhoto = '';
let draftFields = null;
let enlarged = '';
const FORM_IDS = ['catchWho', 'spSel', 'catchKg', 'destSel'];
const keepForm = () => { draftFields = Object.fromEntries(FORM_IDS.map(id => [id, document.getElementById(id)?.value ?? ''])); };
const restoreForm = () => {
  if (!draftFields) return;
  FORM_IDS.forEach(id => { const el = document.getElementById(id); if (el && draftFields[id] !== '') el.value = draftFields[id]; });
  draftFields = null;
};

const options = list => list.map(s => `<option>${s}</option>`).join('');

const catchTime = ts => {
  const d = new Date(ts);
  return isNaN(d) ? '' : WEEKDAYS[d.getDay()].slice(0, 3).toLowerCase() + ' ' + d.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'});
};

const caption = (ctx, c) => `${personName(ctx.data, c.who) || '?'} · ${c.sp}${c.kg ? ' · ' + formatNumber(c.kg) + ' kg' : ''}`;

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
      <div class="full photo-pick">
        ${draftPhoto ? `<img src="${draftPhoto}" alt="Foto do peixe" class="thumb">` : ''}
        <button type="button" class="btn" data-act="pickDraftPhoto">📷 ${draftPhoto ? 'Trocar foto' : 'Foto (opcional)'}</button>
        ${draftPhoto ? '<button type="button" class="linkbtn" data-act="clearDraftPhoto">tirar foto</button>' : ''}
      </div>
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

function albumCard(ctx) {
  const photos = catchesWithPhoto(ctx.data);
  if (!photos.length) return '';
  return `<div class="card"><div class="cat-h"><h2>Álbum</h2><span class="muted small">${photos.length} ${photos.length === 1 ? 'foto' : 'fotos'}</span></div>
    <div class="album">${photos.map(c => `<figure>
      <button class="photo-btn" data-act="enlarge" data-id="${esc(c.id)}" aria-label="Ampliar foto"><img src="${c.photo}" alt="${esc(caption(ctx, c))}" loading="lazy"></button>
      <figcaption>${esc(caption(ctx, c))}</figcaption></figure>`).join('')}</div>
  </div>`;
}

function logCard(ctx) {
  if (!ctx.data.catches.length) return '';
  return `<div class="card"><h2>Diário de pesca</h2>
    ${catchesNewestFirst(ctx.data).map(c => `<div class="tr">
      ${c.photo ? `<button class="photo-btn" data-act="enlarge" data-id="${esc(c.id)}" aria-label="Ampliar foto"><img src="${c.photo}" alt="" class="thumb small-thumb"></button>` : ''}
      <span class="muted small">${esc(catchTime(c.ts))}</span><b>${esc(personName(ctx.data, c.who) || '?')}</b>
      <span>${esc(c.sp)}${c.kg ? ' · ' + esc(formatNumber(c.kg)) + ' kg' : ''}</span>
      <span class="badge ${c.native ? 'red' : ''}">${c.kept ? 'guardado' : 'devolvido'}</span>
      ${ctx.canWrite ? `<span style="margin-left:auto;display:flex;gap:2px">
        <button class="x" data-act="addPhoto" data-id="${esc(c.id)}" aria-label="${c.photo ? 'Trocar foto' : 'Adicionar foto'}" title="${c.photo ? 'Trocar foto' : 'Adicionar foto'}">📷</button>
        <button class="x" data-act="deleteCatch" data-id="${esc(c.id)}" aria-label="Remover registro">×</button></span>` : ''}
      ${enlarged === c.id && c.photo ? `<img src="${c.photo}" alt="${esc(caption(ctx, c))}" class="big-photo">` : ''}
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

/** Escolhe a foto (precisa começar direto no toque) e devolve ela já reduzida. */
async function choosePhoto(ctx) {
  const file = await pickImage();
  if (!file) return '';
  try {
    return await shrinkImage(file);
  } catch (err) {
    ctx.ui.toast(err.message);
    return '';
  }
}

/** @type {import('../View.js').View} */
export const fishingView = {
  id: 'pesca', label: 'Pesca', icon: '🎣',
  render: ctx => RULES + (ctx.canWrite ? registerForm(ctx) : '') + scoreCard(ctx.data) + albumCard(ctx) + logCard(ctx),
  afterRender() { restoreForm(); syncSpeciesRule(); },
  onChange(ctx, el) {
    if (el.id !== 'spSel') return false;
    syncSpeciesRule();
    return true;
  },
  actions: {
    async pickDraftPhoto(ctx) {
      const photo = await choosePhoto(ctx);
      if (photo) { draftPhoto = photo; keepForm(); ctx.nav.render(); }
    },
    clearDraftPhoto(ctx) { draftPhoto = ''; keepForm(); ctx.nav.render(); },
    async addPhoto(ctx, el) {
      const photo = await choosePhoto(ctx);
      if (photo && await ctx.store.patch('catches', el.dataset.id, {photo})) ctx.ui.toast('Foto salva 📷');
    },
    enlarge(ctx, el) {
      enlarged = enlarged === el.dataset.id ? '' : el.dataset.id;
      ctx.nav.render();
      if (enlarged) setTimeout(() => document.querySelector('.big-photo')?.scrollIntoView({behavior: 'smooth', block: 'center'}), 0);
    },
    async deleteCatch(ctx, el) {
      if (await ctx.ui.confirm('Remover este registro de peixe?', 'Remover')) ctx.store.remove('catches', el.dataset.id);
    },
  },
  forms: {
    addCatch(ctx, form) {
      const who = form.get('who');
      if (!who) return ctx.ui.toast('Escolha quem pescou');
      const record = newCatch({
        who, species: form.get('sp'), kg: parseNumber(form.get('kg')), keep: form.get('dest') === 'guardado', photo: draftPhoto,
      });
      ctx.prefs.set('lastWho', who);
      document.getElementById('catchKg').value = '';
      draftPhoto = '';
      ctx.store.create('catches', record);
      ctx.ui.toast(record.native ? 'Registrado. Devolve ele para a água! 🐟' : 'Peixe registrado 🎣');
    },
  },
};
