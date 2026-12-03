import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register'; // REGISTRASI SEMENTARA — HAPUS NANTI

function Guest() {
  // REGISTRASI SEMENTARA — HAPUS NANTI: cukup ganti isi fungsi ini dengan `return <Login />;`
  const [registering, setRegistering] = useState(false);
  return registering ? (
    <Register onBack={() => setRegistering(false)} />
  ) : (
    <Login onRegister={() => setRegistering(true)} />
  );
}
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminLogs from './pages/admin/AdminLogs';
import AdminClients from './pages/admin/AdminClients';
import AdminFoods from './pages/admin/AdminFoods';
import ClientHome from './pages/client/ClientHome';

function Unregistered() {
  const { user, error, logout } = useAuth();
  return (
    <div className="login-page">
      <div className="card login-card">
        <h1>Akun belum terdaftar</h1>
        <p>
          Akun <strong>{user.email}</strong> belum terhubung sebagai admin maupun klien. Hubungi admin.
        </p>
        <p className="muted small">
          Untuk menjadikan akun ini admin, buat dokumen di Firestore: koleksi <code>admins</code>, ID dokumen:
        </p>
        <code className="uid">{user.uid}</code>
        {error && <p className="error-text small">{error}</p>}
        <button className="btn btn-primary btn-block" onClick={logout}>
          Keluar
        </button>
      </div>
    </div>
  );
}

function Routed() {
  const { role } = useAuth();

  if (role === 'loading') return <div className="splash">Memuat…</div>;
  if (role === 'guest') return <Guest />;
  if (role === 'unregistered') return <Unregistered />;

  if (role === 'client') {
    return (
      <Routes>
        <Route path="*" element={<ClientHome />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboard />} />
        <Route path="log" element={<AdminLogs />} />
        <Route path="klien" element={<AdminClients />} />
        <Route path="pangan" element={<AdminFoods />} />
      </Route>
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routed />
      </BrowserRouter>
    </AuthProvider>
  );
}
