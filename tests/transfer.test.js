import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clone} from '../js/core/format.js';
import {defaultData} from '../js/domain/defaults.js';
import {configFile, importedData, mergeConfig, parseFile} from '../js/domain/transfer.js';

test('arquivo de configurações não leva marcações, anotações nem peixes', () => {
  const data = defaultData();
  data.checklist[0].d = true;
  data.checklist[0].dp = {p1: true};
  data.items[0].bought = true;
  data.items[0].real = 400;
  data.people[0].extra = 50;
  data.config.notes = 'segredo';
  const file = configFile(data);
  assert.ok(file.checklist.every(c => !('d' in c) && !('dp' in c) && c.scope));
  assert.ok(file.items.every(i => !('bought' in i) && !('real' in i)));
  assert.ok(file.people.every(p => !('extra' in p)));
  assert.ok(!('notes' in file.config));
  assert.ok(!('catches' in file));
});

test('importar configurações mantém o que já foi marcado', () => {
  const current = defaultData();
  current.checklist[0].d = true;
  current.checklist[1].dp = {p2: 'na'};
  current.items[0].bought = true;
  current.config.notes = 'minha nota';
  const incoming = configFile(defaultData());
  incoming.config.title = 'Outro nome';
  incoming.items.push({id: 'novo', cat: 'Outros', name: 'Pão', unit: 'Un', qty: 1, est: 5, order: 99});
  const merged = mergeConfig(current, clone(incoming));
  assert.equal(merged.config.title, 'Outro nome');
  assert.equal(merged.config.notes, 'minha nota');
  assert.equal(merged.checklist[0].d, true);
  assert.deepEqual(merged.checklist[1].dp, {p2: 'na'});
  assert.equal(merged.items[0].bought, true);
  assert.equal(merged.items.find(i => i.id === 'novo').bought, false);
});

test('backup completo substitui tudo e arquivo estranho é recusado', () => {
  const data = defaultData();
  data.config.title = 'Do backup';
  const parsed = parseFile(JSON.stringify({kind: 'backup', ...data}));
  assert.equal(parsed.isConfig, false);
  assert.equal(importedData(defaultData(), parsed).config.title, 'Do backup');
  assert.throws(() => parseFile('{"a":1}'));
  assert.throws(() => parseFile('não é json'));
});
