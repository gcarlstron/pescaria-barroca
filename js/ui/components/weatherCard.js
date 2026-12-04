// Cartão "Previsão do tempo": automática quando possível, com o texto manual de Ajustes como reserva.
import {bestTimes, dayAdvice, daySummary} from '../../domain/weather.js';
import {weekdayLabel} from '../../domain/trip.js';
import {esc, richLines} from '../html.js';

const time = ts => new Date(ts).toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'});
const dayMonth = d => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;

function automatic(w) {
  const days = w.days.map(day => {
    const advice = dayAdvice(day), times = bestTimes(day);
    return `<div class="wday">
      <div class="wtop"><b>${esc(weekdayLabel(day.date))}</b><span>${esc(daySummary(day))}</span></div>
      ${times ? `<p class="small wsun">🌅 ${times.sunrise} · 🌇 ${times.sunset} · 🎣 melhores horários: <b>${times.morning}</b> e <b>${times.evening}</b></p>` : ''}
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
  actions: {
    refreshWeather(ctx) {
      ctx.ui.toast('Atualizando a previsão...');
      ctx.weather.refresh();
    },
  },
};
