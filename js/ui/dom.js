// Interações com o navegador: avisos, confirmação, copiar, baixar e escolher arquivo.

export const $ = selector => document.querySelector(selector);

let toastTimer = 0;
export function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

/** Janela de confirmação própria (alert/confirm do navegador são feios no celular). */
export function confirmDialog(message, okLabel = 'Confirmar') {
  return new Promise(resolve => {
    const modal = $('#modal');
    const ok = modal.querySelector('[data-ok]');
    $('#modalText').textContent = message;
    ok.textContent = okLabel;
    modal.hidden = false;
    ok.focus();
    modal.onclick = e => {
      const accepted = e.target.closest('[data-ok]');
      const cancelled = e.target.closest('[data-cancel]') || e.target === modal;
      if (accepted || cancelled) { modal.hidden = true; modal.onclick = null; resolve(!!accepted); }
    };
  });
}

function copyWithTextarea(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  return ok;
}

/** Copia texto. Precisa ser chamado direto no clique (sem await antes). */
export function copyText(text) {
  const done = ok => toast(ok ? 'Copiado! Cole no WhatsApp' : 'Não consegui copiar');
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(() => done(true), () => done(copyWithTextarea(text)));
  } else done(copyWithTextarea(text));
}

export function downloadJson(filename, value) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], {type: 'application/json'}));
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Abre o seletor de arquivo e devolve o texto escolhido (ou null se cancelar). */
export function pickTextFile(accept = 'application/json,.json') {
  return new Promise(resolve => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.onchange = async () => resolve(input.files[0] ? await input.files[0].text() : null);
    input.click();
  });
}

const isTextField = el => el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && el.type !== 'checkbox');

/** Alguém está editando um campo salvo (data-f)? Redesenhar agora perderia o que foi digitado. */
export const isTyping = root => {
  const a = document.activeElement;
  return !!a && root.contains(a) && isTextField(a) && 'f' in a.dataset;
};

/** Guarda foco, texto e cursor do campo ativo (com id) para devolver depois de redesenhar. */
export function captureFocus(root) {
  const a = document.activeElement;
  if (!a || !a.id || !root.contains(a) || !isTextField(a)) return null;
  return {id: a.id, value: a.value, start: a.selectionStart, end: a.selectionEnd};
}

export function restoreFocus(saved) {
  const el = saved && document.getElementById(saved.id);
  if (!el) return;
  el.value = saved.value;
  el.focus();
  try { el.setSelectionRange(saved.start, saved.end); } catch { /* campos como date não têm cursor */ }
}
