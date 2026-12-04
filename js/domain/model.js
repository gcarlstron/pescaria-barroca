// Formato dos dados da viagem. É o mesmo no aparelho (localStorage), nos arquivos de backup e no Firestore.

/** Coleções de registros. A configuração da viagem fica à parte, num documento único. */
export const COLLECTIONS = ['people', 'items', 'checklist', 'catches', 'schedule', 'payments', 'cars'];

/**
 * Coleções criadas depois que o grupo já existia. Se as regras do banco ainda não liberam alguma delas,
 * só ela fica indisponível; o resto do app continua funcionando.
 */
export const OPTIONAL_COLLECTIONS = ['payments', 'cars'];

export const CONFIG_BLANK = {
  title: '', city: '', place: '', lodging: '', dateStart: '', dateEnd: '', arrival: '', checkin: '', checkout: '',
  included: '', phone: '', structure: '', mapsQuery: '', weather: '', weatherNote: '', tips: '', notes: '',
  coords: '', // opcional: "-23.93, -47.07" para a previsão do tempo; vazio usa a cidade
};

/**
 * @typedef {Object} TripData
 * @property {Object} config
 * @property {Object[]} people     {id, name, alcohol, extra, pix, lic, order}
 * @property {Object[]} items      {id, cat, name, unit, qty, est, real, resp, bought, alcohol, order}
 * @property {Object[]} checklist  {id, sec, grp, text, scope, d, w, dp, order}
 * @property {Object[]} catches    {id, who, sp, kg, kept, native, ts}
 * @property {Object[]} schedule   {id, day, time, text, order}
 * @property {Object[]} payments   {id, from, to, value, note, ts}  Pix já feitos entre as pessoas
 * @property {Object[]} cars       {id, driver, seats, departure, passengers, fuel, tolls, order}  caronas
 */

/** Garante o formato completo, descartando registros sem id. */
export function normalize(d) {
  const out = {config: Object.assign({}, CONFIG_BLANK, d && d.config)};
  COLLECTIONS.forEach(c => { out[c] = Array.isArray(d && d[c]) ? d[c].filter(x => x && x.id) : []; });
  return out;
}

export const emptyData = () => normalize(null);

export const isEmpty = (data, configExists = true) =>
  !configExists && !data.people.length && !data.items.length && !data.checklist.length;
