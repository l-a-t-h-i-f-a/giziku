import { NUTRIENTS, fmt, percent } from '../lib/nutrition';

function status(p) {
  if (p === null) return 'none';
  if (p < 80) return 'low';
  if (p <= 110) return 'ok';
  return 'high';
}

const STATUS_TEXT = { low: 'Kurang', ok: 'Sesuai', high: 'Lebih', none: 'Target belum diatur' };

/** Rekap asupan harian vs target, dalam angka dan persentase. */
export default function NutrientSummary({ totals, targets = {} }) {
  return (
    <div className="summary">
      {NUTRIENTS.map((n) => {
        const p = percent(totals[n.key], targets[n.key]);
        const st = status(p);
        return (
          <div key={n.key} className={`summary-item st-${st}`}>
            <div className="summary-top">
              <span className="summary-label">{n.label}</span>
              <span className="summary-pct">{p === null ? '–' : `${p}%`}</span>
            </div>
            <div className="bar" aria-hidden="true">
              <div className="bar-fill" style={{ width: `${Math.min(p ?? 0, 100)}%` }} />
            </div>
            <div className="summary-nums">
              <strong>{fmt(totals[n.key])}</strong>
              <span> / {targets[n.key] ? fmt(targets[n.key], n.unit) : `– ${n.unit}`}</span>
            </div>
            <div className="summary-status">{STATUS_TEXT[st]}</div>
          </div>
        );
      })}
    </div>
  );
}
