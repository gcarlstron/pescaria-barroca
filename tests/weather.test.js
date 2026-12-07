import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bestTimes, bestWindows, hourlyScores, showsHourly, cityQuery, dayAdvice, daySummary, describeCode, forecastWindow, parseCoordinates, parseForecast} from '../js/domain/weather.js';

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
  assert.deepEqual(days[0], {hours: [], date: '2026-12-12', code: 95, tmax: 26.4, tmin: 17.8, rainProb: 80, rainMm: 12.3, windMax: 18, sunrise: null, sunset: null});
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

/** Dia de teste: amanhecer 5h14, pôr do sol 18h49; garoa à tarde e trovoada às 15h. */
function sampleDay() {
  const hours = Array.from({length: 24}, (_, hour) => ({
    hour, temp: 20, rainProb: hour >= 13 && hour <= 16 ? 80 : 10, rain: 0, code: hour === 15 ? 95 : 2,
    wind: 8, cloud: 30, pressure: 1015 - (hour >= 16 ? 2 : 0),
  }));
  return {date: '2026-12-12', sunrise: '2026-12-12T05:14', sunset: '2026-12-12T18:49', hours};
}

test('nota por hora: amanhecer é ótimo, trovoada zera, sol a pino é fraco', () => {
  const byHour = Object.fromEntries(hourlyScores(sampleDay()).map(h => [h.hour, h]));
  assert.equal(byHour[5].label, 'Ótimo');
  assert.ok(byHour[5].reasons.includes('amanhecer'));
  assert.equal(byHour[15].score, 0);
  assert.equal(byHour[15].label, 'Evitar');
  assert.ok(byHour[12].score < byHour[6].score);
  assert.ok(byHour[18].reasons.includes('pressão caindo'));
  assert.equal(byHour[3], undefined); // madrugada fica de fora
});

test('melhores janelas: horas seguidas boas, até 3, em ordem', () => {
  const w = bestWindows(sampleDay());
  assert.ok(w.length >= 2 && w.length <= 3);
  assert.deepEqual(w.map(x => x.from).slice().sort((a, b) => a - b), w.map(x => x.from));
  assert.ok(w.some(x => x.from <= 5 && x.to >= 7), 'janela do amanhecer');
  assert.ok(w.some(x => x.from >= 17 && x.from <= 18), 'janela do entardecer');
  assert.ok(w.every(x => x.to <= 15 || x.from >= 16), 'nenhuma janela pega a trovoada');
});

test('previsão por hora só a partir de 7 dias antes', () => {
  const day = sampleDay();
  assert.equal(showsHourly(day, new Date(2026, 11, 7)), true);
  assert.equal(showsHourly(day, new Date(2026, 11, 1)), false);
  assert.equal(showsHourly({...day, hours: []}, new Date(2026, 11, 11)), false);
});
