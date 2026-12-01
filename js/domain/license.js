// Licença de pesca: situação de cada pessoa.
import {sortedPeople} from './people.js';

export function licenseCounts(data) {
  const count = k => data.people.filter(p => (p.lic || '') === k).length;
  return {missing: count('falta'), ok: count('ok'), handOnly: count('mao'), unknown: count('')};
}

export const missingLicenses = data => sortedPeople(data).filter(p => p.lic === 'falta').map(p => p.name);
