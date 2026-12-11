export interface ParsedToolCall {
  kind: string
  text: string
}

/**
 * Some non-OpenAI models emit tool calls as plain-text delimiters instead of
 * proper function calling. Clean those markers out of the visible answer and
 * surface the embedded command as an activity entry.
 */
export function parseToolMarkup(input: string): { text: string; activities: ParsedToolCall[] } {
  const activities: ParsedToolCall[] = []
  const segments = input.split(/<\]minimax\[>/g)
  let clean = ''

  for (const segment of segments) {
    let part = segment

    const invoke = part.match(/\[<invoke\s+name=["']?([^"'\s>]+)["']?[^>]*>([\s\S]*)/i)
    if (invoke) {
      const tool = invoke[1]
      const body = invoke[2]
      const command = body.match(/<command>([\s\S]*?)(?=\[<|<\]|$)/i)
      if (command) {
        const text = command[1].trim().replace(/\]\s*$/, '')
        if (text) activities.push({ kind: tool, text })
        part = body.replace(/<command>[\s\S]*?(?=\[<|<\]|$)/i, '')
      }
    }

    part = part
      .replace(/\[<\/?(?:tool_call|tool_calls|invoke|command|function|response|tool)[^>\]]*\]?>/gi, '')
      .replace(/<\/?(?:command|invoke|tool_call|tool)[^>]*>/gi, '')
      .replace(/\[<\/?[^>\]]{1,40}>\]?/g, '')
      .replace(/^\s*\]+\s*/, '')
      .replace(/\s*\]+\s*$/, '')

    if (part.trim()) clean += `${part.trim()} `
  }

  return { text: clean.trim().replace(/\s*\]+\s*$/, ''), activities }
}
