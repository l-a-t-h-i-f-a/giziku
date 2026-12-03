import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAdmin } from '../../context/AdminContext';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatShort, todayStr } from '../../lib/dates';
import { NUTRIENTS, SOURCES, fmt, mealLabel, percent, sumLogs } from '../../lib/nutrition';
import Icon from '../../components/Icon';

function timeAgo(ts) {
  if (!ts?.toDate) return '';
  const s = Math.floor((Date.now() - ts.toDate().getTime()) / 1000);
  if (s < 60) return 'baru saja';
  if (s < 3600) return `${Math.floor(s / 60)} menit lalu`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
  return `${Math.floor(s / 86400)} hari lalu`;
}

function StatCard({ icon, label, value, hint, tone = 'olive' }) {
  return (
    <div className={`card stat-card tone-${tone}`}>
      <span className="stat-icon">
        <Icon name={icon} size={22} />
      </span>
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {hint && <div className="stat-hint">{hint}</div>}
      </div>
    </div>
  );
}

function MiniBar({ p }) {
  const tone = p === null ? 'none' : p < 80 ? 'low' : p <= 110 ? 'ok' : 'high';
  return (
    <div className={`mini st-${tone}`}>
      <div className="bar">
        <div className="bar-fill" style={{ width: `${Math.min(p ?? 0, 100)}%` }} />
      </div>
      <span className="mini-pct">{p === null ? '–' : `${p}%`}</span>
    </div>
  );
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const { clients, foods, setSelectedClientId } = useAdmin();
  const navigate = useNavigate();
  const [todayLogs, setTodayLogs] = useState([]);
  const [recent, setRecent] = useState([]);
  const today = todayStr();

  useEffect(() => {
    const u1 = onSnapshot(query(collection(db, 'logs'), where('date', '==', today)), (snap) =>
      setTodayLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
    const u2 = onSnapshot(query(collection(db, 'logs'), orderBy('updatedAt', 'desc'), limit(8)), (snap) =>
      setRecent(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
    return () => {
      u1();
      u2();
    };
  }, [today]);

  const active = clients.filter((c) => c.active !== false);
  const clientName = (id) => clients.find((c) => c.id === id)?.name || 'Klien terhapus';

  const rows = useMemo(
    () =>
      active.map((c) => {
        const logs = todayLogs.filter((l) => l.clientId === c.id);
        const totals = sumLogs(logs);
        return { client: c, logs, totals };
      }),
    [active, todayLogs]
  );
  const notLogged = rows.filter((r) => r.logs.length === 0);

  const openLog = (id) => {
    setSelectedClientId(id);
    navigate('/admin/log');
  };

  const hour = new Date().getHours();
  const greet = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 19 ? 'Selamat sore' : 'Selamat malam';
  const firstName = (user?.displayName || '').split(' ')[0];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>
            {greet}
            {firstName ? `, ${firstName}` : ''}
          </h1>
          <p className="muted">{formatDate(today)}</p>
        </div>
        <div className="row">
          <Link to="/admin/klien" className="btn">
            <Icon name="users" size={18} /> Kelola klien
          </Link>
          <Link to="/admin/log" className="btn btn-primary">
            <Icon name="plus" size={18} /> Input log makan
          </Link>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard
          icon="users"
          label="Klien aktif"
          value={active.length}
          hint={clients.length > active.length ? `${clients.length - active.length} nonaktif` : 'Semua aktif'}
        />
        <StatCard
          icon="log"
          label="Log makan hari ini"
          value={todayLogs.length}
          hint={`${rows.length - notLogged.length} klien sudah dicatat`}
          tone="terracotta"
        />
        <StatCard
          icon="alert"
          label="Belum dicatat hari ini"
          value={notLogged.length}
          hint={notLogged.length ? 'klien menunggu input' : 'Semua sudah dicatat'}
          tone="amber"
        />
        <StatCard
          icon="food"
          label="Bahan pangan"
          value={foods.length.toLocaleString('id-ID')}
          hint={SOURCES.map((s) => `${s} ${foods.filter((f) => f.source === s).length}`).join(' · ')}
          tone="brown"
        />
      </div>

      <div className="dash-grid">
        <section className="card flush">
          <div className="panel-head">
            <h2>Asupan klien hari ini</h2>
            <span className="muted small">% terhadap target harian</span>
          </div>
          {rows.length === 0 ? (
            <div className="pad muted">
              Belum ada klien aktif. <Link to="/admin/klien">Tambah klien</Link>.
            </div>
          ) : (
            <div className="table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Klien</th>
                    {NUTRIENTS.map((n) => (
                      <th key={n.key}>{n.short}</th>
                    ))}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ client, logs, totals }) => (
                    <tr key={client.id}>
                      <td>
                        <div className="cell-client">
                          <span className="avatar avatar-sm">{client.name?.charAt(0).toUpperCase()}</span>
                          <div>
                            <div className="item-name">{client.name}</div>
                            <div className="muted small">
                              {logs.length ? `${logs.length} waktu makan · ${fmt(totals.kalori, 'kkal')}` : 'Belum ada catatan'}
                            </div>
                          </div>
                        </div>
                      </td>
                      {NUTRIENTS.map((n) => (
                        <td key={n.key}>
                          <MiniBar p={percent(totals[n.key], client.targets?.[n.key])} />
                        </td>
                      ))}
                      <td className="nowrap">
                        <button className="btn btn-small" onClick={() => openLog(client.id)}>
                          {logs.length ? 'Lihat' : 'Input'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card flush">
          <div className="panel-head">
            <h2>Aktivitas terbaru</h2>
          </div>
          {recent.length === 0 ? (
            <div className="pad muted">Belum ada aktivitas.</div>
          ) : (
            <ul className="activity">
              {recent.map((l) => (
                <li key={l.id}>
                  <button onClick={() => openLog(l.clientId)}>
                    <span className="act-dot" />
                    <div className="act-body">
                      <div>
                        <strong>{clientName(l.clientId)}</strong> · {mealLabel(l)}
                      </div>
                      <div className="muted small">
                        {formatShort(l.date)} · {(l.items || []).length} bahan · {fmt(sumLogs([l]).kalori, 'kkal')}
                      </div>
                    </div>
                    <span className="act-time muted small">
                      <Icon name="clock" size={14} /> {timeAgo(l.updatedAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
