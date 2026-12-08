'use client'

import { Children, isValidElement, useState, type ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Check, Copy } from 'lucide-react'

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(code) } catch { /* clipboard unavailable */ }
    setCopied(true)
    setTimeout(() => setCopied(false), 1200)
  }
  return (
    <div className="code-card">
      <div className="code-head">
        <span className="code-lang">{language}</span>
        <button onClick={copy} className="code-copy flex items-center gap-1">
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre><code>{code}</code></pre>
    </div>
  )
}

const components: Components = {
  pre: ({ children }) => {
    const child = Children.toArray(children)[0]
    if (isValidElement(child)) {
      const props = child.props as { className?: string; children?: ReactNode }
      const match = /language-([\w+-]+)/.exec(props.className ?? '')
      return (
        <CodeBlock
          language={match?.[1] ?? 'text'}
          code={String(props.children ?? '').replace(/\n$/, '')}
        />
      )
    }
    return <pre>{children}</pre>
  },
  code: ({ className, children }) => <code className={className}>{children}</code>,
  a: ({ children, href }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>,
}

export default function Markdown({ text }: { text: string }) {
  return (
    <div className="aion-markdown">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>{text}</ReactMarkdown>
    </div>
  )
}
