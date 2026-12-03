import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, limit, query, where } from 'firebase/firestore';
import { auth, db } from '../firebase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // role: 'loading' | 'guest' | 'admin' | 'client' | 'unregistered'
  const [state, setState] = useState({ role: 'loading', user: null, client: null, error: null });
  const seq = useRef(0);

  async function resolve(user) {
    const id = ++seq.current;
    const apply = (s) => id === seq.current && setState(s); // abaikan hasil pengecekan yang sudah usang

    if (!user) {
      apply({ role: 'guest', user: null, client: null, error: null });
      return;
    }
    apply({ role: 'loading', user, client: null, error: null });
    try {
      const adminSnap = await getDoc(doc(db, 'admins', user.uid));
      if (adminSnap.exists()) {
        apply({ role: 'admin', user, client: null, error: null });
        return;
      }
      const q = query(collection(db, 'clients'), where('authUid', '==', user.uid), limit(1));
      const res = await getDocs(q);
      if (!res.empty) {
        const d = res.docs[0];
        apply({ role: 'client', user, client: { id: d.id, ...d.data() }, error: null });
        return;
      }
      apply({ role: 'unregistered', user, client: null, error: null });
    } catch (err) {
      apply({ role: 'unregistered', user, client: null, error: err.message });
    }
  }

  useEffect(() => onAuthStateChanged(auth, resolve), []);

  const logout = () => signOut(auth);
  // Cek ulang peran (dipakai setelah registrasi admin membuat dokumen /admins)
  const refresh = () => resolve(auth.currentUser);

  return <AuthContext.Provider value={{ ...state, logout, refresh }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
