// Cartão "Sincronizar com o grupo": criar, entrar, copiar o link e sair.
import {clone} from '../../core/format.js';
import {codeFromText, groupLink} from '../../data/groupLink.js';

const HEADER = '<h2>Sincronizar com o grupo</h2>';

function renderDisabled() {
  return `<div class="card">${HEADER}
    <p class="small muted">A sincronização ainda não foi ligada neste site. Enquanto isso, use "Baixar configurações" e "Importar arquivo" no fim desta página.</p></div>`;
}

function renderConnected() {
  return `<div class="card">${HEADER}
    <p class="small">✅ Conectado ao grupo. O que alguém muda aparece para todo mundo. Sem sinal, o app guarda o que você marcar e envia quando a internet voltar.</p>
    <p class="small muted">Quem tiver o link do grupo consegue ver e editar tudo. Mande só para quem vai na pescaria.</p>
    <div class="btns"><button class="btn pri" data-act="copyGroup">🔗 Copiar link do grupo</button>
      <button class="btn danger" data-act="leaveGroup">Sair do grupo</button></div></div>`;
}

function renderDeviceOnly() {
  return `<div class="card">${HEADER}
    <p class="small">Agora os dados estão só neste aparelho. Crie um grupo para todo mundo ver e marcar as mesmas coisas, ou entre no grupo que alguém já criou.</p>
    <div class="btns"><button class="btn pri" data-act="createGroup">Criar grupo com os dados deste aparelho</button></div>
    <form class="add" data-form="joinGroup"><input type="text" name="g" id="joinGroup" placeholder="Cole o link ou o código do grupo" autocomplete="off"><button class="btn">Entrar</button></form></div>`;
}

/** @type {import('../View.js').Component} */
export const syncCard = {
  render(ctx) {
    if (!ctx.session.enabled) return renderDisabled();
    return ctx.store.isShared ? renderConnected() : renderDeviceOnly();
  },
  actions: {
    copyGroup: ctx => ctx.ui.copy(groupLink(ctx.session.code)),
    async leaveGroup(ctx) {
      if (!await ctx.ui.confirm('Sair do grupo? Este aparelho volta a mostrar só os dados dele. O grupo continua existindo para os outros.', 'Sair')) return;
      ctx.session.leave();
      ctx.ui.toast('Você saiu do grupo');
    },
    async createGroup(ctx) {
      if (!await ctx.ui.confirm('Criar um grupo novo com os dados deste aparelho? Depois é só copiar o link e mandar para o pessoal.', 'Criar grupo')) return;
      const mine = clone(ctx.data);
      try {
        if (await ctx.session.create(mine)) ctx.ui.toast('Grupo criado. Toque em "Copiar link do grupo" e mande no WhatsApp.');
      } catch {
        ctx.ui.toast('Não consegui criar o grupo. Confira a internet.');
      }
    },
  },
  forms: {
    joinGroup(ctx, form) {
      const code = codeFromText(form.get('g'));
      if (!code) return ctx.ui.toast('Esse link ou código de grupo não é válido');
      ctx.session.join(code).then(() => ctx.ui.toast('Você entrou no grupo'), () => ctx.ui.toast('Não consegui conectar. Confira a internet.'));
    },
  },
};
