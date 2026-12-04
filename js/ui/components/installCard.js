// Cartão "Instalar como app": botão no Android/Chrome e instruções para iPhone.

/** Pedido de instalação guardado pelo navegador (Android/Chrome); só existe quando dá para instalar. */
let installPrompt = null;
let onChange = () => {};

/** Chamar uma vez ao abrir o app: escuta quando o navegador oferece a instalação. */
export function watchInstall(rerender) {
  onChange = rerender;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; onChange(); });
  window.addEventListener('appinstalled', () => { installPrompt = null; onChange(); });
}

const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

/** @type {import('../View.js').Component} */
export const installCard = {
  render() {
    if (isInstalled()) return '';
    const how = installPrompt
      ? '<div class="btns"><button class="btn pri" data-act="installApp">📲 Instalar app</button></div>'
      : isIos()
        ? '<p class="small">No iPhone: abra no <b>Safari</b>, toque em <b>Compartilhar</b> (o quadrado com a seta) e depois em <b>Adicionar à Tela de Início</b>.</p>'
        : '<p class="small">No Android: no menu do Chrome (⋮), toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</p>';
    return `<div class="card">
      <h2>Instalar como app</h2>
      <p class="small muted">Fica um ícone na tela inicial e o site abre em tela cheia, funcionando até sem sinal.</p>
      ${how}
      ${isIos() ? '<p class="small muted">No iPhone o app instalado guarda os dados separado do Safari: se estiver num grupo, abra o link do grupo de novo dentro do app ou cole o código em "Sincronizar com o grupo".</p>' : ''}
    </div>`;
  },
  actions: {
    async installApp(ctx) {
      if (!installPrompt) return;
      installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      installPrompt = null;
      ctx.ui.toast(choice.outcome === 'accepted' ? 'App instalado 🎣' : 'Instalação cancelada');
      ctx.nav.render();
    },
  },
};
