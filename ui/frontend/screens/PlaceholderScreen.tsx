interface Row {
  title: string
  meta: string
  status: string
}

interface PlaceholderScreenProps {
  title: string
  subtitle: string
  rows: Row[]
}

export default function PlaceholderScreen({ title, subtitle, rows }: PlaceholderScreenProps) {
  return (
    <div className="mx-auto max-w-[900px] px-10 py-12">
      <header className="mb-8">
        <h1 className="text-[26px] font-semibold tracking-tight text-white">{title}</h1>
        <p className="mt-1 text-[13px] text-[#a1a4a5]">{subtitle}</p>
      </header>
      <div className="overflow-hidden rounded-2xl bg-[#18181b]">
        {rows.map((row) => (
          <div key={row.title} className="flex items-center justify-between gap-6 p-4">
            <div>
              <div className="text-[13px] text-[#f0f0f0]">{row.title}</div>
              <div className="mt-0.5 text-[11px] text-[#a1a4a5]">{row.meta}</div>
            </div>
            <span className="font-mono text-[11px] text-[#6e727a]">{row.status}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
