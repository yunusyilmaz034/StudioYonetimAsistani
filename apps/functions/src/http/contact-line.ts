// The studio's contact line, appended to the END of every assistant reply on WhatsApp (owner, 2026-12-07;
// 2026-12-09: "her mesaj sonuna" — the separate message never showed in the desk's conversation view, so
// it now rides in the reply itself: one message, what the desk sees is what the customer got).
// Absent or blank = nothing appended.
export function contactLineOf(ai: { contactLine?: string } | undefined): string | null {
  const line = ai?.contactLine?.trim()
  return line ? line : null
}

const SEP = '\n\n'

export function withContactLine(text: string, ai: { contactLine?: string } | undefined): string {
  const line = contactLineOf(ai)
  return line && !text.trimEnd().endsWith(line) ? `${text.trimEnd()}${SEP}${line}` : text
}

// What the MODEL sees of its own past replies: the footer removed, or it learns to write it itself and the
// customer gets the number twice. Stored history keeps the full text the customer actually received.
export function withoutContactLine<M extends { role: string; text: string }>(msgs: readonly M[], ai: { contactLine?: string } | undefined): M[] {
  const line = contactLineOf(ai)
  if (!line) return [...msgs]
  return msgs.map((m) => (m.role === 'assistant' && m.text.trimEnd().endsWith(line) ? { ...m, text: m.text.trimEnd().slice(0, -line.length).trimEnd() } : m))
}
