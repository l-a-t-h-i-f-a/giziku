import { formatDate, shiftDate, todayStr } from '../lib/dates';

export default function DateNav({ date, onChange }) {
  const isToday = date === todayStr();
  return (
    <div className="date-nav">
      <button className="btn btn-ghost" onClick={() => onChange(shiftDate(date, -1))} aria-label="Hari sebelumnya">
        ‹
      </button>
      <div className="date-nav-center">
        <input type="date" value={date} onChange={(e) => e.target.value && onChange(e.target.value)} />
        <span className="date-nav-label">{formatDate(date)}</span>
      </div>
      <button className="btn btn-ghost" onClick={() => onChange(shiftDate(date, 1))} aria-label="Hari berikutnya">
        ›
      </button>
      {!isToday && (
        <button className="btn btn-small" onClick={() => onChange(todayStr())}>
          Hari ini
        </button>
      )}
    </div>
  );
}
