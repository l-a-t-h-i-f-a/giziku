import { initializeApp, getApps } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

// Nilai sementara agar aplikasi tetap tampil (dengan peringatan) sebelum .env diisi.
if (!isConfigured) {
  firebaseConfig.apiKey = 'belum-diisi';
  firebaseConfig.projectId = 'belum-diisi';
}

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

/**
 * Membuat akun login klien tanpa mengeluarkan admin yang sedang login.
 * Memakai instance Firebase kedua supaya sesi admin tidak tertimpa.
 */
export async function createClientAccount(email, password) {
  const secondary =
    getApps().find((a) => a.name === 'secondary') || initializeApp(firebaseConfig, 'secondary');
  const secondaryAuth = getAuth(secondary);
  const cred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
  await signOut(secondaryAuth);
  return cred.user.uid;
}
