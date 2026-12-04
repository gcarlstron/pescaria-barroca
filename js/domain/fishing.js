// Registro de peixes, piracema e placar.
import {sum, uid} from '../core/format.js';
import {CATCH_LIMIT_KG, SPECIES_NATIVE} from './catalog.js';
import {sortedPeople} from './people.js';

export const isNative = species => SPECIES_NATIVE.includes(species);

/** Espécie nativa nunca pode ser guardada durante a piracema. `photo` é uma imagem já reduzida (data URL). */
export const newCatch = ({who, species, kg, keep, photo = ''}) => {
  const native = isNative(species);
  return {id: 'f' + uid(), who, sp: species, kg: kg ?? null, kept: !native && !!keep, native, ts: Date.now(), photo};
};

/** Peixes com foto, do mais novo para o mais antigo (álbum). */
export const catchesWithPhoto = data => catchesNewestFirst(data).filter(c => c.photo);

/** Placar por pescador: quantidade, maior peixe e quanto guardou (com alerta de cota). */
export function scoreboard(data) {
  return sortedPeople(data).map(person => {
    const catches = data.catches.filter(c => c.who === person.id);
    const kept = catches.filter(c => c.kept);
    const keptKg = sum(kept, c => c.kg);
    return {
      person, count: catches.length, keptKg, keptCount: kept.length,
      biggest: Math.max(0, ...catches.map(c => c.kg || 0)),
      overLimit: keptKg > CATCH_LIMIT_KG && kept.length > 1,
    };
  }).filter(s => s.count).sort((a, b) => b.count - a.count || b.biggest - a.biggest);
}

export const catchesNewestFirst = data => data.catches.slice().sort((a, b) => (b.ts || 0) - (a.ts || 0));
