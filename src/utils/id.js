const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const rand = (len, alphabet) => {
  const buf = new Uint32Array(len)
  crypto.getRandomValues(buf)
  return Array.from(buf, (n) => alphabet[n % alphabet.length]).join('')
}
export const newId = (prefix = 'TXN') => {
  const d = new Date()
  const stamp = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  return `${prefix}-${stamp}-${rand(8, ALPHABET)}`
}
export const newInviteCode = () => rand(8, ALPHABET)
