import { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { mealOrder, sumLogs } from './nutrition';

/**
 * Berlangganan log makan & catatan harian milik satu klien.
 * Admin memfilter pakai clientId, klien memfilter pakai clientUid (sesuai rules).
 */
export function useClientRecords(field, value) {
  const [logs, setLogs] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!value) {
      setLogs([]);
      setNotes([]);
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    const onErr = (e) => {
      setError(e.message);
      setLoading(false);
    };
    const u1 = onSnapshot(
      query(collection(db, 'logs'), where(field, '==', value)),
      (snap) => {
        setLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      onErr
    );
    const u2 = onSnapshot(
      query(collection(db, 'dailyNotes'), where(field, '==', value)),
      (snap) => setNotes(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      onErr
    );
    return () => {
      u1();
      u2();
    };
  }, [field, value]);

  const byDate = useMemo(() => {
    const map = {};
    logs.forEach((l) => {
      (map[l.date] ||= []).push(l);
    });
    Object.values(map).forEach((arr) =>
      arr.sort((a, b) => mealOrder(a) - mealOrder(b) || (a.time || '').localeCompare(b.time || ''))
    );
    return map;
  }, [logs]);

  const history = useMemo(() => {
    const dates = new Set([...Object.keys(byDate), ...notes.filter((n) => n.note).map((n) => n.date)]);
    return [...dates]
      .sort((a, b) => b.localeCompare(a))
      .map((date) => ({ date, totals: sumLogs(byDate[date] || []), count: (byDate[date] || []).length }));
  }, [byDate, notes]);

  const noteFor = (date) => notes.find((n) => n.date === date) || null;

  return { logs, byDate, notes, noteFor, history, loading, error };
}
