// Cartão "Previsão do tempo": automática quando possível, com o texto manual de Ajustes como reserva.
import {bestTimes, bestWindows, dayAdvice, daySummary, describeCode, hourlyScores, showsHourly, windowLabel} from '../../domain/weather.js';
import {weekdayLabel} from '../../domain/trip.js';
import {esc, richLines} from '../html.js';

const time = ts => new Date(ts).toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'});
const dayMonth = d => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;

/** Dias com a faixa hora a hora aberta (estado só desta tela). */
const openHourly = new Set();

const LEVEL = {'Ótimo': 'great', 'Bom': 'good', 'Regular': 'fair', 'Fraco': 'poor', 'Evitar': 'avoid'};

/** Melhores janelas calculadas pela previsão hora a hora. */
function windowsHtml(day) {
  const windows = bestWindows(day);
  if (!windows.length) return '<p class="small wsun">🎣 Nenhum horário bom previsto neste dia (chuva, vento ou trovoada).</p>';
  return `<div class="wwin"><span class="small muted">🎣 Melhores horários:</span>
    ${windows.map(w => `<span class="wchip ${LEVEL[w.label]}"><b>${windowLabel(w)}</b> ${w.label.toLowerCase()}<small>${esc(w.reasons.join(', '))}</small></span>`).join('')}
  </div>`;
}

/** Faixa hora a hora (rolagem lateral): ícone, temperatura, chuva e a nota de pesca em cor. */
function hoursHtml(day) {
  const cells = hourlyScores(day).map(h => `<div class="hcell ${LEVEL[h.label]}" title="${esc(h.label + (h.reasons.length ? ': ' + h.reasons.join(', ') : ''))}">
    <span class="hh">${h.hour}h</span><span class="hi">${describeCode(h.code).icon}</span>
    <span class="ht">${h.temp == null ? '–' : Math.round(h.temp) + '°'}</span>
    <span class="hr">${h.rainProb == null ? '' : Math.round(h.rainProb) + '%'}</span>
    <i class="hbar" style="--s:${h.score}%"></i></div>`).join('');
  return `<details class="hourly" data-key="hourly:${esc(day.date)}" ${openHourly.has(day.date) ? 'open' : ''}><summary class="small">Ver hora a hora</summary>
    <div class="hstrip">${cells}</div>
    <p class="muted small" style="margin:4px 0 0">Cor = nota para pescar: verde ótimo/bom, amarelo regular, cinza fraco, vermelho evitar. Toque e segure numa hora para ver o motivo.</p>
  </details>`;
}

function automatic(w) {
  const days = w.days.map(day => {
    const advice = dayAdvice(day), times = bestTimes(day), hourly = showsHourly(day);
    const sun = times ? `🌅 ${times.sunrise} · 🌇 ${times.sunset}` : '';
    return `<div class="wday">
      <div class="wtop"><b>${esc(weekdayLabel(day.date))}</b><span>${esc(daySummary(day))}</span></div>
      ${hourly ? `${sun ? `<p class="small wsun">${sun}</p>` : ''}${windowsHtml(day)}${hoursHtml(day)}`
        : times ? `<p class="small wsun">${sun} · 🎣 melhores horários: <b>${times.morning}</b> e <b>${times.evening}</b></p>
          <p class="muted small" style="margin:2px 0 0">A previsão hora a hora aparece a partir de 7 dias antes.</p>` : ''}
      ${advice.length ? `<ul class="clean small wadvice">${advice.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
    </div>`;
  }).join('');
  const source = `Previsão automática${w.place ? ' para ' + esc(w.place) : ''} · atualizada às ${time(w.fetchedAt)}`
    + (w.stale ? ' · sem internet agora, mostrando a última guardada' : '');
  return `${days}<p class="muted small" style="margin-top:8px">${source}</p>`;
}

/** Aviso quando não há previsão automática para mostrar. */
function statusNote(w) {
  switch (w.status) {
    case 'loading': case 'idle': return 'Buscando a previsão do tempo...';
    case 'too-early': return `A previsão automática aparece a partir de ${dayMonth(w.availableFrom)} (16 dias antes da viagem).`;
    case 'error': return 'Sem previsão automática agora (sem internet?). Toque em "Atualizar" quando tiver sinal.';
    case 'no-place': return 'Não achei o local para a previsão. Confira a cidade ou as coordenadas em Ajustes.';
    default: return '';
  }
}

/** @type {import('../View.js').Component} */
export const weatherCard = {
  render(ctx) {
    const w = ctx.weather.state, c = ctx.data.config;
    const auto = w.status === 'ok' && w.days?.length;
    const manual = richLines(c.weather).map(l => `<p>${l}</p>`).join('');
    const note = auto ? '' : statusNote(w);
    const canRefresh = !['past', 'no-dates', 'too-early'].includes(w.status);
    return `<div class="card">
      <div class="cat-h"><h2>Previsão do tempo</h2>${canRefresh ? '<button class="linkbtn" data-act="refreshWeather">atualizar</button>' : ''}</div>
      ${auto ? automatic(w) : (manual || (note ? '' : '<p class="muted small">Sem previsão cadastrada.</p>'))}
      ${note ? `<p class="muted small" style="margin-top:6px">${esc(note)}</p>` : ''}
      ${c.weatherNote ? `<p class="muted small" style="margin-top:6px">${esc(c.weatherNote)}</p>` : ''}
    </div>`;
  },
  /** Lembra quais dias estão com "ver hora a hora" aberto. */
  onToggle(ctx, details) {
    const key = details.dataset.key || '';
    if (!key.startsWith('hourly:')) return;
    const date = key.slice(7);
    if (details.open) openHourly.add(date); else openHourly.delete(date);
  },
  actions: {
    refreshWeather(ctx) {
      ctx.ui.toast('Atualizando a previsão...');
      ctx.weather.refresh();
    },
  },
};
