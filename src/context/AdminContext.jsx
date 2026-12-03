import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';

const AdminContext = createContext(null);
const KEY = 'gizi.selectedClient';

function readStored() {
  try {
    return localStorage.getItem(KEY) || '';
  } catch {
    return '';
  }
}

export function AdminProvider({ children }) {
  const [clients, setClients] = useState([]);
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState({ clients: true, foods: true });
  const [selectedClientId, setSelected] = useState(readStored);

  useEffect(() => {
    const unsubClients = onSnapshot(collection(db, 'clients'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'id'));
      setClients(list);
      setLoading((l) => ({ ...l, clients: false }));
    });
    const unsubFoods = onSnapshot(collection(db, 'foods'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'id'));
      setFoods(list);
      setLoading((l) => ({ ...l, foods: false }));
    });
    return () => {
      unsubClients();
      unsubFoods();
    };
  }, []);

  const setSelectedClientId = (id) => {
    setSelected(id);
    try {
      localStorage.setItem(KEY, id);
    } catch {
      /* abaikan */
    }
  };

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) || null,
    [clients, selectedClientId]
  );

  return (
    <AdminContext.Provider
      value={{ clients, foods, loading, selectedClientId, selectedClient, setSelectedClientId }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export const useAdmin = () => useContext(AdminContext);
