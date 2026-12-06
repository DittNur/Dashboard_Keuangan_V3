const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

export const rp = (n) => {
  const v = Math.round(Number(n) || 0)
  const s = Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${v < 0 ? '-' : ''}Rp${s}`
}

export const tgl = (s) => {
  if (!s) return '-'
  const [y, m, d] = String(s).split('-')
  return `${+d} ${BULAN[+m - 1] || m} ${y}`
}

export const tglPendek = (s) => {
  const [, m, d] = String(s).split('-')
  return `${+d} ${BULAN[+m - 1] || m}`
}

export const sum = (a) => a.reduce((x, y) => x + (Number(y) || 0), 0)

// Angka ringkas untuk sumbu grafik: 1,2jt / 350rb
export const rpRingkas = (n) => {
  const a = Math.abs(n)
  const t = n < 0 ? '-' : ''
  if (a >= 1e6) return `${t}${+(a / 1e6).toFixed(1)}jt`.replace('.', ',')
  if (a >= 1e3) return `${t}${Math.round(a / 1e3)}rb`
  return `${t}${Math.round(a)}`
}
