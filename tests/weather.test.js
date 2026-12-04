import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bestTimes, cityQuery, dayAdvice, daySummary, describeCode, forecastWindow, parseCoordinates, parseForecast} from '../js/domain/weather.js';

const config = {dateStart: '2026-12-12', dateEnd: '2026-12-13'};

test('janela de previsão: só dias até 16 dias à frente', () => {
  assert.deepEqual(forecastWindow(config, new Date(2026, 11, 4, 10)), {state: 'ok', start: '2026-12-12', end: '2026-12-13'});
  const early = forecastWindow(config, new Date(2026, 10, 20));
  assert.equal(early.state, 'too-early');
  assert.equal(early.availableFrom.getDate(), 27); // 12/12 − 15 dias
  assert.deepEqual(forecastWindow(config, new Date(2026, 10, 27, 9)), {state: 'ok', start: '2026-12-12', end: '2026-12-12'});
  assert.deepEqual(forecastWindow(config, new Date(2026, 11, 13, 8)), {state: 'ok', start: '2026-12-13', end: '2026-12-13'});
  assert.equal(forecastWindow(config, new Date(2026, 11, 20)).state, 'past');
  assert.equal(forecastWindow({dateStart: ''}).state, 'no-dates');
});

test('lê a resposta diária do Open-Meteo', () => {
  const days = parseForecast({daily: {
    time: ['2026-12-12', '2026-12-13'], weather_code: [95, 61], temperature_2m_max: [26.4, 21], temperature_2m_min: [17.8, 14.2],
    precipitation_probability_max: [80, 65], precipitation_sum: [12.3, 4], wind_speed_10m_max: [18, 32],
  }});
  assert.equal(days.length, 2);
  assert.deepEqual(days[0], {date: '2026-12-12', code: 95, tmax: 26.4, tmin: 17.8, rainProb: 80, rainMm: 12.3, windMax: 18, sunrise: null, sunset: null});
  assert.equal(daySummary(days[0]), '⛈️ Trovoadas · 18° a 26° · chuva 80% (12 mm)');
  assert.match(dayAdvice(days[0]).join(' '), /recolham as varas/);
  assert.equal(dayAdvice(days[1]).length, 3); // chuva, noite fria e vento
  assert.throws(() => parseForecast({}));
});

test('códigos de tempo e textos auxiliares', () => {
  assert.equal(describeCode(0).label, 'Céu limpo');
  assert.equal(describeCode(97).thunder, true);
  assert.equal(describeCode(3).rain, false);
  assert.equal(cityQuery('Juquitiba/SP'), 'Juquitiba');
  assert.deepEqual(parseCoordinates('-23.93, -47.07'), {lat: -23.93, lon: -47.07});
  assert.equal(parseCoordinates('abc'), null);
});

test('melhores horários a partir do nascer e do pôr do sol', () => {
  const t = bestTimes({sunrise: '2026-12-12T05:16', sunset: '2026-12-12T19:41'});
  assert.deepEqual(t, {sunrise: '5h16', sunset: '19h41', morning: '4h46 às 7h16', evening: '18h11 às 20h41'});
  assert.equal(bestTimes({sunrise: null, sunset: null}), null);
});
