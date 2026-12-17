const sanitizeFormula = (v) => {
  const s = String(v ?? '')
  return /^[\s]*[=+\-@\t\r]/.test(s) ? `'${s}` : s
}
const esc = (v) => `"${sanitizeFormula(v).replace(/"/g, '""')}"`
export function download(name, mime, content) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}
export const exportCSV = (name, headers, rows) => download(`${name}.csv`, 'text/csv;charset=utf-8', `\uFEFF${[headers, ...rows].map((r) => r.map(esc).join(',')).join('\r\n')}`)
export const exportJSON = (name, data) => download(`${name}.json`, 'application/json', JSON.stringify(data, null, 2))
// Excel opens HTML tables saved as .xls
export function exportExcel(name, headers, rows) {
  const cell = (v, tag = 'td') => `<${tag}>${sanitizeFormula(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</${tag}>`
  const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"/></head><body><table border="1"><tr>${headers.map((h) => cell(h, 'th')).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => cell(c)).join('')}</tr>`).join('')}</table></body></html>`
  download(`${name}.xls`, 'application/vnd.ms-excel;charset=utf-8', html)
}
export const printPage = () => window.print()
