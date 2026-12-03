import { useMemo, useState } from 'react';
import { addDoc, collection, deleteDoc, doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAdmin } from '../../context/AdminContext';
import { NUTRIENTS, SOURCES, fmt, num, round } from '../../lib/nutrition';
import { TEMPLATE_CSV, parseFile, rowsToFoods } from '../../lib/importFoods';
import { filterFoods } from '../../components/FoodPicker';
import Modal from '../../components/Modal';

const PAGE = 50;

function FoodForm({ food, categories, onClose }) {
  const isEdit = Boolean(food?.id);
  const [f, setF] = useState(() => ({
    name: '',
    source: 'Manual',
    category: '',
    code: '',
    bdd: '',
    urtName: '',
    urtGram: '',
    kalori: '',
    protein: '',
    lemak: '',
    kh: '',
    serat: '',
    ...food,
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    if (!f.name.trim()) return setError('Nama bahan wajib diisi.');
    setBusy(true);
    const data = {
      name: f.name.trim(),
      nameLower: f.name.trim().toLowerCase(),
      source: f.source,
      category: (f.category || '').trim(),
      code: (f.code || '').trim(),
      bdd: f.bdd === '' || f.bdd === null ? null : num(f.bdd),
      urtName: (f.urtName || '').trim(),
      urtGram: num(f.urtGram) || null,
      ...Object.fromEntries(NUTRIENTS.map((n) => [n.key, round(num(f[n.key]), 2)])),
      updatedAt: serverTimestamp(),
    };
    try {
      if (isEdit) await updateDoc(doc(db, 'foods', food.id), data);
      else await addDoc(collection(db, 'foods'), { ...data, createdAt: serverTimestamp() });
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      title={isEdit ? 'Edit bahan pangan' : 'Tambah bahan pangan'}
      onClose={onClose}
      wide
      footer={
        <>
          {error && <span className="error-text">{error}</span>}
          <button className="btn btn-ghost" type="button" onClick={onClose}>
            Batal
          </button>
          <button className="btn btn-primary" form="food-form" disabled={busy}>
            {busy ? 'Menyimpan…' : 'Simpan'}
          </button>
        </>
      }
    >
      <form id="food-form" onSubmit={save}>
        <div className="grid-2">
          <label>
            Nama bahan *
            <input value={f.name} onChange={set('name')} required />
          </label>
          <label>
            Sumber
            <select value={f.source} onChange={set('source')}>
              {SOURCES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Kategori / kelompok
            <input value={f.category} onChange={set('category')} list="food-categories" />
            <datalist id="food-categories">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </label>
          <label>
            Kode
            <input value={f.code} onChange={set('code')} />
          </label>
        </div>
        <h3 className="sub-title">Nilai gizi per 100 g</h3>
        <div className="grid-5">
          {NUTRIENTS.map((n) => (
            <label key={n.key}>
              {n.label} ({n.unit})
              <input type="number" step="0.01" min="0" value={f[n.key]} onChange={set(n.key)} />
            </label>
          ))}
        </div>
        <h3 className="sub-title">Porsi / satuan penukar (opsional)</h3>
        <div className="grid-3">
          <label>
            Nama URT / penukar
            <input value={f.urtName} onChange={set('urtName')} placeholder="mis. 1 potong sedang" />
          </label>
          <label>
            Berat per URT (g)
            <input type="number" step="0.1" min="0" value={f.urtGram ?? ''} onChange={set('urtGram')} />
          </label>
          <label>
            BDD (%)
            <input type="number" step="1" min="0" max="100" value={f.bdd ?? ''} onChange={set('bdd')} />
          </label>
        </div>
      </form>
    </Modal>
  );
}

function ImportPanel({ foods, onClose }) {
  const [defaultSource, setDefaultSource] = useState('TKPI');
  const [parsed, setParsed] = useState(null);
  const [fileName, setFileName] = useState('');
  const [state, setState] = useState({ busy: false, msg: '', error: '' });

  const existingKey = useMemo(() => {
    const m = new Map();
    foods.forEach((f) => m.set(`${f.source}|${f.code || f.nameLower}`, f.id));
    return m;
  }, [foods]);

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setState({ busy: false, msg: '', error: '' });
    try {
      const rows = await parseFile(file);
      setParsed({ rows, ...rowsToFoods(rows, defaultSource) });
    } catch (err) {
      setParsed(null);
      setState({ busy: false, msg: '', error: err.message });
    }
  };

  const changeSource = (s) => {
    setDefaultSource(s);
    if (parsed) setParsed({ rows: parsed.rows, ...rowsToFoods(parsed.rows, s) });
  };

  const counts = useMemo(() => {
    if (!parsed) return { add: 0, update: 0 };
    let update = 0;
    parsed.foods.forEach((f) => existingKey.has(`${f.source}|${f.code || f.nameLower}`) && update++);
    return { add: parsed.foods.length - update, update };
  }, [parsed, existingKey]);

  const doImport = async () => {
    setState({ busy: true, msg: 'Mengimpor…', error: '' });
    try {
      const list = parsed.foods;
      for (let i = 0; i < list.length; i += 400) {
        const batch = writeBatch(db);
        list.slice(i, i + 400).forEach((f) => {
          const id = existingKey.get(`${f.source}|${f.code || f.nameLower}`);
          const ref = id ? doc(db, 'foods', id) : doc(collection(db, 'foods'));
          batch.set(ref, { ...f, updatedAt: serverTimestamp() }, { merge: true });
        });
        await batch.commit();
        setState({ busy: true, msg: `Mengimpor… ${Math.min(i + 400, list.length)}/${list.length}`, error: '' });
      }
      setState({ busy: false, msg: `Selesai: ${list.length} bahan diimpor.`, error: '' });
      setParsed(null);
    } catch (err) {
      setState({ busy: false, msg: '', error: err.message });
    }
  };

  const downloadTemplate = () => {
    const blob = new Blob([TEMPLATE_CSV], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'template-pangan.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const mapped = parsed ? Object.keys(parsed.headerMap) : [];

  return (
    <Modal
      title="Impor data pangan"
      onClose={onClose}
      wide
      footer={
        <>
          {state.error && <span className="error-text">{state.error}</span>}
          {state.msg && <span className="ok-text">{state.msg}</span>}
          <button className="btn btn-ghost" onClick={onClose}>
            Tutup
          </button>
          <button className="btn btn-primary" disabled={!parsed?.foods.length || state.busy} onClick={doImport}>
            Impor {parsed?.foods.length || ''} bahan
          </button>
        </>
      }
    >
      <p className="muted small">
        Unggah hasil ekstraksi tabel TKPI, DKBM, atau DBMP dalam format CSV, Excel (.xlsx) atau JSON. Nilai gizi dibaca
        per 100 g; jika tabel memakai basis lain (mis. per 1 satuan penukar), isi kolom <code>basis_gram</code>. Bahan
        dengan sumber + kode (atau nama) yang sama akan diperbarui, bukan diduplikasi.
      </p>
      <p>
        <button className="link-btn" onClick={downloadTemplate}>
          Unduh template CSV
        </button>
      </p>
      <div className="grid-2">
        <label>
          Sumber bawaan (jika kolom “sumber” kosong)
          <select value={defaultSource} onChange={(e) => changeSource(e.target.value)}>
            {SOURCES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Berkas
          <input type="file" accept=".csv,.txt,.xlsx,.xls,.json" onChange={onFile} />
        </label>
      </div>

      {parsed && (
        <div className="import-preview">
          <p>
            <strong>{fileName}</strong>: {parsed.foods.length} bahan terbaca ({counts.add} baru, {counts.update} diperbarui)
            {parsed.skipped ? `, ${parsed.skipped} baris dilewati karena tanpa nama` : ''}.
          </p>
          <p className="muted small">
            Kolom dikenali: {mapped.length ? mapped.join(', ') : 'tidak ada — periksa judul kolom'}.
            {!mapped.includes('name') && <span className="error-text"> Kolom nama tidak ditemukan.</span>}
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Sumber</th>
                  <th>Kategori</th>
                  {NUTRIENTS.map((n) => (
                    <th key={n.key} className="num">
                      {n.short}
                    </th>
                  ))}
                  <th>URT</th>
                </tr>
              </thead>
              <tbody>
                {parsed.foods.slice(0, 8).map((f, i) => (
                  <tr key={i}>
                    <td>{f.name}</td>
                    <td>{f.source}</td>
                    <td>{f.category}</td>
                    {NUTRIENTS.map((n) => (
                      <td key={n.key} className="num">
                        {fmt(f[n.key])}
                      </td>
                    ))}
                    <td>{f.urtName ? `${f.urtName} (${fmt(f.urtGram, 'g')})` : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {parsed.foods.length > 8 && <p className="muted small">…dan {parsed.foods.length - 8} lainnya.</p>}
        </div>
      )}
    </Modal>
  );
}

export default function AdminFoods() {
  const { foods, loading } = useAdmin();
  const [text, setText] = useState('');
  const [source, setSource] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState(null);
  const [importing, setImporting] = useState(false);

  const categories = useMemo(
    () => [...new Set(foods.filter((f) => !source || f.source === source).map((f) => f.category).filter(Boolean))].sort(),
    [foods, source]
  );
  const filtered = useMemo(() => filterFoods(foods, text, source, category), [foods, text, source, category]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const shown = filtered.slice(page * PAGE, page * PAGE + PAGE);
  const countBy = (s) => foods.filter((f) => f.source === s).length;

  const remove = async (f) => {
    if (window.confirm(`Hapus “${f.name}” dari database? Log yang sudah tersimpan tidak berubah.`)) {
      await deleteDoc(doc(db, 'foods', f.id));
    }
  };

  const resetPage = (fn) => (e) => {
    fn(e.target.value);
    setPage(0);
  };

  return (
    <div className="page">
      <div className="page-head">
        <h1>Database Pangan</h1>
        <div className="row">
          <button className="btn" onClick={() => setImporting(true)}>
            Impor CSV/Excel/JSON
          </button>
          <button className="btn btn-primary" onClick={() => setEditing({})}>
            + Tambah bahan
          </button>
        </div>
      </div>

      <div className="source-stats">
        {SOURCES.map((s) => (
          <button
            key={s}
            className={`stat ${source === s ? 'active' : ''}`}
            onClick={() => {
              setSource(source === s ? '' : s);
              setCategory('');
              setPage(0);
            }}
          >
            <span className={`tag tag-${s.toLowerCase()}`}>{s}</span>
            <strong>{countBy(s)}</strong>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <input type="search" placeholder="Cari nama, kode, atau kategori…" value={text} onChange={resetPage(setText)} />
        <select value={category} onChange={resetPage(setCategory)} aria-label="Kategori">
          <option value="">Semua kategori</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>

      {loading.foods ? (
        <p className="muted">Memuat…</p>
      ) : (
        <>
          <div className="table-wrap card flush">
            <table>
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Nama bahan</th>
                  <th>Sumber</th>
                  <th>Kategori</th>
                  {NUTRIENTS.map((n) => (
                    <th key={n.key} className="num">
                      {n.short}
                      <br />
                      <span className="muted small">{n.unit}/100g</span>
                    </th>
                  ))}
                  <th>URT / penukar</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {shown.length === 0 && (
                  <tr>
                    <td colSpan={11} className="muted pad">
                      {foods.length ? 'Tidak ada bahan yang cocok.' : 'Database masih kosong. Impor atau tambah bahan.'}
                    </td>
                  </tr>
                )}
                {shown.map((f) => (
                  <tr key={f.id}>
                    <td className="muted">{f.code}</td>
                    <td>{f.name}</td>
                    <td>
                      <span className={`tag tag-${(f.source || 'manual').toLowerCase()}`}>{f.source}</span>
                    </td>
                    <td>{f.category}</td>
                    {NUTRIENTS.map((n) => (
                      <td key={n.key} className="num">
                        {fmt(f[n.key])}
                      </td>
                    ))}
                    <td className="small">{f.urtName ? `${f.urtName} = ${fmt(f.urtGram, 'g')}` : ''}</td>
                    <td className="nowrap">
                      <button className="btn btn-small" onClick={() => setEditing(f)}>
                        Edit
                      </button>{' '}
                      <button className="btn btn-small btn-danger-ghost" onClick={() => remove(f)}>
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pager">
            <span className="muted small">{filtered.length} bahan</span>
            <button className="btn btn-small" disabled={page === 0} onClick={() => setPage(page - 1)}>
              ‹ Sebelumnya
            </button>
            <span className="small">
              {page + 1} / {pages}
            </span>
            <button className="btn btn-small" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>
              Berikutnya ›
            </button>
          </div>
        </>
      )}

      {editing && <FoodForm food={editing.id ? editing : null} categories={categories} onClose={() => setEditing(null)} />}
      {importing && <ImportPanel foods={foods} onClose={() => setImporting(false)} />}
    </div>
  );
}
