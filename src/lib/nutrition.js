export const NUTRIENTS = [
  { key: 'kalori', label: 'Kalori', short: 'Energi', unit: 'kkal' },
  { key: 'protein', label: 'Protein', short: 'Protein', unit: 'g' },
  { key: 'lemak', label: 'Lemak', short: 'Lemak', unit: 'g' },
  { key: 'kh', label: 'Karbohidrat', short: 'KH', unit: 'g' },
  { key: 'serat', label: 'Serat', short: 'Serat', unit: 'g' },
];

export const SOURCES = ['TKPI', 'DKBM', 'DBMP', 'Manual'];

export const MEALS = ['Sarapan', 'Snack Pagi', 'Makan Siang', 'Snack Sore', 'Makan Malam', 'Lainnya'];

export function num(v) {
  if (v === '' || v === null || v === undefined) return 0;
  const n = parseFloat(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

export function round(v, d = 1) {
  const f = 10 ** d;
  return Math.round(num(v) * f) / f;
}

export function emptyTotals() {
  return Object.fromEntries(NUTRIENTS.map((n) => [n.key, 0]));
}

/** Nilai gizi pangan disimpan per 100 g; hitung untuk berat tertentu. */
export function scaleFood(food, gram) {
  const factor = num(gram) / 100;
  return Object.fromEntries(NUTRIENTS.map((n) => [n.key, round(num(food[n.key]) * factor, 2)]));
}

export function sumItems(items = []) {
  const t = emptyTotals();
  items.forEach((it) => NUTRIENTS.forEach((n) => (t[n.key] += num(it[n.key]))));
  return t;
}

export function sumLogs(logs = []) {
  const t = emptyTotals();
  logs.forEach((log) => {
    const s = sumItems(log.items);
    NUTRIENTS.forEach((n) => (t[n.key] += s[n.key]));
  });
  return t;
}

export function percent(value, target) {
  const t = num(target);
  if (!t) return null;
  return Math.round((num(value) / t) * 100);
}

export function mealOrder(log) {
  const i = MEALS.indexOf(log.meal);
  return i === -1 ? MEALS.length : i;
}

export function mealLabel(log) {
  return log.meal === 'Lainnya' && log.mealLabel ? log.mealLabel : log.meal;
}

export function fmt(v, unit) {
  const n = round(v, 1);
  return `${n.toLocaleString('id-ID')}${unit ? ' ' + unit : ''}`;
}
