// The studio's contact message, sent as its own WhatsApp message after every assistant reply (owner,
// 2026-12-07). Null when the studio has not set one. Kept out of conversation history on purpose: it is
// a fixed footer, and feeding it back to the model every turn only teaches it to repeat it.
export function contactLineOf(ai: { contactLine?: string } | undefined): string | null {
  const line = ai?.contactLine?.trim()
  return line ? line : null
}
