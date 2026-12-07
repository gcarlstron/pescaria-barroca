// Previsão do tempo automática (Open-Meteo: gratuito, sem chave).
// Descobre as coordenadas pela cidade da viagem, busca a previsão dos dias da viagem
// e guarda a última no aparelho para mostrar mesmo sem sinal.
import {STORAGE_KEYS, storage as defaultStorage} from '../core/storage.js';
import {cityQuery, forecastWindow, parseCoordinates, parseForecast} from '../domain/weather.js';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const DAILY = 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,sunrise,sunset';
const HOURLY = 'temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,cloud_cover,pressure_msl';
const TIMEZONE = 'America/Sao_Paulo';
/** Previsão guardada há menos que isso é reaproveitada sem consultar de novo. */
const FRESH_MS = 60 * 60 * 1000;

/**
 * @typedef {Object} WeatherState
 * @property {'idle'|'loading'|'ok'|'too-early'|'past'|'no-dates'|'no-place'|'error'} status
 * @property {Array} [days]        dias previstos (domain/weather.parseForecast)
 * @property {string} [place]      local usado na previsão
 * @property {number} [fetchedAt]  quando a previsão foi buscada
 * @property {boolean} [stale]     mostrando a última previsão guardada, sem conseguir atualizar
 * @property {Date} [availableFrom]
 */

export class WeatherService {
  /** @type {WeatherState} */
  state = {status: 'idle'};
  #fetch; #storage; #now; #listeners = new Set(); #lastKey = ''; #running = null;

  constructor({fetchFn = (...a) => fetch(...a), storage = defaultStorage, now = () => new Date()} = {}) {
    this.#fetch = fetchFn;
    this.#storage = storage;
    this.#now = now;
  }

  subscribe(listener) {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  /** Chamado a cada mudança nos dados: só busca de novo se mudou a cidade, as coordenadas ou as datas. */
  refreshIfNeeded(config) {
    if (this.#key(config) === this.#lastKey) return this.#running;
    return this.refresh(config);
  }

  /** Busca a previsão agora (botão "Atualizar"). */
  async refresh(config, {force = false} = {}) {
    const key = this.#key(config);
    this.#lastKey = key;
    const win = forecastWindow(config, this.#now());
    if (win.state !== 'ok') return this.#set({status: win.state, availableFrom: win.availableFrom});

    const saved = this.#saved();
    if (!force && saved && saved.key === key && this.#now() - saved.fetchedAt < FRESH_MS) {
      return this.#set({status: 'ok', days: saved.days, place: saved.place, fetchedAt: saved.fetchedAt});
    }
    this.#set({...this.state, status: this.state.days ? this.state.status : 'loading'});
    this.#running = this.#load(config, win, key).catch(() => {
      if (saved && saved.key === key) this.#set({status: 'ok', days: saved.days, place: saved.place, fetchedAt: saved.fetchedAt, stale: true});
      else this.#set({status: 'error'});
    });
    return this.#running;
  }

  async #load(config, win, key) {
    const spot = await this.#locate(config);
    if (!spot) return this.#set({status: 'no-place'});
    const params = new URLSearchParams({
      latitude: spot.lat, longitude: spot.lon, daily: DAILY, hourly: HOURLY, timezone: TIMEZONE, start_date: win.start, end_date: win.end,
    });
    const days = parseForecast(await this.#json(`${FORECAST_URL}?${params}`));
    const record = {key, days, place: spot.place, fetchedAt: this.#now().getTime()};
    this.#storage.writeJson(STORAGE_KEYS.weather, record);
    this.#set({status: 'ok', days, place: spot.place, fetchedAt: record.fetchedAt});
  }

  /** Coordenadas digitadas em Ajustes ou, sem elas, as da cidade da viagem (guardadas para não buscar de novo). */
  async #locate(config) {
    const typed = parseCoordinates(config.coords);
    if (typed) return {...typed, place: config.city || 'Coordenadas informadas'};
    const name = cityQuery(config.city);
    if (!name) return null;
    const cache = this.#storage.readJson(STORAGE_KEYS.places) || {};
    if (cache[name]) return cache[name];
    const params = new URLSearchParams({name, count: '1', language: 'pt', countryCode: 'BR'});
    const found = (await this.#json(`${GEOCODING_URL}?${params}`)).results?.[0];
    if (!found) return null;
    const spot = {lat: found.latitude, lon: found.longitude, place: [found.name, found.admin1].filter(Boolean).join(', ')};
    this.#storage.writeJson(STORAGE_KEYS.places, {...cache, [name]: spot});
    return spot;
  }

  async #json(url) {
    const response = await this.#fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  }

  #saved() { return this.#storage.readJson(STORAGE_KEYS.weather); }

  /** A versão muda quando o formato guardado muda (v3 = com previsão por hora), para não reaproveitar o antigo. */
  #key(config) { return ['v3', config.city, config.coords, config.dateStart, config.dateEnd].join('|'); }

  #set(state) {
    this.state = state;
    this.#listeners.forEach(fn => fn(state));
  }
}
