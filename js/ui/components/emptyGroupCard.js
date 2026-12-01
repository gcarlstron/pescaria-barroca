// Aviso de grupo vazio, com as opções de enviar os dados do aparelho ou começar com o modelo.
import {LocalRepository} from '../../data/LocalRepository.js';
import {defaultData} from '../../domain/defaults.js';
import {isEmpty} from '../../domain/model.js';

async function send(ctx, el, data, question) {
  if (!await ctx.ui.confirm(question, 'Enviar')) return;
  el.disabled = true;
  ctx.ui.toast('Salvando no grupo...');
  if (await ctx.store.replaceAll(data)) ctx.ui.toast('Dados enviados para o grupo');
  else el.disabled = false;
}

/** @type {import('../View.js').Component} */
export const emptyGroupCard = {
  render(ctx) {
    if (!ctx.store.isShared || !isEmpty(ctx.data, ctx.status.configExists)) return '';
    return `<div class="card note"><h2>Grupo vazio</h2>
      <p class="small">Este grupo ainda não tem dados. Envie o que já está neste aparelho ou comece com o modelo da pescaria (checklist, compras, pessoas e roteiro).</p>
      ${ctx.canWrite ? `<div class="btns"><button class="btn pri" data-act="seedLocal">Enviar os dados deste aparelho</button>
        <button class="btn" data-act="seed">Começar com o modelo</button></div>` : ''}</div>`;
  },
  actions: {
    seedLocal: (ctx, el) => send(ctx, el, LocalRepository.read(), 'Enviar para o grupo os dados que estão neste aparelho?'),
    seed: (ctx, el) => send(ctx, el, defaultData(), 'Carregar o modelo da pescaria no grupo?'),
  },
};
