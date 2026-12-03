import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { AdminProvider } from '../../context/AdminContext';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';

const NAV = [
  { to: '/admin', end: true, label: 'Dashboard', icon: 'dashboard' },
  { to: '/admin/log', label: 'Log Makan', icon: 'log' },
  { to: '/admin/klien', label: 'Klien', icon: 'users' },
  { to: '/admin/pangan', label: 'Database Pangan', icon: 'food' },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const current = [...NAV].reverse().find((n) => location.pathname.startsWith(n.to)) || NAV[0];

  useEffect(() => setOpen(false), [location.pathname]);

  const initial = (user?.displayName || user?.email || '?').charAt(0).toUpperCase();

  return (
    <AdminProvider>
      <div className={`shell ${open ? 'nav-open' : ''}`}>
        <aside className="sidebar">
          <div className="sidebar-brand">
            <span className="brand-mark">G</span>
            <div>
              <div className="brand-name">Catatan Gizi</div>
              <div className="sidebar-sub">Panel Admin</div>
            </div>
          </div>
          <nav className="side-nav">
            <span className="side-label">Menu</span>
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end}>
                <Icon name={n.icon} />
                <span>{n.label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-foot">
            <div className="user-chip">
              <span className="avatar">{initial}</span>
              <div className="user-meta">
                <span className="user-name">{user?.displayName || 'Admin'}</span>
                <span className="user-mail">{user?.email}</span>
              </div>
            </div>
            <button className="side-logout" onClick={logout}>
              <Icon name="logout" size={18} />
              <span>Keluar</span>
            </button>
          </div>
        </aside>
        <div className="scrim" onClick={() => setOpen(false)} />

        <div className="shell-main">
          <header className="main-top">
            <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Buka menu">
              <Icon name="menu" size={22} />
            </button>
            <div className="crumb">
              <span className="muted small">Admin</span>
              <span className="crumb-sep">/</span>
              <strong>{current.label}</strong>
            </div>
            <span className="avatar avatar-sm">{initial}</span>
          </header>
          <main className="container">
            <Outlet />
          </main>
        </div>
      </div>
    </AdminProvider>
  );
}
