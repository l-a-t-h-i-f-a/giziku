import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useClientRecords } from '../../lib/useClientRecords';
import { todayStr } from '../../lib/dates';
import DateNav from '../../components/DateNav';
import DayView from '../../components/DayView';
import HistoryList from '../../components/HistoryList';

/** Halaman pantauan klien (hanya baca). */
export default function ClientHome() {
  const { client, user, logout } = useAuth();
  const [date, setDate] = useState(todayStr());
  const [tab, setTab] = useState('hari');
  const records = useClientRecords('clientUid', user.uid);

  const pickDate = (d) => {
    setDate(d);
    setTab('hari');
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">G</span>
          <span className="brand-name">Catatan Gizi</span>
        </div>
        <div className="topbar-user">
          <span className="small hide-sm">Halo, {client.name}</span>
          <button className="btn btn-small btn-ghost" onClick={logout}>
            Keluar
          </button>
        </div>
      </header>

      <main className="container narrow">
        <div className="page-head">
          <h1>Catatan Makan Saya</h1>
        </div>

        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'hari'} className={tab === 'hari' ? 'on' : ''} onClick={() => setTab('hari')}>
            Per hari
          </button>
          <button
            role="tab"
            aria-selected={tab === 'riwayat'}
            className={tab === 'riwayat' ? 'on' : ''}
            onClick={() => setTab('riwayat')}
          >
            Riwayat
          </button>
        </div>

        {records.error && <div className="alert">{records.error}</div>}

        {tab === 'hari' ? (
          <>
            <div className="toolbar">
              <DateNav date={date} onChange={setDate} />
            </div>
            {records.loading ? (
              <p className="muted">Memuat…</p>
            ) : (
              <DayView
                logs={records.byDate[date] || []}
                targets={client.targets}
                dailyNote={records.noteFor(date)}
                emptyText="Belum ada catatan makan dari admin untuk tanggal ini."
              />
            )}
          </>
        ) : (
          <section className="card">
            <p className="muted small">Pilih tanggal untuk melihat detailnya. Persentase = kalori terhadap target harian.</p>
            <HistoryList history={records.history} targets={client.targets} selected={date} onSelect={pickDate} />
          </section>
        )}
      </main>
    </div>
  );
}
