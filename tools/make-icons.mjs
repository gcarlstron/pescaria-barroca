// Gera os ícones do app (PNG) sem dependências: um peixe claro sobre o verde da represa.
// Uso: node tools/make-icons.mjs
import {crc32, deflateSync} from 'node:zlib';
import {mkdirSync, writeFileSync} from 'node:fs';

const GREEN = [20, 83, 45], FISH = [231, 242, 236], EYE = [20, 83, 45];
const SAMPLES = 4; // suavização das bordas (4×4 amostras por pixel)

/** Cor do ponto (u, v) em 0..1, ou null se transparente. `full` = fundo até a borda (ícone "maskable"). */
function colorAt(u, v, full) {
  const inside = full || roundedSquare(u, v, 0.22);
  if (!inside) return null;
  // Desenho escalado para caber na área segura do ícone maskable (80% central).
  const s = full ? 0.78 : 0.92, x = (u - 0.5) / s + 0.5, y = (v - 0.5) / s + 0.5;
  const eye = (x - 0.33) ** 2 + (y - 0.46) ** 2 < 0.028 ** 2;
  const body = ((x - 0.45) / 0.27) ** 2 + ((y - 0.5) / 0.16) ** 2 < 1;
  const tail = x > 0.64 && x < 0.86 && Math.abs(y - 0.5) < (x - 0.64) * 0.85;
  if (eye) return EYE;
  if (body || tail) return FISH;
  return GREEN;
}

function roundedSquare(u, v, r) {
  const dx = Math.max(r - u, u - (1 - r), 0), dy = Math.max(r - v, v - (1 - r), 0);
  return dx * dx + dy * dy <= r * r;
}

function png(size, full) {
  const rows = [];
  for (let py = 0; py < size; py++) {
    const row = Buffer.alloc(1 + size * 4);
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SAMPLES; sy++) for (let sx = 0; sx < SAMPLES; sx++) {
        const c = colorAt((px + (sx + 0.5) / SAMPLES) / size, (py + (sy + 0.5) / SAMPLES) / size, full);
        if (c) { r += c[0]; g += c[1]; b += c[2]; a++; }
      }
      const n = SAMPLES * SAMPLES, o = 1 + px * 4;
      if (a) { row[o] = r / a; row[o + 1] = g / a; row[o + 2] = b / a; }
      row[o + 3] = Math.round(255 * a / n);
    }
    rows.push(row);
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0); header.writeUInt32BE(size, 4);
  header[8] = 8; header[9] = 6; // 8 bits, RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
    chunk('IHDR', header), chunk('IDAT', deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync('icons', {recursive: true});
writeFileSync('icons/icon-192.png', png(192, false));
writeFileSync('icons/icon-512.png', png(512, false));
writeFileSync('icons/maskable-512.png', png(512, true));
writeFileSync('icons/apple-touch-icon.png', png(180, true));
console.log('Ícones gerados em icons/');
