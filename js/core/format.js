// Funções utilitárias puras: números, dinheiro, texto e listas. Sem DOM e sem estado.

export const clone = o => JSON.parse(JSON.stringify(o));

export const sum = (list, f) => list.reduce((t, x) => t + (f(x) || 0), 0);

export const round2 = v => Math.round(v * 100) / 100;

/** Ordena pelo campo `order` e, em empate, pelo id (ordem estável em qualquer aparelho). */
export const byOrder = (a, b) => ((a.order ?? 0) - (b.order ?? 0)) || String(a.id).localeCompare(String(b.id));

export const nextOrder = list => list.reduce((m, x) => Math.max(m, x.order ?? 0), -1) + 1;

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const BRL = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'});
export const brl = v => BRL.format(round2(v || 0));

/** Lê número digitado em pt-BR ("1,5" ou "1.5"); vazio ou inválido vira null. */
export const parseNumber = s => {
  if (s === '' || s == null) return null;
  const n = parseFloat(String(s).trim().replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

/** Mostra número com vírgula decimal; null vira texto vazio. */
export const formatNumber = v => v == null ? '' : String(v).replace('.', ',');

/**
 * Divide um texto em linhas "Rótulo: resto". O rótulo só é reconhecido quando o ":" aparece
 * cedo na linha (até 40 caracteres), para não quebrar frases comuns.
 * @returns {{label: string, rest: string}[]}
 */
export function labeledLines(text) {
  return String(text || '').split('\n').map(l => l.trim()).filter(Boolean).map(line => {
    const i = line.indexOf(':');
    return i > 0 && i < 40 ? {label: line.slice(0, i), rest: line.slice(i + 1)} : {label: '', rest: line};
  });
}

/**
 * Aplica campos num objeto, aceitando caminhos com ponto ("dp.p2": true), do mesmo jeito que o Firestore.
 * Muta e devolve o próprio objeto.
 */
export function applyPatch(target, fields) {
  for (const [path, value] of Object.entries(fields)) {
    const keys = path.split('.');
    let obj = target;
    keys.slice(0, -1).forEach(k => { if (typeof obj[k] !== 'object' || obj[k] === null) obj[k] = {}; obj = obj[k]; });
    obj[keys[keys.length - 1]] = value;
  }
  return target;
}
