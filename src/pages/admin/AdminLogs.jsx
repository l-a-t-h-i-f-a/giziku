import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAdmin } from '../../context/AdminContext';
import { useClientRecords } from '../../lib/useClientRecords';
import { todayStr } from '../../lib/dates';
import { mealLabel } from '../../lib/nutrition';
import DateNav from '../../components/DateNav';
import DayView from '../../components/DayView';
import LogEditor from '../../components/LogEditor';
import HistoryList from '../../components/HistoryList';

function DailyNoteEditor({ client, date, existing }) {
  const [text, setText] = useState(existing?.note || '');
  const [state, setState] = useState('');

  useEffect(() => {
    setText(existing?.note || '');
    setState('');
  }, [existing?.note, date, client.id]);

  const save = async () => {
    setState('saving');
    try {
      await setDoc(doc(db, 'dailyNotes', `${client.id}_${date}`), {
        clientId: client.id,
        clientUid: client.authUid || '',
        date,
        note: text.trim(),
        updatedAt: serverTimestamp(),
      });
      setState('saved');
    } catch (err) {
      setState(err.message);
    }
  };

  const dirty = text.trim() !== (existing?.note || '');

  return (
    <section className="card note-card">
      <label>
        <span className="note-label">Evaluasi harian (terlihat oleh klien)</span>
        <textarea
          rows={3}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setState('');
          }}
          placeholder="Catatan atau saran untuk hari ini…"
        />
      </label>
      <div className="row-end">
        {state === 'saved' && <span className="ok-text">Tersimpan</span>}
        {state && !['saved', 'saving'].includes(state) && <span className="error-text">{state}</span>}
        <button className="btn btn-small btn-primary" onClick={save} disabled={!dirty || state === 'saving'}>
          {state === 'saving' ? 'Menyimpan…' : 'Simpan evaluasi'}
        </button>
      </div>
    </section>
  );
}

export default function AdminLogs() {
  const { clients, foods, selectedClient, setSelectedClientId, loading } = useAdmin();
  const [date, setDate] = useState(todayStr());
  const [editing, setEditing] = useState(null); // null | {} (baru) | log
  const records = useClientRecords('clientId', selectedClient?.id);
  const activeClients = clients.filter((c) => c.active !== false);

  const dayLogs = records.byDate[date] || [];

  const onDelete = async (log) => {
    if (!window.confirm(`Hapus log ${mealLabel(log)}?`)) return;
    await deleteDoc(doc(db, 'logs', log.id));
  };

  if (!loading.clients && clients.length === 0) {
    return (
      <div className="empty">
        Belum ada klien. <Link to="/admin/klien">Tambahkan klien</Link> terlebih dahulu.
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>Log Makan Harian</h1>
        <label className="client-select">
          <span className="muted small">Klien aktif</span>
          <select value={selectedClient?.id || ''} onChange={(e) => setSelectedClientId(e.target.value)}>
            <option value="">— Pilih klien —</option>
            {activeClients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            {selectedClient && selectedClient.active === false && (
              <option value={selectedClient.id}>{selectedClient.name} (nonaktif)</option>
            )}
          </select>
        </label>
      </div>

      {!selectedClient ? (
        <div className="empty">Pilih klien untuk mulai menginput atau meninjau catatan makan.</div>
      ) : (
        <div className="split">
          <div className="split-main">
            <div className="toolbar">
              <DateNav date={date} onChange={setDate} />
              <button className="btn btn-primary" onClick={() => setEditing({})}>
                + Tambah log makan
              </button>
            </div>
            {!selectedClient.authUid && (
              <div className="alert">
                Klien ini belum punya akun login, jadi belum bisa melihat catatannya.{' '}
                <Link to="/admin/klien">Buat akun di menu Klien</Link>.
              </div>
            )}
            {records.error && <div className="alert">{records.error}</div>}
            <DayView
              logs={dayLogs}
              targets={selectedClient.targets}
              onEdit={setEditing}
              onDelete={onDelete}
              noteSlot={<DailyNoteEditor client={selectedClient} date={date} existing={records.noteFor(date)} />}
            />
          </div>
          <aside className="split-side card">
            <h2>Riwayat</h2>
            <HistoryList history={records.history} targets={selectedClient.targets} selected={date} onSelect={setDate} />
          </aside>
        </div>
      )}

      {editing && selectedClient && (
        <LogEditor
          log={editing.id ? editing : null}
          client={selectedClient}
          date={date}
          foods={foods}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
