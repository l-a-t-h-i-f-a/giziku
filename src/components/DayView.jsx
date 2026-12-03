import { useState } from 'react';
import NutrientSummary from './NutrientSummary';
import Modal from './Modal';
import { NUTRIENTS, fmt, mealLabel, sumItems, sumLogs } from '../lib/nutrition';

function LogCard({ log, onEdit, onDelete, onPhoto }) {
  const totals = sumItems(log.items);
  return (
    <article className="card log-card">
      <header className="log-head">
        <div>
          <h3>{mealLabel(log)}</h3>
          {log.time && <span className="muted">Pukul {log.time}</span>}
        </div>
        {(onEdit || onDelete) && (
          <div className="log-actions">
            {onEdit && (
              <button className="btn btn-small" onClick={() => onEdit(log)}>
                Edit
              </button>
            )}
            {onDelete && (
              <button className="btn btn-small btn-danger-ghost" onClick={() => onDelete(log)}>
                Hapus
              </button>
            )}
          </div>
        )}
      </header>

      {log.items?.length ? (
        <ul className="item-list">
          {log.items.map((it, i) => (
            <li key={i}>
              <div className="item-main">
                <span className="item-name">{it.name}</span>
                <span className={`tag tag-${(it.source || 'manual').toLowerCase()}`}>{it.source}</span>
              </div>
              <div className="item-sub muted">
                {it.portionText ? `${it.portionText} · ` : ''}
                {fmt(it.gram, 'g')} · {fmt(it.kalori, 'kkal')} · P {fmt(it.protein)} · L {fmt(it.lemak)} · KH{' '}
                {fmt(it.kh)} · S {fmt(it.serat)}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">Belum ada bahan.</p>
      )}

      <div className="log-total">
        {NUTRIENTS.map((n) => (
          <span key={n.key}>
            {n.short} <strong>{fmt(totals[n.key])}</strong>
            {n.key === 'kalori' ? ' kkal' : ' g'}
          </span>
        ))}
      </div>

      {(log.note || log.photo) && (
        <div className="log-extra">
          {log.photo && (
            <button className="photo-thumb" onClick={() => onPhoto(log.photo)} aria-label="Lihat foto makanan">
              <img src={log.photo} alt={`Foto ${mealLabel(log)}`} />
            </button>
          )}
          {log.note && (
            <div className="note">
              <span className="note-label">Catatan admin</span>
              <p>{log.note}</p>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

/** Tampilan satu hari: rekap gizi, log per waktu makan, dan catatan harian. */
export default function DayView({ logs = [], targets, dailyNote, onEdit, onDelete, emptyText, noteSlot }) {
  const [photo, setPhoto] = useState(null);
  const totals = sumLogs(logs);

  return (
    <div className="day-view">
      <section className="card">
        <div className="section-head">
          <h2>Rekap Asupan vs Target</h2>
        </div>
        <NutrientSummary totals={totals} targets={targets} />
      </section>

      {noteSlot ||
        (dailyNote?.note && (
          <section className="card note-card">
            <span className="note-label">Evaluasi harian</span>
            <p className="pre">{dailyNote.note}</p>
          </section>
        ))}

      <section className="logs">
        {logs.length === 0 ? (
          <div className="empty">{emptyText || 'Belum ada catatan makan untuk tanggal ini.'}</div>
        ) : (
          logs.map((log) => <LogCard key={log.id} log={log} onEdit={onEdit} onDelete={onDelete} onPhoto={setPhoto} />)
        )}
      </section>

      {photo && (
        <Modal title="Foto makanan" onClose={() => setPhoto(null)} wide>
          <img src={photo} alt="Foto makanan" className="photo-full" />
        </Modal>
      )}
    </div>
  );
}
