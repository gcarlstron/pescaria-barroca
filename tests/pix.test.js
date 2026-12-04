import {test} from 'node:test';
import assert from 'node:assert/strict';
import {crc16, normalizePixKey, pixPayload} from '../js/domain/pix.js';

test('CRC16-CCITT do padrão (vetor de teste "123456789" = 29B1)', () => {
  assert.equal(crc16('123456789'), '29B1');
});

test('chaves Pix no formato certo', () => {
  assert.equal(normalizePixKey('(11) 98765-4321'), '+5511987654321');
  assert.equal(normalizePixKey('+55 11 98765-4321'), '+5511987654321');
  assert.equal(normalizePixKey('123.456.789-09'), '12345678909');
  assert.equal(normalizePixKey('12.345.678/0001-95'), '12345678000195');
  assert.equal(normalizePixKey('Fulano@Email.com'), 'fulano@email.com');
  assert.equal(normalizePixKey('123E4567-E89B-12D3-A456-426614174000'), '123e4567-e89b-12d3-a456-426614174000');
});

test('Pix copia e cola: campos, valor e CRC válidos', () => {
  const code = pixPayload({key: 'fulano@email.com', name: 'João da Silva', city: 'Juquitiba', amount: 123.29});
  assert.ok(code.startsWith('000201'));
  assert.ok(code.includes('0014br.gov.bcb.pix0116fulano@email.com'));
  assert.ok(code.includes('5406123.29'));
  assert.ok(code.includes('5913JOAO DA SILVA'));
  assert.ok(code.includes('6009JUQUITIBA'));
  assert.ok(code.includes('62070503***'));
  const body = code.slice(0, -4);
  assert.ok(body.endsWith('6304'));
  assert.equal(code.slice(-4), crc16(body));
  assert.throws(() => pixPayload({key: '', name: 'X', city: 'Y', amount: 1}), /chave/);
});
