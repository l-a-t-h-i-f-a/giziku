// ============================================================
// REGISTRASI SEMENTARA — HAPUS NANTI
// Akun yang didaftarkan di sini otomatis menjadi ADMIN.
// Cara menghapus: lihat bagian "Menghapus registrasi" di README.md
// ============================================================
import { useState } from 'react';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import GoogleButton from '../components/GoogleButton';

const MESSAGES = {
  'auth/email-already-in-use': 'Email ini sudah terdaftar. Silakan masuk.',
  'auth/weak-password': 'Kata sandi minimal 6 karakter.',
  'auth/invalid-email': 'Format email tidak valid.',
  'auth/network-request-failed': 'Tidak ada koneksi internet.',
};

export default function Register({ onBack }) {
  const { refresh } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (password !== confirm) return setError('Konfirmasi kata sandi tidak sama.');
    setBusy(true);
    setError('');
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await makeAdmin(cred.user);
    } catch (err) {
      setError(MESSAGES[err.code] || err.message);
      setBusy(false);
    }
  };

  const makeAdmin = async (user) => {
    await setDoc(doc(db, 'admins', user.uid), { email: user.email, createdAt: serverTimestamp() });
    await refresh();
  };

  return (
    <div className="login-page">
      <form className="card login-card" onSubmit={submit}>
        <div className="brand brand-lg">
          <span className="brand-mark">G</span>
          <div>
            <h1>Daftar Admin</h1>
            <p className="muted">Registrasi sementara untuk membuat akun admin</p>
          </div>
        </div>
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label>
          Kata sandi
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
          />
        </label>
        <label>
          Ulangi kata sandi
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            autoComplete="new-password"
          />
        </label>
        {error && <p className="error-text">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Mendaftar…' : 'Daftar'}
        </button>
        <div className="divider">atau</div>
        <GoogleButton label="Daftar dengan Google" afterSignIn={makeAdmin} onError={setError} />
        <button type="button" className="link-btn" onClick={onBack}>
          Sudah punya akun? Masuk
        </button>
      </form>
    </div>
  );
}
