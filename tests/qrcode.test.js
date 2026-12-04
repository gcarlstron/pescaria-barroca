// O QR Code é conferido em partes contra valores conhecidos do padrão ISO/IEC 18004.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dataCodewords, formatBits, qrMatrix, qrSvg, rsRemainder, versionBits} from '../js/core/qrcode.js';
import {pixPayload} from '../js/domain/pix.js';

test('Reed-Solomon: exemplo "HELLO WORLD" versão 1-M', () => {
  const data = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17];
  assert.deepEqual(rsRemainder(data, 10), [196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
});

test('bits de formato (nível M) e de versão batem com as tabelas do padrão', () => {
  assert.equal(formatBits(0).toString(2).padStart(15, '0'), '101010000010010');
  assert.equal(formatBits(5).toString(2).padStart(15, '0'), '100000011001110');
  assert.equal(versionBits(7).toString(2).padStart(18, '0'), '000111110010010100');
  assert.equal(versionBits(10).toString(2).padStart(18, '0'), '001010010011010011');
});

test('capacidade de dados por versão (nível M)', () => {
  assert.equal(dataCodewords(1), 16);
  assert.equal(dataCodewords(5), 86);
  assert.equal(dataCodewords(10), 216);
});

test('matriz de um Pix: tamanho, localizadores, sincronização e módulo escuro', () => {
  const code = pixPayload({key: '+5511987654321', name: 'Gustavo', city: 'Juquitiba', amount: 123.29, description: 'acerto pescaria'});
  const m = qrMatrix(code);
  const size = m.length, ver = (size - 17) / 4;
  assert.ok(Number.isInteger(ver) && ver >= 5 && ver <= 10, `versão ${ver}`);
  const finderAt = (x0, y0) => {
    for (let dy = 0; dy < 7; dy++) for (let dx = 0; dx < 7; dx++) {
      const ring = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
      assert.equal(m[y0 + dy][x0 + dx], ring !== 2, `localizador em ${x0},${y0}`);
    }
  };
  finderAt(0, 0); finderAt(size - 7, 0); finderAt(0, size - 7);
  for (let i = 8; i < size - 8; i++) { assert.equal(m[6][i], i % 2 === 0); assert.equal(m[i][6], i % 2 === 0); }
  assert.equal(m[size - 8][8], true);
  assert.match(qrSvg(code), /^<svg[^>]+viewBox="0 0 \d+ \d+"/);
});

test('texto grande demais é recusado', () => {
  assert.throws(() => qrMatrix('x'.repeat(300), {maxVersion: 5}), /grande demais/);
});
