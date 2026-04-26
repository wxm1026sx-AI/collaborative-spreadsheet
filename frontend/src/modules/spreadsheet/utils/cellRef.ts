/** A1-style cell id ↔ row/col (0-based). */

export function colIndexToLetters(col: number): string {
  let n = col
  let s = ''
  while (n >= 0) {
    s = String.fromCharCode((n % 26) + 65) + s
    n = Math.floor(n / 26) - 1
  }
  return s
}

export function lettersToColIndex(letters: string): number {
  let result = 0
  const upper = letters.toUpperCase()
  for (let i = 0; i < upper.length; i++) {
    const code = upper.charCodeAt(i) - 64
    if (code < 1 || code > 26) return -1
    result = result * 26 + code
  }
  return result - 1
}

export function rowColToCellId(row: number, col: number): string {
  return `${colIndexToLetters(col)}${row + 1}`
}

export function parseCellId(cellId: string): { row: number; col: number } | null {
  const m = cellId.trim().toUpperCase().match(/^([A-Z]+)(\d+)$/)
  if (!m) return null
  const col = lettersToColIndex(m[1])
  const row = parseInt(m[2], 10) - 1
  if (col < 0 || row < 0 || Number.isNaN(row)) return null
  return { row, col }
}

export function cellKey(row: number, col: number): string {
  return `${row},${col}`
}
