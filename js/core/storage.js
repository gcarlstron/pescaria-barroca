// Acesso seguro ao localStorage: nunca lança (janela anônima, armazenamento bloqueado ou cheio).

export const STORAGE_KEYS = {
  data: 'pesca-barroca-v2',     // dados da viagem quando não há grupo
  ui: 'pesca-barroca-ui',       // preferências de tela deste aparelho
  group: 'pesca-barroca-grupo', // código do grupo em que este aparelho entrou
  weather: 'pesca-barroca-clima',  // última previsão do tempo buscada
  places: 'pesca-barroca-locais',  // coordenadas das cidades já buscadas
};

export const storage = {
  readJson(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  },
  /** @returns {boolean} se conseguiu gravar */
  writeJson(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  },
  read(key) {
    try { return localStorage.getItem(key) || ''; } catch { return ''; }
  },
  write(key, value) {
    try { localStorage.setItem(key, value); return true; } catch { return false; }
  },
  remove(key) {
    try { localStorage.removeItem(key); } catch { /* sem armazenamento: nada a remover */ }
  },
};
