import {test} from 'node:test';
import assert from 'node:assert/strict';
import {countdownText, dateRange, dayLabel, hourText, numDays, phoneDigits} from '../js/domain/trip.js';

const config = {dateStart: '2026-12-12', dateEnd: '2026-12-13', arrival: '08:00'};

test('datas da viagem', () => {
  assert.equal(dateRange(config), '12 e 13 de dezembro');
  assert.equal(dateRange({dateStart: '2026-12-12', dateEnd: '2026-12-14'}), '12 a 14 de dezembro');
  assert.equal(dateRange({dateStart: '2026-12-30', dateEnd: '2027-01-02'}), '30/12 a 02/01');
  assert.equal(numDays(config), 2);
  assert.equal(dayLabel(config, 1), 'Sábado 12/12');
  assert.equal(dayLabel(config, 2, true), 'dom 13/12');
});

test('horário e telefone', () => {
  assert.equal(hourText('08:00'), '8h');
  assert.equal(hourText('06:30'), '6h30');
  assert.equal(phoneDigits('(11) 94803-4655'), '5511948034655');
  assert.equal(phoneDigits('123'), '');
});

test('contagem regressiva', () => {
  assert.equal(countdownText(config, new Date(2026, 11, 1, 12, 0)), '⏳ faltam 10 dias e 20h');
  assert.equal(countdownText(config, new Date(2026, 11, 12, 7, 30)), '⏳ faltam 0h30');
  assert.equal(countdownText(config, new Date(2026, 11, 12, 15, 0)), '🎣 É hoje! Boa pescaria');
  assert.equal(countdownText(config, new Date(2026, 11, 14, 9, 0)), '🐟 Até a próxima!');
});
