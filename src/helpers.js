const pad = (n) => String(n).padStart(2, '0')
const localDate = (d) =>
  [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-')
const today = () => localDate(new Date())
const money = (n) =>
  (n < 0 ? '−' : '') +
  '$' +
  Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 2 })
function parseDate(raw) {
  if (typeof raw === 'number')
    return new Date((Math.floor(raw) - 25569) * 86400000)
      .toISOString()
      .slice(0, 10)
  const m = String(raw)
    .trim()
    .match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/)
  if (!m) return ''
  const iso = m[1] + '-' + pad(m[2]) + '-' + pad(m[3])
  return localDate(new Date(iso + 'T12:00:00')) === iso ? iso : ''
}
function parseRows(rows) {
  return rows
    .filter((r) => r.length)
    .map((r) => {
      const amount = Number(
        String(r[4])
          .trim()
          .replace(/^(NT)?\$\s*/i, '')
          .replace(/^(\d{1,3})((,\d{3})+)(\.\d+)?$/, (s) =>
            s.replaceAll(',', ''),
          ),
      )
      return {
        id: String(r[0]),
        date: parseDate(r[1]),
        type: r[2],
        cat: String(r[3] || ''),
        amount,
        note: String(r[5] || ''),
        pay: String(r[6] || ''),
      }
    })
}
const sampleCats =
  '餐費 飲料 雜費 治裝 鈺惠 交通 學習 娛樂 醫療 電信網路 道院 訂開 保險 公司'.split(
    ' ',
  )
const sampleIncome = ['薪資', '獎金', '投資', '其他']
function styleFor(c) {
  const custom = new Map(
    Object.entries({
      雜費: 'shopping-bag',
      治裝: 'shirt',
      鈺惠: 'heart',
      學習: 'book-open',
      電信網路: 'wifi',
      道院: 'landmark',
      訂開: 'calendar-check',
      保險: 'shield-check',
      公司: 'briefcase-business',
    }),
  )
  if (custom.has(c))
    return [
      custom.get(c),
      c === '鈺惠' ? 'var(--clay-tint)' : 'var(--sand-tint)',
    ]
  for (const [re, name, color] of [
    [/餐|食|飯|菜|吃/, 'utensils', 'var(--clay-tint)'],
    [/茶|咖啡|飲料|飲品/, 'coffee', 'var(--sand-tint)'],
    [/交|車|油/, 'bus', 'var(--blue-tint)'],
    [/購|衣|用具/, 'shopping-bag', 'var(--clay-tint)'],
    [/娛樂|遊|玩/, 'gamepad-2', 'var(--blue-tint)'],
    [/家|房|住/, 'house', 'var(--sand-tint)'],
    [/醫|健康/, 'heart-pulse', 'var(--clay-tint)'],
    [/薪|獎|收|投資/, 'banknote', 'var(--blue-tint)'],
  ])
    if (re.test(c)) return [name, color]
  return ['ellipsis', 'var(--ivory)']
}

export {
  pad,
  localDate,
  today,
  money,
  parseRows,
  sampleCats,
  sampleIncome,
  styleFor,
}
