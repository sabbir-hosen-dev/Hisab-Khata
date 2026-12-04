const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
function download(name, mime, content) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function exportCSV(name, headers, rows) {
  const body = [headers, ...rows].map((r) => r.map(esc).join(',')).join('\r\n')
  download(`${name}.csv`, 'text/csv;charset=utf-8', `\uFEFF${body}`)
}
// Excel opens HTML tables saved as .xls (no extra library needed).
export function exportExcel(name, headers, rows) {
  const cell = (v, tag = 'td') => `<${tag}>${String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')}</${tag}>`
  const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"/></head><body><table border="1"><tr>${headers.map((h) => cell(h, 'th')).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => cell(c)).join('')}</tr>`).join('')}</table></body></html>`
  download(`${name}.xls`, 'application/vnd.ms-excel;charset=utf-8', html)
}
export const printPage = () => window.print()
