import { useState } from 'react';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { auth, isConfigured } from '../firebase';
import GoogleButton from '../components/GoogleButton';

const MESSAGES = {
  'auth/invalid-credential': 'Email atau kata sandi salah.',
  'auth/invalid-email': 'Format email tidak valid.',
  'auth/too-many-requests': 'Terlalu banyak percobaan. Coba lagi nanti.',
  'auth/network-request-failed': 'Tidak ada koneksi internet.',
};

export default function Login({ onRegister }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setMsg({ type: 'error', text: MESSAGES[err.code] || err.message });
      setBusy(false);
    }
  };

  const reset = async () => {
    if (!email.trim()) {
      setMsg({ type: 'error', text: 'Isi email terlebih dahulu.' });
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setMsg({ type: 'ok', text: 'Tautan atur ulang kata sandi sudah dikirim ke email.' });
    } catch (err) {
      setMsg({ type: 'error', text: MESSAGES[err.code] || err.message });
    }
  };

  return (
    <div className="login-page">
      <form className="card login-card" onSubmit={submit}>
        <div className="brand brand-lg">
          <span className="brand-mark">G</span>
          <div>
            <h1>Catatan Gizi Harian</h1>
            <p className="muted">Pencatatan asupan makan & pantauan gizi klien</p>
          </div>
        </div>
        {!isConfigured && (
          <div className="alert">
            Konfigurasi Firebase belum diisi. Salin <code>.env.example</code> menjadi <code>.env</code> lalu isi nilainya.
          </div>
        )}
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
            autoComplete="current-password"
          />
        </label>
        {msg.text && <p className={msg.type === 'error' ? 'error-text' : 'ok-text'}>{msg.text}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Masuk…' : 'Masuk'}
        </button>
        <div className="divider">atau</div>
        <GoogleButton onError={(text) => setMsg({ type: 'error', text })} />
        <button type="button" className="link-btn" onClick={reset}>
          Lupa kata sandi?
        </button>
        {onRegister && (
          <button type="button" className="link-btn" onClick={onRegister}>
            Belum punya akun? Daftar
          </button>
        )}
      </form>
    </div>
  );
}
