// Pix "copia e cola" (BR Code estático do Banco Central, padrão EMV), com chave e valor já preenchidos.
// Puro: gera só o texto; quem desenha o QR Code é a tela.

/** Campo EMV: id (2 dígitos) + tamanho (2 dígitos) + valor. */
const field = (id, value) => id + String(value.length).padStart(2, '0') + value;

/** Texto sem acento, em maiúsculas e só com caracteres aceitos pelo padrão. */
const plain = (text, max) => String(text || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^A-Za-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, max);

/** CRC16-CCITT (polinômio 0x1021, início 0xFFFF), usado no campo 63 do BR Code. */
export function crc16(text) {
  let crc = 0xFFFF;
  for (const byte of new TextEncoder().encode(text)) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Ajusta a chave ao formato que o Pix espera.
 * Celular precisa de +55 e DDD; CPF e CNPJ só com números; e-mail em minúsculas; chave aleatória como está.
 * Um número de 11 dígitos sem formatação é tratado como CPF; celular deve vir com +55 ou com DDD entre parênteses.
 */
export function normalizePixKey(key) {
  const k = String(key || '').trim();
  if (!k) return '';
  if (k.includes('@')) return k.toLowerCase();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(k)) return k.toLowerCase();
  const digits = k.replace(/\D/g, '');
  const looksLikePhone = k.startsWith('+') || /\(\d{2}\)/.test(k);
  if (looksLikePhone) return '+' + (digits.length <= 11 ? '55' + digits : digits);
  if (digits.length === 11 || digits.length === 14) return digits; // CPF ou CNPJ
  return k;
}

/**
 * Monta o Pix copia e cola.
 * @param {{key: string, name: string, city: string, amount?: number, description?: string}} p
 */
export function pixPayload({key, name, city, amount, description = ''}) {
  const pixKey = normalizePixKey(key);
  if (!pixKey) throw new Error('Pessoa sem chave Pix cadastrada');
  const account = field('00', 'br.gov.bcb.pix') + field('01', pixKey)
    + (description ? field('02', plain(description, 40)) : '');
  const body = field('00', '01')
    + field('26', account)
    + field('52', '0000')
    + field('53', '986')
    + (amount > 0 ? field('54', amount.toFixed(2)) : '')
    + field('58', 'BR')
    + field('59', plain(name, 25) || 'RECEBEDOR')
    + field('60', plain(city, 15) || 'BRASIL')
    + field('62', field('05', '***'))
    + '6304';
  return body + crc16(body);
}
