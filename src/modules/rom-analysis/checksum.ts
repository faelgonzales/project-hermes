export interface ChecksumResult {
  /** Checksum calculado (16 bits), ou null se não há regra para este tamanho. */
  value: number | null;
  /** Foi usada a regra de espelhamento (tamanho que não é potência de dois)? */
  mirrored: boolean;
}

function isPowerOfTwo(n: number): boolean {
  return n > 0 && (n & (n - 1)) === 0;
}

function sumRange(data: Uint8Array, start: number, end: number): number {
  let total = 0;
  for (let i = start; i < end; i++) total += data[i];
  return total;
}

/**
 * Calcula o checksum do SNES: soma de todos os bytes da ROM, em 16 bits.
 * Seguindo o método usual, os 4 bytes do campo de checksum são tratados como
 * se o complemento fosse 0xFFFF e o checksum fosse 0x0000, de modo que o
 * resultado não depende dos valores gravados no cabeçalho.
 *
 * - Tamanho em potência de dois: soma direta.
 * - Potência de dois + resto também em potência de dois (ex.: 384 KB ou 3 MB):
 *   o resto é espelhado até completar a próxima potência de dois. Esta regra
 *   AINDA NÃO FOI VALIDADA com uma ROM real (ver HTS-002).
 * - Qualquer outro tamanho: sem regra implementada (value = null).
 */
export function calculateChecksum(
  data: Uint8Array,
  headerOffset: number,
): ChecksumResult {
  const size = data.length;
  const fieldStart = headerOffset + 0x1c;
  const fieldBytes =
    data[fieldStart] +
    data[fieldStart + 1] +
    data[fieldStart + 2] +
    data[fieldStart + 3];
  // contribuição do campo quando complemento = FFFF e checksum = 0000
  const fieldFixed = 0xff + 0xff;

  if (isPowerOfTwo(size)) {
    const total = sumRange(data, 0, size) - fieldBytes + fieldFixed;
    return { value: total & 0xffff, mirrored: false };
  }

  let power = 1;
  while (power * 2 < size) power *= 2;
  const rest = size - power;

  if (!isPowerOfTwo(rest)) return { value: null, mirrored: true };

  const repeat = power / rest;
  const fieldWeight = fieldStart >= power ? repeat : 1;
  const total =
    sumRange(data, 0, power) +
    sumRange(data, power, size) * repeat -
    fieldBytes * fieldWeight +
    fieldFixed * fieldWeight;
  return { value: total & 0xffff, mirrored: true };
}
