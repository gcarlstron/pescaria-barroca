// Garante que todo arquivo do site está na lista do modo offline (sw.js).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const walk = dir => readdirSync(dir).flatMap(name => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? walk(path) : [path];
});

test('sw.js lista todos os arquivos js e css', () => {
  const sw = readFileSync(join(root, 'sw.js'), 'utf8');
  const files = [...walk(join(root, 'js')), ...walk(join(root, 'css'))]
    .map(p => './' + relative(root, p).split('\\').join('/'));
  const missing = files.filter(f => !sw.includes(`'${f}'`));
  assert.deepEqual(missing, []);
});
