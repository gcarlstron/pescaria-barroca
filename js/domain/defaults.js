// Modelo inicial da pescaria: usado num aparelho novo, no "Voltar ao modelo inicial" e ao começar um grupo vazio.
// A ordem dos itens do checklist importa: o id de cada item ("secao.grupo.posicao") vem dela
// e define se o item é pessoal (texto começando com "*") nos grupos já criados.
import {clone} from '../core/format.js';
import {SECTIONS} from './catalog.js';

export const CONFIG_DEFAULT = {
  title: 'Pescaria Camping Barroca', city: 'Juquitiba/SP', place: 'Represa da Cachoeira da Fumaça, Juquitiba/SP', lodging: '2 chalés',
  dateStart: '2026-12-12', dateEnd: '2026-12-13', arrival: '08:00', checkin: '12h às 17h', checkout: 'até 12h',
  included: 'Café da manhã, roupa de cama e varanda privativa.',
  phone: '(11) 94803-4655', structure: 'Cozinha compartilhada, churrasqueiras, energia 220V e estacionamento.',
  mapsQuery: 'Camping Barroca Juquitiba SP',
  weather: 'Sáb: 18°C a 26°C (trovoadas à tarde)\nDom: 17°C a 21°C (tempo chuvoso)',
  weatherNote: 'Priorize pesca pela manhã e à noite.',
  tips: [
    'Raios e trovoadas: ao primeiro sinal de trovoada, recolham todas as varas da água (vara de carbono atrai descarga elétrica).',
    'Convivência no barranco: distância segura entre os arremessos, longe da área de banho/caiaques. Nunca deixem anzol ou linha na grama.',
    'Divisão de compras: definam antes quem leva coolers, carvão/gelo e caixa de som (respeitando o horário de silêncio).',
    'Sinal de celular: baixem a rota offline no GPS antes de sair de SP.',
    'Licença de pesca: quem vai usar vara com molinete ou carretilha precisa tirar no gov.br antes da viagem. Só vara de mão é dispensado. Levem também documento com foto.',
  ].join('\n'),
  notes: '',
};

export const PEOPLE_DEFAULT = Array.from({length: 8}, (_, i) => ({
  id: 'p' + (i + 1), name: i === 0 ? 'Organizador' : 'Participante ' + (i + 1), alcohol: true, extra: null, pix: '', lic: '', order: i
}));
export const ITEMS_DEFAULT = [
  ['Hospedagem', 'Chalés Família (2 unidades, diária até 4 pessoas)', 'Chalé', 2, 380, 'p1'],
  ['Churrasco', 'Carne bovina (contrafilé / picanha / fraldinha)', 'kg', 2.5, 58],
  ['Churrasco', 'Linguiça toscana / calabresa', 'kg', 1.5, 24],
  ['Churrasco', 'Coração / tulipa de frango', 'kg', 1, 26],
  ['Churrasco', 'Pão de alho (bandeja 400g)', 'Pct', 3, 14],
  ['Churrasco', 'Queijo coalho (espeto)', 'Pct', 2, 18],
  ['Churrasco', 'Carvão vegetal (saco 5kg)', 'Saco', 2, 25],
  ['Churrasco', 'Acendedor / álcool em gel', 'Un', 1, 12],
  ['Churrasco', 'Farofa pronta, sal grosso e temperos', 'Kit', 1, 22],
  ['Churrasco', 'Vinagrete (tomate, cebola, limão, cheiro-verde)', 'Kit', 1, 20],
  ['Churrasco', 'Descartáveis (pratos, copos, guardanapos, saco de lixo)', 'Kit', 1, 35],
  ['Bebidas', 'Cerveja (lata 350ml, fardo 12 un)', 'Fardo', 5, 42, '', true],
  ['Bebidas', 'Refrigerante (garrafa 2L)', 'Un', 4, 10],
  ['Bebidas', 'Água mineral (fardo 12x 500ml ou galão)', 'Fardo', 2, 16],
  ['Bebidas', 'Gelo em cubo (saco 5kg)', 'Saco', 3, 15],
  ['Pescaria', 'Massa pronta para tilápia/carpa', 'Pct', 3, 15],
  ['Pescaria', 'Milho verde / minhoca / ração', 'Kit', 1, 30],
  ['Pescaria', 'Lambari vivo/morto (com nota fiscal)', 'Dúzia', 2, 20],
].map(([cat, name, unit, qty, est, resp = '', alcohol = false], i) => ({
  id: 'i' + (i + 1), cat, name, unit, qty, est, real: null, resp, bought: false, alcohol, order: i
}));

export const CHECK_DEFAULT = {
  antes: {'Planejamento': [
    'Confirmar com o camping a chegada às 8h (antes do check-in) e onde deixar as coisas até liberar os chalés',
    'Combinar horário e ponto de saída de SP para chegar às 8h',
    'Baixar a rota offline no GPS (sinal oscila perto da represa)',
    'Licença de pesca tirada por quem vai usar molinete/carretilha (ver Info)',
    'Confirmar se os chalés fornecem toalhas',
    'Definir quem leva coolers, carvão/gelo e caixa de som',
  ]},
  pesca: {
    'Varas e conjuntos': ['*Varas telescópicas / de mão', '*Conjuntos com molinete ou carretilha (ação média/leve)'],
    'Iscas (espécies permitidas)': ['*Massas (doce/salgada)', '*Milho verde', '*Minhoca', '*Iscas artificiais pequenas de superfície/meia-água (tucunaré)', '*Lambari vivo/morto, só com nota fiscal da loja'],
    'Terminais e ferramentas': ['*Anzóis (de preferência sem farpa)', '*Chumbadas', '*Boias', '*Linhas extras', 'Alicate de bico longo', 'Alicate de contenção', 'Passaguá'],
    'Conforto na margem': ['*Cadeira dobrável', '*Suporte de vara de chão', 'Guarda-sol', 'Balde / caixa térmica para os peixes'],
    'Documentos': ['*Licença de pesca no celular ou impressa (quem usa molinete/carretilha)', '*Documento oficial com foto'],
  },
  churras: {
    'Fogo e grelha': ['Carvão (2 a 3 sacos grandes)', 'Acendedor / álcool em gel', 'Isqueiro', 'Grelha extra', 'Espetos'],
    'Carnes e acompanhamentos': ['Carnes 3,5 a 4,5 kg (picanha/contrafilé, linguiça, frango)', 'Pão de alho', 'Queijo coalho', 'Farofa', 'Vinagrete', 'Limão'],
    'Tempero e preparo': ['Sal grosso', 'Temperos', 'Tábua', 'Faca afiada', 'Pegador', 'Papel-alumínio (peixe na grelha)'],
    'Descartáveis e limpeza': ['Pratos, copos e talheres', 'Guardanapos', 'Papel-toalha', 'Sacos de lixo reforçados (100L)', 'Detergente e esponja'],
  },
  bebidas: {
    'Bebidas': ['Cerveja / destilados', 'Água mineral (bastante)', 'Refrigerantes', 'Sucos'],
    'Gelo e térmicas': ['Coolers / caixas térmicas grandes', 'Gelo em cubo / escama'],
    'Acessórios': ['Abridor de garrafas', 'Saca-rolhas', 'Copos térmicos', 'Caixa de som (respeitar horário de silêncio)'],
  },
  mala: {
    'Roupas': ['*Camisetas UV', '*Bermudas (sábado de manhã)', '*Moletom / agasalho', '*Calça comprida (noite e domingo)'],
    'Chuva e terreno molhado': ['*Capa de chuva', '*Calçado antiderrapante ou bota', '*Chinelos', '*Saco zip-lock / estanque para o celular'],
    'Banho': ['*Toalha de banho', '*Roupa de banho'],
    'Saúde e eletrônicos': ['*Repelente', '*Protetor solar', 'Remédios básicos do grupo (dor, alergia, estômago)', '*Lanterna / headlamp', 'Régua de tomadas (220V)', '*Remédios de uso pessoal', '*Carregador do celular'],
  },
};

export const SCHEDULE_DEFAULT = [
  [1, '~6h30', 'Saída de São Paulo (ajustar pelo tempo de rota no GPS)'],
  [1, '8h', 'Chegada ao camping: estacionar, montar a base e já curtir o lugar'],
  [1, '8h–11h', 'Primeira pescaria de barranco (manhã é o melhor horário)'],
  [1, '12h–17h', 'Check-in nos chalés e almoço / churrasco'],
  [1, 'Tarde', 'Atenção às trovoadas: ao primeiro sinal, recolher as varas'],
  [1, 'Noite', 'Pesca noturna e churrasco'],
  [2, 'Manhã', 'Café da manhã (incluso) e última pescaria'],
  [2, 'até 12h', 'Check-out e acerto de contas'],
].map(([day, time, text], i) => ({id: 's' + (i + 1), day, time, text, order: i}));

/** Escopo padrão de cada item do modelo ("grupo" ou "pessoal"), pelo id. */
export const DEFAULT_SCOPE = {};
SECTIONS.forEach(s => Object.values(CHECK_DEFAULT[s.id]).forEach((list, gi) =>
  list.forEach((text, ii) => { DEFAULT_SCOPE[`${s.id}.${gi}.${ii}`] = text.startsWith('*') ? 'pessoal' : 'grupo'; })));

/** @returns {import('./model.js').TripData} */
export function defaultData() {
  const checklist = [];
  let n = 0;
  SECTIONS.forEach(s => Object.entries(CHECK_DEFAULT[s.id]).forEach(([grp, list], gi) =>
    list.forEach((text, ii) => {
      const id = `${s.id}.${gi}.${ii}`;
      checklist.push({id, sec: s.id, grp, text: text.replace(/^\*/, ''), scope: DEFAULT_SCOPE[id], d: false, w: '', dp: {}, order: n++});
    })));
  return {config: clone(CONFIG_DEFAULT), people: clone(PEOPLE_DEFAULT), items: clone(ITEMS_DEFAULT),
          checklist, catches: [], schedule: clone(SCHEDULE_DEFAULT)};
}
