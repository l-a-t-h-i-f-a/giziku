import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, createClientAccount } from '../../firebase';
import { useAdmin } from '../../context/AdminContext';
import { NUTRIENTS, fmt, num } from '../../lib/nutrition';
import { ageFrom } from '../../lib/dates';
import Modal from '../../components/Modal';

const AUTH_ERR = {
  'auth/email-already-in-use': 'Email ini sudah dipakai akun lain.',
  'auth/weak-password': 'Kata sandi minimal 6 karakter.',
  'auth/invalid-email': 'Format email tidak valid.',
};

/** Mengisi clientUid di log & catatan lama agar klien bisa membacanya. */
async function backfillClientUid(clientId, uid) {
  for (const col of ['logs', 'dailyNotes']) {
    const snap = await getDocs(query(collection(db, col), where('clientId', '==', clientId)));
    for (let i = 0; i < snap.docs.length; i += 400) {
      const batch = writeBatch(db);
      snap.docs.slice(i, i + 400).forEach((d) => batch.update(d.ref, { clientUid: uid }));
      await batch.commit();
    }
  }
}

const EMPTY = {
  name: '',
  gender: '',
  birthDate: '',
  weight: '',
  height: '',
  phone: '',
  notes: '',
  targets: { kalori: '', protein: '', lemak: '', kh: '', serat: '' },
};

function ClientForm({ client, onClose }) {
  const isEdit = Boolean(client?.id);
  const [form, setForm] = useState(() => ({
    ...EMPTY,
    ...client,
    targets: { ...EMPTY.targets, ...(client?.targets || {}) },
  }));
  const [account, setAccount] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setT = (k) => (e) => setForm((f) => ({ ...f, targets: { ...f.targets, [k]: e.target.value } }));

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Nama wajib diisi.');
    if (account.email && account.password.length < 6) return setError('Kata sandi akun minimal 6 karakter.');
    setBusy(true);
    setError('');
    const data = {
      name: form.name.trim(),
      gender: form.gender,
      birthDate: form.birthDate,
      weight: form.weight === '' ? '' : num(form.weight),
      height: form.height === '' ? '' : num(form.height),
      phone: form.phone.trim(),
      notes: form.notes.trim(),
      targets: Object.fromEntries(NUTRIENTS.map((n) => [n.key, num(form.targets[n.key])])),
      updatedAt: serverTimestamp(),
    };
    try {
      let id = client?.id;
      if (isEdit) await updateDoc(doc(db, 'clients', id), data);
      else {
        const ref = await addDoc(collection(db, 'clients'), { ...data, active: true, authUid: '', email: '', createdAt: serverTimestamp() });
        id = ref.id;
      }
      if (account.email && !client?.authUid) {
        const uid = await createClientAccount(account.email.trim(), account.password);
        await updateDoc(doc(db, 'clients', id), { authUid: uid, email: account.email.trim() });
        await backfillClientUid(id, uid);
      }
      onClose();
    } catch (err) {
      setError(AUTH_ERR[err.code] || err.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      title={isEdit ? `Edit klien: ${client.name}` : 'Tambah klien'}
      onClose={onClose}
      wide
      footer={
        <>
          {error && <span className="error-text">{error}</span>}
          <button className="btn btn-ghost" onClick={onClose} type="button">
            Batal
          </button>
          <button className="btn btn-primary" form="client-form" disabled={busy}>
            {busy ? 'Menyimpan…' : 'Simpan'}
          </button>
        </>
      }
    >
      <form id="client-form" onSubmit={save}>
        <h3 className="sub-title">Data dasar</h3>
        <div className="grid-2">
          <label>
            Nama lengkap *
            <input value={form.name} onChange={set('name')} required />
          </label>
          <label>
            Jenis kelamin
            <select value={form.gender} onChange={set('gender')}>
              <option value="">—</option>
              <option value="L">Laki-laki</option>
              <option value="P">Perempuan</option>
            </select>
          </label>
          <label>
            Tanggal lahir
            <input type="date" value={form.birthDate} onChange={set('birthDate')} />
          </label>
          <label>
            No. HP
            <input value={form.phone} onChange={set('phone')} inputMode="tel" />
          </label>
          <label>
            Berat badan (kg)
            <input type="number" step="0.1" value={form.weight} onChange={set('weight')} />
          </label>
          <label>
            Tinggi badan (cm)
            <input type="number" step="0.1" value={form.height} onChange={set('height')} />
          </label>
        </div>
        <label>
          Catatan klinis / keterangan
          <textarea rows={2} value={form.notes} onChange={set('notes')} />
        </label>

        <h3 className="sub-title">Target kebutuhan gizi harian</h3>
        <div className="grid-5">
          {NUTRIENTS.map((n) => (
            <label key={n.key}>
              {n.label} ({n.unit})
              <input type="number" step="0.1" min="0" value={form.targets[n.key]} onChange={setT(n.key)} />
            </label>
          ))}
        </div>

        <h3 className="sub-title">Akun login klien</h3>
        {client?.authUid ? (
          <p className="muted">
            Sudah punya akun: <strong>{client.email}</strong>. Klien dapat mengganti kata sandi lewat “Lupa kata sandi?”
            di halaman masuk.
          </p>
        ) : (
          <>
            <p className="muted small">
              Opsional. Isi agar klien bisa masuk dan memantau catatannya sendiri (hanya baca).
            </p>
            <div className="grid-2">
              <label>
                Email
                <input
                  type="email"
                  value={account.email}
                  onChange={(e) => setAccount((a) => ({ ...a, email: e.target.value }))}
                  autoComplete="off"
                />
              </label>
              <label>
                Kata sandi awal
                <input
                  type="text"
                  value={account.password}
                  onChange={(e) => setAccount((a) => ({ ...a, password: e.target.value }))}
                  autoComplete="new-password"
                  placeholder="min. 6 karakter"
                />
              </label>
            </div>
          </>
        )}
      </form>
    </Modal>
  );
}

export default function AdminClients() {
  const { clients, setSelectedClientId, loading } = useAdmin();
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const navigate = useNavigate();

  const list = clients.filter(
    (c) =>
      (showInactive || c.active !== false) && (c.name || '').toLowerCase().includes(search.toLowerCase().trim())
  );

  const toggleActive = async (c) => {
    const activate = c.active === false;
    const msg = activate ? `Aktifkan kembali ${c.name}?` : `Nonaktifkan ${c.name}? Data tetap tersimpan.`;
    if (window.confirm(msg)) await updateDoc(doc(db, 'clients', c.id), { active: activate });
  };

  const openLogs = (c) => {
    setSelectedClientId(c.id);
    navigate('/admin/log');
  };

  return (
    <div className="page">
      <div className="page-head">
        <h1>Klien</h1>
        <button className="btn btn-primary" onClick={() => setEditing({})}>
          + Tambah klien
        </button>
      </div>

      <div className="toolbar">
        <input type="search" placeholder="Cari nama klien…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <label className="check">
          <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
          Tampilkan nonaktif
        </label>
      </div>

      {loading.clients ? (
        <p className="muted">Memuat…</p>
      ) : list.length === 0 ? (
        <div className="empty">Belum ada klien.</div>
      ) : (
        <div className="client-grid">
          {list.map((c) => {
            const age = ageFrom(c.birthDate);
            return (
              <article key={c.id} className={`card client-card ${c.active === false ? 'inactive' : ''}`}>
                <header>
                  <h3>{c.name}</h3>
                  {c.active === false && <span className="tag">Nonaktif</span>}
                </header>
                <p className="muted small">
                  {[c.gender === 'L' ? 'Laki-laki' : c.gender === 'P' ? 'Perempuan' : '', age !== null ? `${age} th` : '', c.weight ? `${c.weight} kg` : '', c.height ? `${c.height} cm` : '']
                    .filter(Boolean)
                    .join(' · ') || 'Data dasar belum lengkap'}
                </p>
                <div className="target-chips">
                  {NUTRIENTS.map((n) => (
                    <span key={n.key}>
                      {n.short} <strong>{c.targets?.[n.key] ? fmt(c.targets[n.key], n.unit) : '–'}</strong>
                    </span>
                  ))}
                </div>
                <p className="small">
                  {c.authUid ? (
                    <span className="ok-text">Akun: {c.email}</span>
                  ) : (
                    <span className="muted">Belum punya akun login</span>
                  )}
                </p>
                <div className="card-actions">
                  <button className="btn btn-small btn-primary" onClick={() => openLogs(c)}>
                    Log makan
                  </button>
                  <button className="btn btn-small" onClick={() => setEditing(c)}>
                    Edit
                  </button>
                  <button className="btn btn-small btn-ghost" onClick={() => toggleActive(c)}>
                    {c.active === false ? 'Aktifkan' : 'Nonaktifkan'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {editing && <ClientForm client={editing.id ? editing : null} onClose={() => setEditing(null)} />}
    </div>
  );
}
