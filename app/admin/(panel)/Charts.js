// Simple black & white charts (no extra libraries).

export function BarList({ data, format = (v) => v, empty = 'No data yet' }) {
  if (!data || data.length === 0) return <p className="py-6 text-center text-sm text-mute">{empty}</p>;
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <ul className="space-y-2.5">
      {data.map((d) => (
        <li key={d.label}>
          <div className="mb-1 flex justify-between gap-3 text-xs">
            <span className="truncate">{d.label}</span>
            <span className="shrink-0 font-medium tabular-nums">{format(d.value)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-sand">
            <div className="h-full rounded-full bg-ink" style={{ width: `${(d.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ColumnChart({ data, format = (v) => v, height = 160 }) {
  if (!data || data.length === 0) return <p className="py-6 text-center text-sm text-mute">No data yet</p>;
  const max = Math.max(...data.map((d) => d.value), 1);
  const showEvery = Math.ceil(data.length / 12);
  return (
    <div>
      <div className="flex items-end gap-[3px]" style={{ height }}>
        {data.map((d) => (
          <div key={d.label} className="group relative flex h-full flex-1 items-end">
            <div
              className="w-full rounded-t-sm bg-ink transition group-hover:bg-lagoon"
              style={{ height: `${Math.max((d.value / max) * 100, d.value > 0 ? 2 : 0)}%` }}
            />
            <span className="pointer-events-none absolute -top-7 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded bg-ink px-2 py-1 text-[10px] text-white group-hover:block">
              {d.label}: {format(d.value)}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-[3px] border-t border-line pt-1">
        {data.map((d, i) => (
          <span key={d.label} className="flex-1 truncate text-center text-[10px] text-mute">
            {i % showEvery === 0 ? d.short || d.label : ''}
          </span>
        ))}
      </div>
    </div>
  );
}

export function StatCard({ label, value, sub, href, highlight }) {
  const inner = (
    <div className={`card h-full p-4 ${highlight ? 'border-ink bg-ink text-white' : ''}`}>
      <p className={`text-xs uppercase tracking-wide ${highlight ? 'text-white/70' : 'text-mute'}`}>{label}</p>
      <p className="mt-2 font-serif text-2xl tabular-nums">{value}</p>
      {sub && <p className={`mt-1 text-xs ${highlight ? 'text-white/70' : 'text-mute'}`}>{sub}</p>}
    </div>
  );
  return href ? <a href={href} className="block transition hover:-translate-y-0.5">{inner}</a> : inner;
}
