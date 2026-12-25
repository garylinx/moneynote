// Retain complete UI fonts for user input. Display is used only for the title and amounts.
export function displayFonts() {
  return {
    name: 'display-font-subsets',
    enforce: 'pre',
    transform(css, id) {
      const match = id.match(/\/gen-interface-tc\/display-(600|700|800)\.css$/)
      if (!match) return
      const text = match[1] === '800' ? '雲端記帳本' : '$0123456789,.−+-'
      const missing = new Set([...text].map((char) => char.codePointAt(0)))
      const result = css.replace(/@font-face\s*\{[^}]+\}/gi, (rule) => {
        const used = []
        for (const [, start, end] of rule.matchAll(
          /U\+([0-9a-f]+)(?:-([0-9a-f]+))?/gi,
        )) {
          for (const code of missing) {
            if (
              code >= parseInt(start, 16) &&
              code <= parseInt(end || start, 16)
            ) {
              used.push('U+' + code.toString(16))
              missing.delete(code)
            }
          }
        }
        return used.length
          ? rule.replace(
              /unicode-range:[^;}]+/i,
              'unicode-range:' + used.join(','),
            )
          : ''
      })
      if (missing.size) this.error('Missing Display glyphs in ' + id)
      return result
    },
  }
}
