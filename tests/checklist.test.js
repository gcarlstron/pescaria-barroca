import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyPatch} from '../js/core/format.js';
import {GROUP, PERSONAL, groupsOf, itemsIn, personalField, personalProgress, progress, scopeOf, toggledNotNeeded} from '../js/domain/checklist.js';
import {defaultData} from '../js/domain/defaults.js';
import {checklistText} from '../js/domain/share.js';

test('modelo tem 45 itens do grupo e 30 pessoais', () => {
  const data = defaultData();
  assert.equal(itemsIn(data, GROUP).length, 45);
  assert.equal(itemsIn(data, PERSONAL).length, 30);
});

test('itens antigos sem "scope" usam o escopo do modelo pelo id', () => {
  assert.equal(scopeOf({id: 'mala.0.0'}), PERSONAL);
  assert.equal(scopeOf({id: 'churras.0.0'}), GROUP);
  assert.equal(scopeOf({id: 'c123'}), GROUP);
  assert.equal(scopeOf({id: 'mala.0.0', scope: GROUP}), GROUP);
});

test('marcação pessoal é por pessoa e "não preciso" sai da conta', () => {
  const data = defaultData();
  const item = itemsIn(data, PERSONAL)[0];
  applyPatch(item, personalField('p1', true));
  applyPatch(item, personalField('p2', toggledNotNeeded(item, 'p2')));
  assert.deepEqual(personalProgress(data, 'p1'), {done: 1, total: 30});
  assert.deepEqual(personalProgress(data, 'p2'), {done: 0, total: 29});
  assert.deepEqual(personalProgress(data, 'p3'), {done: 0, total: 30});
  assert.equal(toggledNotNeeded(item, 'p2'), false);
});

test('progresso do grupo conta o campo d', () => {
  const data = defaultData();
  const items = itemsIn(data, GROUP);
  items[0].d = true;
  assert.deepEqual(progress(items, GROUP), {done: 1, total: 45});
});

test('grupos de uma seção mantêm a ordem do modelo', () => {
  const titles = groupsOf(defaultData(), 'pesca').map(g => g.title);
  assert.deepEqual(titles, ['Varas e conjuntos', 'Iscas (espécies permitidas)', 'Terminais e ferramentas', 'Conforto na margem', 'Documentos']);
});

test('texto de pendências: grupo mostra "Todos" e pessoal mostra o nome', () => {
  const data = defaultData();
  itemsIn(data, GROUP)[0].w = 'todos';
  assert.match(checklistText(data, GROUP, ''), /\(Todos\)/);
  assert.match(checklistText(data, PERSONAL, 'p2'), /Checklist de Participante 2/);
  assert.match(checklistText(data, PERSONAL, ''), /como está cada um/);
});
