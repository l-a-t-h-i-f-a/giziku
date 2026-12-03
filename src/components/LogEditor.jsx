import { useState } from 'react';
import { addDoc, collection, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import Modal from './Modal';
import FoodPicker from './FoodPicker';
import NutrientSummary from './NutrientSummary';
import { MEALS, NUTRIENTS, fmt, num, round, scaleFood, sumItems } from '../lib/nutrition';
import { compressImage } from '../lib/image';

function per100Of(food) {
  return Object.fromEntries(NUTRIENTS.map((n) => [n.key, num(food[n.key])]));
}

function itemFromFood(food) {
  const hasUrt = num(food.urtGram) > 0;
  return {
    foodId: food.id,
    name: food.name,
    source: food.source,
    per100: per100Of(food),
    urtName: food.urtName || '',
    urtGram: num(food.urtGram) || 0,
    mode: hasUrt ? 'urt' : 'gram',
    qty: 1,
    gram: hasUrt ? num(food.urtGram) : 100,
  };
}

function itemFromSaved(it) {
  return {
    ...it,
    per100: it.per100 || Object.fromEntries(NUTRIENTS.map((n) => [n.key, it.gram ? (num(it[n.key]) / it.gram) * 100 : 0])),
    mode: it.mode || 'gram',
    qty: it.qty ?? 1,
  };
}

function finalize(it) {
  const gram = it.mode === 'urt' ? round(num(it.qty) * num(it.urtGram), 1) : round(num(it.gram), 1);
  const portionText = it.mode === 'urt' && it.urtName ? `${num(it.qty)} × ${it.urtName}` : '';
  return {
    foodId: it.foodId || null,
    name: it.name,
    source: it.source || 'Manual',
    per100: it.per100,
    urtName: it.urtName || '',
    urtGram: num(it.urtGram) || 0,
    mode: it.mode,
    qty: num(it.qty),
    gram,
    portionText,
    ...scaleFood(it.per100, gram),
  };
}

export default function LogEditor({ log, client, date, foods, onClose }) {
  const isEdit = Boolean(log?.id);
  const [meal, setMeal] = useState(log?.meal || 'Sarapan');
  const [customMeal, setCustomMeal] = useState(log?.mealLabel || '');
  const [time, setTime] = useState(log?.time || '');
  const [items, setItems] = useState(() => (log?.items || []).map(itemFromSaved));
  const [note, setNote] = useState(log?.note || '');
  const [photo, setPhoto] = useState(log?.photo || '');
  const [picking, setPicking] = useState(!isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const finalized = items.map(finalize);
  const totals = sumItems(finalized);

  const update = (i, patch) => setItems((arr) => arr.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  const remove = (i) => setItems((arr) => arr.filter((_, j) => j !== i));

  const onPick = (food) => {
    setItems((arr) => [...arr, itemFromFood(food)]);
    setPicking(false);
  };

  const onPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setPhoto(await compressImage(file));
    } catch (err) {
      setError(err.message);
    }
  };

  const save = async () => {
    if (!finalized.length) {
      setError('Tambahkan minimal satu bahan.');
      return;
    }
    if (finalized.some((it) => !(it.gram > 0))) {
      setError('Berat/porsi setiap bahan harus lebih dari 0.');
      return;
    }
    setSaving(true);
    setError('');
    const data = {
      clientId: client.id,
      clientUid: client.authUid || '',
      date,
      meal,
      mealLabel: meal === 'Lainnya' ? customMeal.trim() : '',
      time,
      items: finalized,
      note: note.trim(),
      photo: photo || '',
      updatedAt: serverTimestamp(),
    };
    try {
      if (isEdit) await updateDoc(doc(db, 'logs', log.id), data);
      else await addDoc(collection(db, 'logs'), { ...data, createdAt: serverTimestamp() });
      onClose();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <Modal
      title={isEdit ? 'Edit log makan' : 'Tambah log makan'}
      onClose={onClose}
      wide
      footer={
        <>
          {error && <span className="error-text">{error}</span>}
          <button className="btn btn-ghost" onClick={onClose}>
            Batal
          </button>
          <button className="btn btn-primary" onClick={save} disabled={saving}>
            {saving ? 'Menyimpan…' : 'Simpan'}
          </button>
        </>
      }
    >
      <div className="grid-3">
        <label>
          Waktu makan
          <select value={meal} onChange={(e) => setMeal(e.target.value)}>
            {MEALS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        {meal === 'Lainnya' && (
          <label>
            Nama waktu makan
            <input value={customMeal} onChange={(e) => setCustomMeal(e.target.value)} placeholder="mis. Sebelum tidur" />
          </label>
        )}
        <label>
          Jam (opsional)
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
      </div>

      <h3 className="sub-title">Bahan & porsi</h3>
      {items.length > 0 && (
        <ul className="edit-items">
          {items.map((it, i) => {
            const f = finalized[i];
            return (
              <li key={i} className="edit-item">
                <div className="edit-item-head">
                  <span className="item-main">
                    <span className="item-name">{it.name}</span>
                    <span className={`tag tag-${(it.source || 'manual').toLowerCase()}`}>{it.source}</span>
                  </span>
                  <button className="icon-btn" onClick={() => remove(i)} aria-label={`Hapus ${it.name}`}>
                    ×
                  </button>
                </div>
                <div className="edit-item-row">
                  {it.urtGram > 0 && (
                    <div className="seg">
                      <button
                        type="button"
                        className={it.mode === 'urt' ? 'on' : ''}
                        onClick={() => update(i, { mode: 'urt' })}
                      >
                        Porsi/URT
                      </button>
                      <button
                        type="button"
                        className={it.mode === 'gram' ? 'on' : ''}
                        onClick={() => update(i, { mode: 'gram', gram: f.gram })}
                      >
                        Gram
                      </button>
                    </div>
                  )}
                  {it.mode === 'urt' ? (
                    <label className="inline">
                      <input
                        type="number"
                        min="0"
                        step="0.25"
                        value={it.qty}
                        onChange={(e) => update(i, { qty: e.target.value })}
                      />
                      <span>
                        × {it.urtName || 'porsi'} ({fmt(it.urtGram, 'g')})
                      </span>
                    </label>
                  ) : (
                    <label className="inline">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={it.gram}
                        onChange={(e) => update(i, { gram: e.target.value })}
                      />
                      <span>gram</span>
                    </label>
                  )}
                </div>
                <div className="muted small">
                  = {fmt(f.gram, 'g')} · {fmt(f.kalori, 'kkal')} · P {fmt(f.protein)} · L {fmt(f.lemak)} · KH {fmt(f.kh)} · S{' '}
                  {fmt(f.serat)}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {picking ? (
        <div className="picker-wrap">
          {foods.length === 0 ? (
            <p className="muted">Database pangan masih kosong. Tambahkan atau impor bahan di menu Database Pangan.</p>
          ) : (
            <FoodPicker foods={foods} onPick={onPick} />
          )}
          {items.length > 0 && (
            <button className="btn btn-ghost btn-small" onClick={() => setPicking(false)}>
              Tutup pencarian
            </button>
          )}
        </div>
      ) : (
        <button className="btn" onClick={() => setPicking(true)}>
          + Tambah bahan
        </button>
      )}

      <h3 className="sub-title">Total waktu makan ini (dibanding target sehari)</h3>
      <NutrientSummary totals={totals} targets={client.targets || {}} />

      <h3 className="sub-title">Catatan evaluasi & foto (opsional)</h3>
      <label>
        Catatan / saran untuk klien
        <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="mis. Porsi sayur bisa ditambah." />
      </label>
      <div className="photo-field">
        {photo ? (
          <div className="photo-preview">
            <img src={photo} alt="Foto makanan" />
            <button className="btn btn-small btn-danger-ghost" onClick={() => setPhoto('')}>
              Hapus foto
            </button>
          </div>
        ) : (
          <label className="btn btn-ghost file-btn">
            Lampirkan foto
            <input type="file" accept="image/*" capture="environment" onChange={onPhoto} hidden />
          </label>
        )}
      </div>
    </Modal>
  );
}
