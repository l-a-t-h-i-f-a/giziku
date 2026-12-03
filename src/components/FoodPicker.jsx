import { useMemo, useState } from 'react';
import { SOURCES, fmt } from '../lib/nutrition';

export function filterFoods(foods, text, source, category) {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return foods.filter((f) => {
    if (source && f.source !== source) return false;
    if (category && f.category !== category) return false;
    if (!words.length) return true;
    const hay = `${f.nameLower || f.name?.toLowerCase()} ${f.code || ''} ${(f.category || '').toLowerCase()}`;
    return words.every((w) => hay.includes(w));
  });
}

export default function FoodPicker({ foods, onPick }) {
  const [text, setText] = useState('');
  const [source, setSource] = useState('');
  const results = useMemo(() => filterFoods(foods, text, source).slice(0, 40), [foods, text, source]);

  return (
    <div className="food-picker">
      <div className="row">
        <input
          type="search"
          placeholder="Cari bahan (mis. nasi, tempe, AP001)…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoFocus
        />
        <select value={source} onChange={(e) => setSource(e.target.value)} aria-label="Sumber database">
          <option value="">Semua sumber</option>
          {SOURCES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <ul className="picker-results">
        {results.length === 0 && <li className="muted pad">Tidak ada bahan yang cocok.</li>}
        {results.map((f) => (
          <li key={f.id}>
            <button type="button" onClick={() => onPick(f)}>
              <span className="item-main">
                <span className="item-name">{f.name}</span>
                <span className={`tag tag-${(f.source || 'manual').toLowerCase()}`}>{f.source}</span>
              </span>
              <span className="muted small">
                {f.category ? `${f.category} · ` : ''}per 100 g: {fmt(f.kalori, 'kkal')}, P {fmt(f.protein)}, L{' '}
                {fmt(f.lemak)}, KH {fmt(f.kh)}
                {f.urtName ? ` · ${f.urtName} = ${fmt(f.urtGram, 'g')}` : ''}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
