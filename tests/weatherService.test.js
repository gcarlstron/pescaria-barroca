import {test} from 'node:test';
import assert from 'node:assert/strict';
import {WeatherService} from '../js/data/WeatherService.js';

const memoryStorage = () => {
  const m = new Map();
  return {readJson: k => (m.has(k) ? JSON.parse(m.get(k)) : null), writeJson: (k, v) => { m.set(k, JSON.stringify(v)); return true; }};
};
const config = {city: 'Juquitiba/SP', coords: '', dateStart: '2026-12-12', dateEnd: '2026-12-13'};
const now = () => new Date(2026, 11, 4, 10, 0);
const DAILY = {daily: {time: ['2026-12-12', '2026-12-13'], weather_code: [95, 3], temperature_2m_max: [26, 21], temperature_2m_min: [18, 17],
  precipitation_probability_max: [80, 20], precipitation_sum: [12, 0], wind_speed_10m_max: [15, 10]}};

function fakeFetch(calls, {fail = false} = {}) {
  return async url => {
    calls.push(url);
    if (fail) throw new Error('sem internet');
    const body = url.includes('geocoding') ? {results: [{name: 'Juquitiba', admin1: 'São Paulo', latitude: -23.93, longitude: -47.07}]} : DAILY;
    return {ok: true, json: async () => body};
  };
}

test('busca as coordenadas pela cidade e a previsão só dos dias da viagem', async () => {
  const calls = [];
  const service = new WeatherService({fetchFn: fakeFetch(calls), storage: memoryStorage(), now});
  await service.refresh(config);
  assert.equal(service.state.status, 'ok');
  assert.equal(service.state.place, 'Juquitiba, São Paulo');
  assert.equal(service.state.days.length, 2);
  assert.match(calls[0], /geocoding-api.*name=Juquitiba.*countryCode=BR/);
  assert.match(calls[1], /latitude=-23.93.*start_date=2026-12-12.*end_date=2026-12-13/);
});

test('não busca de novo sem mudança e usa as coordenadas digitadas', async () => {
  const calls = [];
  const storage = memoryStorage();
  const service = new WeatherService({fetchFn: fakeFetch(calls), storage, now});
  await service.refreshIfNeeded(config);
  await service.refreshIfNeeded({...config});
  assert.equal(calls.length, 2); // geocoding + previsão, uma vez só
  await service.refreshIfNeeded({...config, coords: '-23.90, -47.00'});
  assert.equal(calls.length, 3);
  assert.match(calls[2], /latitude=-23.9&longitude=-47/);
});

test('sem internet mostra a última previsão guardada', async () => {
  const storage = memoryStorage();
  await new WeatherService({fetchFn: fakeFetch([]), storage, now}).refresh(config);
  const later = () => new Date(2026, 11, 4, 14, 0); // guardada já está "velha" (mais de 1 h)
  const offline = new WeatherService({fetchFn: fakeFetch([], {fail: true}), storage, now: later});
  await offline.refresh(config);
  assert.equal(offline.state.status, 'ok');
  assert.equal(offline.state.stale, true);
  assert.equal(offline.state.days[0].code, 95);
});

test('viagem a mais de 16 dias não consulta a internet', async () => {
  const calls = [];
  const service = new WeatherService({fetchFn: fakeFetch(calls), storage: memoryStorage(), now: () => new Date(2026, 10, 1)});
  await service.refresh(config);
  assert.equal(service.state.status, 'too-early');
  assert.equal(calls.length, 0);
});
