import { STATUS, STATUS_FLOW, formatDate } from '@/lib/utils';

export default function StatusBadge({ status }) {
  const s = STATUS[status] || { label: status, tone: 'border-line' };
  return <span className={`badge ${s.tone}`}>{s.label}</span>;
}

export function StatusTimeline({ status, log = [] }) {
  if (status === 'rejected') {
    const r = log.find((l) => l.to_status === 'rejected');
    return (
      <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-red-800">
        <p className="font-semibold">Order rejected</p>
        {r?.note && <p className="mt-1 text-sm">Reason: {r.note}</p>}
        {r?.created_at && <p className="mt-1 text-xs opacity-70">{formatDate(r.created_at)}</p>}
      </div>
    );
  }
  const current = STATUS_FLOW.indexOf(status);
  return (
    <ol className="relative space-y-5 border-l border-line pl-6">
      {STATUS_FLOW.map((s, i) => {
        const done = i <= current;
        const when = [...log].reverse().find((l) => l.to_status === s);
        return (
          <li key={s} className="relative">
            <span
              className={`absolute -left-[31px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full border ${
                done ? 'border-ink bg-ink' : 'border-line bg-white'
              }`}
            >
              {done && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
            </span>
            <p className={`text-sm ${done ? 'font-semibold' : 'text-mute'}`}>{STATUS[s].label}</p>
            {when && <p className="text-xs text-mute">{formatDate(when.created_at)}</p>}
          </li>
        );
      })}
    </ol>
  );
}
