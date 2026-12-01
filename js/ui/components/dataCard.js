// Cartão "Dados": baixar configurações, backup completo, importar arquivo e voltar ao modelo.
import {defaultData} from '../../domain/defaults.js';
import {backupFile, configFile, fileName, importedData, parseFile} from '../../domain/transfer.js';

/** @type {import('../View.js').Component} */
export const dataCard = {
  render(ctx) {
    const where = ctx.store.isShared
      ? '<p class="small">Os dados ficam salvos no banco do grupo. Quem tem o link vê e altera as mesmas informações, em tempo real.</p>'
      : `<p class="small">Os dados ficam salvos <b>neste aparelho</b>, no navegador.</p>
         ${ctx.status.saveOk ? '' : '<p class="small" style="color:var(--warn)"><b>Atenção:</b> este navegador não está deixando salvar. Baixe o backup antes de fechar.</p>'}`;
    return `<div class="card note">
      <h2>Dados</h2>
      ${where}
      <ul class="clean small">
        <li><b>Configurações:</b> viagem, pessoas, Pix, roteiro, dicas e as listas de checklist e compras, sem as marcações. Mande o arquivo no grupo; quem importar fica com tudo igual e não perde o que já marcou.</li>
        <li><b>Backup completo:</b> tudo, inclusive marcações, valores pagos e peixes. Serve para trocar de aparelho.</li>
      </ul>
      <div class="btns">
        <button class="btn pri" data-act="exportConfig">⬇️ Baixar configurações</button>
        <button class="btn" data-act="exportBackup">💾 Baixar backup completo</button>
        ${ctx.canWrite ? '<button class="btn" data-act="importFile">📂 Importar arquivo</button>' : ''}
        ${ctx.store.isShared ? '' : '<button class="btn danger" data-act="resetDevice">↺ Voltar ao modelo inicial</button>'}
      </div>
    </div>`;
  },
  actions: {
    exportConfig(ctx) {
      ctx.ui.download(fileName('config'), configFile(ctx.data));
      ctx.ui.toast('Configurações baixadas');
    },
    exportBackup(ctx) {
      ctx.ui.download(fileName('backup'), backupFile(ctx.data));
      ctx.ui.toast('Backup baixado');
    },
    async importFile(ctx) {
      const text = await ctx.ui.pickFile();
      if (text == null) return;
      let parsed;
      try { parsed = parseFile(text); } catch { return ctx.ui.toast('Esse arquivo não é da pescaria'); }
      const where = ctx.store.isShared ? 'do grupo' : 'deste aparelho';
      const question = parsed.isConfig
        ? `Aplicar estas configurações (viagem, pessoas, roteiro, dicas, checklist e compras)? O que já foi marcado ${where} continua marcado nos itens que existirem no arquivo.`
        : `Substituir todos os dados ${where} por este backup completo?`;
      if (!await ctx.ui.confirm(question, parsed.isConfig ? 'Aplicar' : 'Substituir')) return;
      if (await ctx.store.replaceAll(importedData(ctx.store.data, parsed))) {
        ctx.ui.toast(parsed.isConfig ? 'Configurações aplicadas' : 'Backup importado');
      }
    },
    async resetDevice(ctx) {
      if (!await ctx.ui.confirm('Apagar tudo deste aparelho e voltar ao modelo inicial da pescaria?', 'Apagar')) return;
      if (await ctx.store.replaceAll(defaultData())) ctx.ui.toast('Modelo inicial restaurado');
    },
  },
};
