// Dados de referência fixos do app (não são editados pelo usuário).

export const CATEGORIES = ['Hospedagem', 'Churrasco', 'Bebidas', 'Pescaria', 'Outros'];

export const SECTIONS = [
  {id: 'antes', title: 'Antes de sair', icon: '🧭'},
  {id: 'pesca', title: 'Pescaria de barranco', icon: '🎣'},
  {id: 'churras', title: 'Churrasco & cozinha', icon: '🔥'},
  {id: 'bebidas', title: 'Bebidas & conservação', icon: '🧊'},
  {id: 'mala', title: 'Mala, chuva & segurança', icon: '🎒'},
];

export const SPECIES_ALLOWED = ['Tilápia', 'Tucunaré', 'Carpa', 'Bagre-africano', 'Outra (não nativa)'];
export const SPECIES_NATIVE = ['Traíra', 'Lambari selvagem', 'Jundiá', 'Robalo', 'Outra nativa'];

/** Cota da piracema para espécies não nativas: 10 kg + 1 exemplar por pescador. */
export const CATCH_LIMIT_KG = 10;

export const LICENSE_STATUS = [
  ['', 'Ainda não sei'],
  ['mao', 'Só vara de mão (dispensado)'],
  ['falta', 'Molinete/carretilha: falta tirar'],
  ['ok', 'Licença tirada'],
];

export const LICENSE_URL = 'https://www.gov.br/mpa/pt-br/assuntos/cadastro-registro-e-monitoramento/pescadora-e-pescador-amador-ou-esportivo/solicitar-registro-de-pescador-amador-1';
