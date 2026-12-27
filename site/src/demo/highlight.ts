export type TokenKind = '' | 'comment' | 'string' | 'keyword' | 'number' | 'call' | 'type'
export interface CodeLine { n: number; toks: { t: string; k: TokenKind }[] }

const PATTERN = /(\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`)|\b(import|from|export|default|const|let|return|if|else|async|await|function|type|new|throw|null|true|false)\b|\b(\d+)\b|([A-Za-z_$][\w$]*)(?=\()|\b([A-Z][\w$]*)\b/g
const KINDS: TokenKind[] = ['comment', 'string', 'keyword', 'number', 'call', 'type']

export function highlight(text: string): CodeLine[] {
  return text.split('\n').map((line, index) => {
    const toks: CodeLine['toks'] = []
    let last = 0
    for (const m of line.matchAll(PATTERN)) {
      if (m.index > last) toks.push({ t: line.slice(last, m.index), k: '' })
      toks.push({ t: m[0], k: KINDS[m.slice(1).findIndex((group) => group !== undefined)]! })
      last = m.index + m[0].length
    }
    if (last < line.length || !toks.length) toks.push({ t: line.slice(last) || ' ', k: '' })
    return { n: index + 1, toks }
  })
}
