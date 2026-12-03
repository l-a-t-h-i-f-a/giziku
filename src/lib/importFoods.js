import { NUTRIENTS, SOURCES, num, round } from './nutrition';

// Nama kolom yang dikenali (huruf kecil). Tambahkan alias lain bila perlu.
const ALIASES = {
  name: ['nama', 'name', 'nama bahan', 'nama_bahan', 'bahan', 'nama pangan', 'nama bahan makanan', 'food'],
  source: ['sumber', 'source', 'database', 'db'],
  category: ['kategori', 'category', 'kelompok', 'golongan', 'kelompok pangan'],
  code: ['kode', 'code', 'kode bahan', 'kode_bahan', 'id'],
  kalori: ['kalori', 'energi', 'energy', 'kkal', 'energi (kkal)', 'energi_kkal', 'kcal', 'kalori (kkal)'],
  protein: ['protein', 'protein (g)', 'protein_g'],
  lemak: ['lemak', 'fat', 'lemak (g)', 'lemak_g'],
  kh: ['kh', 'karbohidrat', 'carbohydrate', 'karbo', 'kh (g)', 'karbohidrat (g)', 'karbohidrat_g', 'kh_g'],
  serat: ['serat', 'fiber', 'fibre', 'serat (g)', 'serat_g'],
  bdd: ['bdd', 'bdd (%)', 'bdd_persen'],
  basisGram: ['basis_gram', 'basis', 'per_gram', 'per (g)', 'nilai per gram'],
  urtName: ['urt', 'satuan', 'satuan penukar', 'urt_nama', 'satuan_urt', 'penukar', 'nama urt'],
  urtGram: ['urt_gram', 'gram urt', 'berat urt', 'gram_urt', 'berat penukar', 'gram_penukar', 'berat urt (g)'],
};

const norm = (h) => String(h).toLowerCase().trim().replace(/\s+/g, ' ');

function buildHeaderMap(headers) {
  const map = {};
  headers.forEach((h) => {
    const n = norm(h);
    for (const [field, list] of Object.entries(ALIASES)) {
      if (!map[field] && list.includes(n)) map[field] = h;
    }
  });
  return map;
}

function normalizeSource(v, fallback) {
  const s = String(v || '').trim().toUpperCase();
  const hit = SOURCES.find((x) => x.toUpperCase() === s);
  return hit || fallback;
}

/** Mengubah baris mentah menjadi objek pangan standar (nilai gizi per 100 g). */
export function rowsToFoods(rows, defaultSource) {
  if (!rows.length) return { foods: [], skipped: 0, headerMap: {} };
  const headerMap = buildHeaderMap(Object.keys(rows[0]));
  const get = (row, field) => (headerMap[field] ? row[headerMap[field]] : '');
  const foods = [];
  let skipped = 0;

  rows.forEach((row) => {
    const name = String(get(row, 'name') || '').trim();
    if (!name) {
      skipped++;
      return;
    }
    const basis = num(get(row, 'basisGram')) || 100;
    const factor = 100 / basis;
    const food = {
      name,
      nameLower: name.toLowerCase(),
      source: normalizeSource(get(row, 'source'), defaultSource),
      category: String(get(row, 'category') || '').trim(),
      code: String(get(row, 'code') || '').trim(),
      bdd: get(row, 'bdd') === '' ? null : num(get(row, 'bdd')),
      urtName: String(get(row, 'urtName') || '').trim(),
      urtGram: num(get(row, 'urtGram')) || null,
    };
    NUTRIENTS.forEach((n) => (food[n.key] = round(num(get(row, n.key)) * factor, 2)));
    foods.push(food);
  });

  return { foods, skipped, headerMap };
}

export async function parseFile(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (ext === 'csv' || ext === 'txt') {
    const Papa = (await import('papaparse')).default;
    const text = await file.text();
    const res = Papa.parse(text, { header: true, skipEmptyLines: true, dynamicTyping: false });
    return res.data;
  }
  if (ext === 'json') {
    const data = JSON.parse(await file.text());
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.foods)) return data.foods;
    throw new Error('JSON harus berupa array atau { "foods": [...] }');
  }
  if (ext === 'xlsx' || ext === 'xls') {
    const XLSX = await import('xlsx');
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    return XLSX.utils.sheet_to_json(sheet, { defval: '' });
  }
  throw new Error('Format tidak didukung. Gunakan CSV, Excel (.xlsx) atau JSON.');
}

export const TEMPLATE_CSV = [
  'kode,nama,sumber,kategori,energi,protein,lemak,karbohidrat,serat,bdd,basis_gram,urt,urt_gram',
  'AP001,Beras giling mentah,TKPI,Serealia,357,8.4,1.7,77.1,0.2,100,100,1 gelas,150',
  'BP012,Tempe kedelai murni segar,TKPI,Kacang-kacangan,201,20.8,8.8,13.5,1.4,100,100,1 potong sedang,50',
  ',Nasi (1 satuan penukar),DKBM,Golongan I,175,4,0,40,0,,100,3/4 gelas,100',
].join('\n');
