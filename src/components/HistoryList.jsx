import { formatShort } from '../lib/dates';
import { fmt, percent } from '../lib/nutrition';

export default function HistoryList({ history, targets = {}, selected, onSelect }) {
  if (!history.length) return <p className="muted">Belum ada riwayat.</p>;
  return (
    <ul className="history">
      {history.map((h) => {
        const p = percent(h.totals.kalori, targets.kalori);
        return (
          <li key={h.date}>
            <button className={`history-btn ${selected === h.date ? 'active' : ''}`} onClick={() => onSelect(h.date)}>
              <span className="history-date">{formatShort(h.date)}</span>
              <span className="history-meta">
                {fmt(h.totals.kalori, 'kkal')}
                {p !== null && <em> · {p}%</em>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
