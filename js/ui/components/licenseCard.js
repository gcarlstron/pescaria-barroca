// Cartão "Licença de pesca": quem precisa, como tirar e a situação de cada pessoa.
import {LICENSE_STATUS, LICENSE_URL} from '../../domain/catalog.js';
import {licenseCounts} from '../../domain/license.js';
import {sortedPeople} from '../../domain/people.js';
import {collapsible, esc, selected} from '../html.js';

function summary(data) {
  const c = licenseCounts(data);
  return [
    c.missing ? `<span class="badge red">${c.missing} falta tirar</span>` : '',
    c.ok ? `<span class="badge">${c.ok} com licença</span>` : '',
    c.handOnly ? `<span class="badge">${c.handOnly} só vara de mão</span>` : '',
    c.unknown ? `<span class="badge" style="opacity:.7">${c.unknown} não definido</span>` : '',
  ].filter(Boolean).join(' ');
}

function personRow(p) {
  return `<div class="ck">
    <span style="flex:1;min-width:0">${esc(p.name)}</span>
    <select class="who" style="max-width:62%" data-f="p.lic" data-id="${esc(p.id)}" aria-label="Licença de ${esc(p.name)}">
      ${LICENSE_STATUS.map(([v, label]) => `<option value="${v}" ${selected((p.lic || '') === v)}>${label}</option>`).join('')}
    </select></div>`;
}

/** @type {import('../View.js').Component} */
export const licenseCard = {
  render(ctx) {
    const people = sortedPeople(ctx.data);
    return collapsible(ctx, 'licenca', {icon: '🪪', title: 'Licença de pesca'}, `
      <div style="margin-top:8px">${summary(ctx.data)}</div>
      <div class="grp"><h3>Quem precisa</h3>
        <ul class="clean small">
          <li>Quem vai pescar com <b>vara com molinete ou carretilha</b> precisa da Licença de Pescador Amador.</li>
          <li><b>Aposentados, mulheres com 60 anos ou mais e homens com 65 anos ou mais</b> não pagam a taxa, mas precisam pedir a licença do mesmo jeito.</li>
        </ul>
      </div>
      <div class="grp"><h3>Como tirar</h3>
        <ol class="clean small" style="padding-left:20px">
          <li>Entre no gov.br com o CPF (precisa ter conta gov.br).</li>
          <li>Abra o serviço "Solicitar Licença de Pescador Amador ou Esportivo" no site do Ministério da Pesca.</li>
          <li>Escolha a modalidade <b>desembarcada</b> (pesca de barranco): <b>R$ 20,00</b>. A embarcada (R$ 60,00) só vale a pena para quem for pescar de barco.</li>
          <li>Pague a taxa, baixe a licença e guarde no celular ou impressa, junto com um documento com foto.</li>
        </ol>
        <p class="muted small" style="margin-top:6px">Vale por 1 ano e não renova sozinha. Tirem com alguns dias de antecedência.</p>
        <div class="btns"><a class="btn pri" href="${LICENSE_URL}" target="_blank" rel="noopener">Abrir o serviço no gov.br</a></div>
      </div>
      <div class="grp"><h3>Situação de cada um</h3>
        ${people.map(personRow).join('') || '<p class="muted small">Cadastre as pessoas em Ajustes.</p>'}
      </div>
      <p class="muted small" style="margin-top:12px"><b>Obs.:</b> quem vai usar só vara de mão ou linha de mão (vara simples ou telescópica, sem molinete nem carretilha) não precisa de licença.</p>`);
  },
};
