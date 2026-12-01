// Contrato de armazenamento dos dados da viagem.
//
// O app só conversa com esta interface. Cada implementação (aparelho, Firestore) decide onde guardar,
// mas todas se comportam igual: depois de cada gravação, avisam os dados novos por `onData`.
// Assim a tela nunca precisa saber de onde os dados vêm.

/**
 * @typedef {Object} RepositoryStatus
 * @property {boolean} [ready]      primeira leitura completa
 * @property {boolean} [slow]       a leitura está demorando
 * @property {'ok'|'offline'|''} [sync]  situação da conexão (só no grupo)
 * @property {boolean} [configExists] o documento de configuração existe
 * @property {boolean} [saveOk]     a última gravação local funcionou
 * @property {boolean} [readOnly]   o armazenamento recusou gravações
 * @property {string}  [notice]     aviso para mostrar ao usuário
 */

/** @abstract */
export class Repository {
  /** 'local' (só neste aparelho) ou 'shared' (grupo). */
  get mode() { throw new Error('mode não implementado'); }

  /**
   * Começa a entregar dados e status. Chamado uma vez por instância.
   * @param {(data: import('../domain/model.js').TripData) => void} onData
   * @param {(status: RepositoryStatus) => void} onStatus
   */
  start(onData, onStatus) { throw new Error('start não implementado'); }

  /** Para de entregar dados (troca de repositório). */
  stop() {}

  /** @param {'people'|'items'|'checklist'|'catches'|'schedule'} col */
  async create(col, record) { throw new Error('create não implementado'); }

  /** Atualiza campos de um registro (ou da configuração, com col = 'config'). Aceita caminhos com ponto. */
  async patch(col, id, fields) { throw new Error('patch não implementado'); }

  async remove(col, id) { throw new Error('remove não implementado'); }

  /** Substitui todos os dados de uma vez. */
  async replaceAll(data) { throw new Error('replaceAll não implementado'); }
}
